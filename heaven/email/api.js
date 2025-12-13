/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 * NOIZY.AI EMAIL API
 *
 * REST API endpoints for email management:
 * - POST /api/email/send - Send an email
 * - GET /api/email/templates - List all templates
 * - POST /api/email/templates - Create/update template
 * - GET /api/email/templates/:name - Get specific template
 * - DELETE /api/email/templates/:name - Delete template
 * - GET /api/email/log - View sent email log
 * - GET /api/email/stats - Email statistics
 *
 * GORUNFREE - Rob Plowman + Claude - December 2025
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { sendEmail, sendAutoReply } from './handler.js';
import { EMAIL_TEMPLATES, getTemplate, getTemplateNames, renderTemplate, validateTemplateVariables } from './templates.js';

/**
 * Main API handler for email endpoints
 */
export async function handleEmailAPI(request, env, path) {
  const method = request.method;
  const url = new URL(request.url);

  // CORS headers for all responses
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  // Handle preflight
  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // POST /api/email/send - Send an email
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'POST' && path === '/api/email/send') {
      const body = await request.json();
      const { to, subject, body: emailBody, template, variables, html } = body;

      if (!to) {
        return jsonResponse({ success: false, error: 'Missing required field: to' }, 400, corsHeaders);
      }

      let finalSubject = subject;
      let finalBody = emailBody;
      let replyTo = null;

      // Use template if specified
      if (template) {
        // First try KV for custom templates
        let tpl = await env.KV_CONFIG.get(`email_template_${template}`, 'json');

        // Fall back to built-in templates
        if (!tpl) {
          tpl = getTemplate(template);
        }

        if (!tpl) {
          return jsonResponse({ success: false, error: `Template not found: ${template}` }, 404, corsHeaders);
        }

        // Validate variables if using template
        const validation = validateTemplateVariables(template, variables || {});
        if (!validation.valid) {
          return jsonResponse({
            success: false,
            error: 'Missing template variables',
            missing: validation.missing
          }, 400, corsHeaders);
        }

        // Render template
        const rendered = renderTemplate(template, variables || {});
        finalSubject = rendered.subject;
        finalBody = rendered.body;
        replyTo = rendered.replyTo;
      }

      if (!finalSubject || !finalBody) {
        return jsonResponse({
          success: false,
          error: 'Missing required fields: subject and body (or valid template)'
        }, 400, corsHeaders);
      }

      const success = await sendEmail({
        to,
        subject: finalSubject,
        body: finalBody,
        html,
        replyTo
      }, env);

      return jsonResponse({
        success,
        message: success ? 'Email sent successfully' : 'Failed to send email'
      }, success ? 200 : 500, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // POST /api/email/send-bulk - Send bulk emails
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'POST' && path === '/api/email/send-bulk') {
      const body = await request.json();
      const { recipients, template, variables, subject, emailBody } = body;

      if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
        return jsonResponse({ success: false, error: 'Missing or invalid recipients array' }, 400, corsHeaders);
      }

      if (recipients.length > 100) {
        return jsonResponse({ success: false, error: 'Maximum 100 recipients per bulk send' }, 400, corsHeaders);
      }

      const results = {
        sent: 0,
        failed: 0,
        errors: []
      };

      for (const recipient of recipients) {
        const to = typeof recipient === 'string' ? recipient : recipient.email;
        const recipientVars = typeof recipient === 'object' ? { ...variables, ...recipient.variables } : variables;

        try {
          let finalSubject = subject;
          let finalBody = emailBody;

          if (template) {
            const rendered = renderTemplate(template, recipientVars || {});
            if (rendered) {
              finalSubject = rendered.subject;
              finalBody = rendered.body;
            }
          }

          const success = await sendEmail({ to, subject: finalSubject, body: finalBody }, env);

          if (success) {
            results.sent++;
          } else {
            results.failed++;
            results.errors.push({ email: to, error: 'Send failed' });
          }
        } catch (error) {
          results.failed++;
          results.errors.push({ email: to, error: error.message });
        }
      }

      return jsonResponse({
        success: results.failed === 0,
        results
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // GET /api/email/templates - List all templates
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'GET' && path === '/api/email/templates') {
      // Get built-in templates
      const builtIn = getTemplateNames().map(name => ({
        name,
        type: 'built-in',
        subject: EMAIL_TEMPLATES[name].subject
      }));

      // Get custom templates from KV
      const customList = await env.KV_CONFIG.list({ prefix: 'email_template_' });
      const custom = customList.keys.map(key => ({
        name: key.name.replace('email_template_', ''),
        type: 'custom'
      }));

      return jsonResponse({
        success: true,
        templates: [...builtIn, ...custom]
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // GET /api/email/templates/:name - Get specific template
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'GET' && path.startsWith('/api/email/templates/')) {
      const templateName = path.replace('/api/email/templates/', '');

      // Try custom first
      let template = await env.KV_CONFIG.get(`email_template_${templateName}`, 'json');
      let type = 'custom';

      // Fall back to built-in
      if (!template) {
        template = getTemplate(templateName);
        type = 'built-in';
      }

      if (!template) {
        return jsonResponse({ success: false, error: 'Template not found' }, 404, corsHeaders);
      }

      // Extract variables from template
      const content = template.subject + ' ' + template.body;
      const matches = content.match(/{{(\w+)}}/g) || [];
      const variables = [...new Set(matches.map(m => m.replace(/[{}]/g, '')))];

      return jsonResponse({
        success: true,
        template: {
          name: templateName,
          type,
          subject: template.subject,
          body: template.body,
          replyTo: template.replyTo,
          variables
        }
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // POST /api/email/templates - Create/update custom template
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'POST' && path === '/api/email/templates') {
      const { name, subject, body, replyTo } = await request.json();

      if (!name || !subject || !body) {
        return jsonResponse({
          success: false,
          error: 'Missing required fields: name, subject, body'
        }, 400, corsHeaders);
      }

      // Validate template name
      if (!/^[a-z0-9_]+$/.test(name)) {
        return jsonResponse({
          success: false,
          error: 'Template name must be lowercase alphanumeric with underscores only'
        }, 400, corsHeaders);
      }

      await env.KV_CONFIG.put(`email_template_${name}`, JSON.stringify({
        subject,
        body,
        replyTo: replyTo || 'help@noizylab.ca',
        updated_at: new Date().toISOString()
      }));

      return jsonResponse({
        success: true,
        message: `Template '${name}' saved successfully`
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // DELETE /api/email/templates/:name - Delete custom template
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'DELETE' && path.startsWith('/api/email/templates/')) {
      const templateName = path.replace('/api/email/templates/', '');

      // Check if it's a built-in template
      if (getTemplate(templateName)) {
        return jsonResponse({
          success: false,
          error: 'Cannot delete built-in templates'
        }, 400, corsHeaders);
      }

      // Delete from KV
      await env.KV_CONFIG.delete(`email_template_${templateName}`);

      return jsonResponse({
        success: true,
        message: `Template '${templateName}' deleted`
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // POST /api/email/preview - Preview rendered template
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'POST' && path === '/api/email/preview') {
      const { template, variables } = await request.json();

      if (!template) {
        return jsonResponse({ success: false, error: 'Missing template name' }, 400, corsHeaders);
      }

      // Try custom first, then built-in
      let tpl = await env.KV_CONFIG.get(`email_template_${template}`, 'json');
      if (!tpl) {
        tpl = getTemplate(template);
      }

      if (!tpl) {
        return jsonResponse({ success: false, error: 'Template not found' }, 404, corsHeaders);
      }

      const rendered = renderTemplate(template, variables || {});

      return jsonResponse({
        success: true,
        preview: rendered
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // GET /api/email/log - View sent email log
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'GET' && path === '/api/email/log') {
      const limit = parseInt(url.searchParams.get('limit') || '50');
      const offset = parseInt(url.searchParams.get('offset') || '0');
      const status = url.searchParams.get('status');

      let query = `SELECT * FROM email_log ORDER BY sent_at DESC LIMIT ? OFFSET ?`;
      let params = [Math.min(limit, 100), offset];

      if (status) {
        query = `SELECT * FROM email_log WHERE status = ? ORDER BY sent_at DESC LIMIT ? OFFSET ?`;
        params = [status, Math.min(limit, 100), offset];
      }

      const results = await env.DB.prepare(query).bind(...params).all();

      return jsonResponse({
        success: true,
        log: results.results,
        pagination: {
          limit: Math.min(limit, 100),
          offset,
          hasMore: results.results.length === Math.min(limit, 100)
        }
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // GET /api/email/stats - Email statistics
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'GET' && path === '/api/email/stats') {
      const period = url.searchParams.get('period') || '7d';

      let dateFilter;
      switch (period) {
        case '24h':
          dateFilter = "datetime('now', '-1 day')";
          break;
        case '7d':
          dateFilter = "datetime('now', '-7 days')";
          break;
        case '30d':
          dateFilter = "datetime('now', '-30 days')";
          break;
        default:
          dateFilter = "datetime('now', '-7 days')";
      }

      // Get email stats
      const stats = await env.DB.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
        FROM email_log
        WHERE sent_at >= ${dateFilter}
      `).first();

      // Get incoming email stats
      const incoming = await env.DB.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'processed' THEN 1 ELSE 0 END) as processed,
          SUM(CASE WHEN status = 'forwarded' THEN 1 ELSE 0 END) as forwarded,
          SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as errors
        FROM emails
        WHERE created_at >= ${dateFilter}
      `).first();

      return jsonResponse({
        success: true,
        period,
        outgoing: {
          total: stats.total || 0,
          sent: stats.sent || 0,
          failed: stats.failed || 0,
          successRate: stats.total > 0 ? ((stats.sent / stats.total) * 100).toFixed(1) + '%' : 'N/A'
        },
        incoming: {
          total: incoming.total || 0,
          processed: incoming.processed || 0,
          forwarded: incoming.forwarded || 0,
          errors: incoming.errors || 0
        }
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // GET /api/email/subscribers - List newsletter subscribers
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'GET' && path === '/api/email/subscribers') {
      const limit = parseInt(url.searchParams.get('limit') || '50');
      const offset = parseInt(url.searchParams.get('offset') || '0');
      const status = url.searchParams.get('status') || 'active';

      let query;
      if (status === 'all') {
        query = await env.DB.prepare(`
          SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC LIMIT ? OFFSET ?
        `).bind(Math.min(limit, 100), offset).all();
      } else if (status === 'unsubscribed') {
        query = await env.DB.prepare(`
          SELECT * FROM newsletter_subscribers WHERE unsubscribed_at IS NOT NULL ORDER BY subscribed_at DESC LIMIT ? OFFSET ?
        `).bind(Math.min(limit, 100), offset).all();
      } else {
        query = await env.DB.prepare(`
          SELECT * FROM newsletter_subscribers WHERE unsubscribed_at IS NULL ORDER BY subscribed_at DESC LIMIT ? OFFSET ?
        `).bind(Math.min(limit, 100), offset).all();
      }

      return jsonResponse({
        success: true,
        subscribers: query.results,
        count: query.results.length
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // POST /api/email/subscribe - Add newsletter subscriber
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'POST' && path === '/api/email/subscribe') {
      const { email, source } = await request.json();

      if (!email || !email.includes('@')) {
        return jsonResponse({ success: false, error: 'Invalid email address' }, 400, corsHeaders);
      }

      // Check if already subscribed
      const existing = await env.DB.prepare(`
        SELECT * FROM newsletter_subscribers WHERE email = ?
      `).bind(email.toLowerCase()).first();

      if (existing) {
        if (existing.unsubscribed_at) {
          // Re-subscribe
          await env.DB.prepare(`
            UPDATE newsletter_subscribers SET unsubscribed_at = NULL, status = 'active' WHERE email = ?
          `).bind(email.toLowerCase()).run();
          return jsonResponse({ success: true, message: 'Re-subscribed successfully' }, 200, corsHeaders);
        }
        return jsonResponse({ success: true, message: 'Already subscribed' }, 200, corsHeaders);
      }

      await env.DB.prepare(`
        INSERT INTO newsletter_subscribers (email, source, subscribed_at)
        VALUES (?, ?, ?)
      `).bind(email.toLowerCase(), source || 'api', new Date().toISOString()).run();

      // Send welcome email
      await sendAutoReply(email, 'newsletter_welcome', {}, env);

      return jsonResponse({ success: true, message: 'Subscribed successfully' }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // POST /api/email/unsubscribe - Remove newsletter subscriber
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'POST' && path === '/api/email/unsubscribe') {
      const { email } = await request.json();

      if (!email) {
        return jsonResponse({ success: false, error: 'Missing email' }, 400, corsHeaders);
      }

      await env.DB.prepare(`
        UPDATE newsletter_subscribers SET unsubscribed_at = ?, status = 'unsubscribed' WHERE email = ?
      `).bind(new Date().toISOString(), email.toLowerCase()).run();

      return jsonResponse({ success: true, message: 'Unsubscribed successfully' }, 200, corsHeaders);
    }

    // Not found
    return jsonResponse({ success: false, error: 'Endpoint not found' }, 404, corsHeaders);

  } catch (error) {
    console.error('Email API error:', error);
    return jsonResponse({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, 500, corsHeaders);
  }
}

/**
 * Helper function to return JSON response
 */
function jsonResponse(data, status = 200, additionalHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Powered-By': 'NOIZY.AI Email System',
      ...additionalHeaders
    }
  });
}

export default handleEmailAPI;
