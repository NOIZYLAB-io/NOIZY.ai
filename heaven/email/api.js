/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   EMAIL API — NOIZY.AI Email API Endpoints
 *
 *   Endpoints:
 *     POST /api/email/send     → Send an email
 *     GET  /api/email/templates → List email templates
 *     POST /api/email/templates → Create/update email template
 *     GET  /api/email/logs      → Get email logs
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { EMAIL_TEMPLATES, renderTemplate } from './templates.js';

export async function handleEmailAPI(request, env, path) {
  const method = request.method;
  const url = new URL(request.url);

  // POST /api/email/send
  if (method === 'POST' && path === '/api/email/send') {
    try {
      const { to, subject, body, template, variables } = await request.json();

      let finalSubject = subject;
      let finalBody = body;

      if (template) {
        // Try KV first
        let tpl = null;
        if (env.KV_CONFIG) {
          tpl = await env.KV_CONFIG.get(`email_template_${template}`, 'json');
        }

        // Fallback to built-in templates
        if (!tpl && EMAIL_TEMPLATES[template]) {
          tpl = EMAIL_TEMPLATES[template];
        }

        if (tpl) {
          finalSubject = tpl.subject;
          finalBody = tpl.body;

          // Replace variables
          if (variables) {
            for (const [key, value] of Object.entries(variables)) {
              const regex = new RegExp(`{{${key}}}`, 'g');
              finalSubject = finalSubject.replace(regex, value);
              finalBody = finalBody.replace(regex, value);
            }
          }
        }
      }

      if (!to || !finalBody) {
        return jsonResponse({ success: false, error: 'Missing required fields: to, body (or template)' }, 400);
      }

      const success = await sendEmail({ to, subject: finalSubject || '', body: finalBody }, env);

      // Log the sent email
      if (env.DB_EMAIL) {
        await env.DB_EMAIL.prepare(`
          INSERT INTO emails (from_addr, to_addr, subject, raw_content, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `).bind('noreply@noizylab.ca', to, finalSubject || '', finalBody, success ? 'sent' : 'failed', new Date().toISOString()).run();
      }

      return jsonResponse({ success, message: success ? 'Email sent' : 'Failed to send email' });
    } catch (error) {
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // GET /api/email/templates
  if (method === 'GET' && path === '/api/email/templates') {
    const templates = [];

    // Get built-in templates
    for (const [name, template] of Object.entries(EMAIL_TEMPLATES)) {
      templates.push({
        name,
        subject: template.subject,
        source: 'built-in'
      });
    }

    // Get custom templates from KV
    if (env.KV_CONFIG) {
      const customTemplates = await env.KV_CONFIG.list({ prefix: 'email_template_' });
      for (const key of customTemplates.keys) {
        const name = key.name.replace('email_template_', '');
        // Skip if already in built-in
        if (!templates.find(t => t.name === name)) {
          const template = await env.KV_CONFIG.get(key.name, 'json');
          if (template) {
            templates.push({
              name,
              subject: template.subject,
              source: 'custom'
            });
          }
        }
      }
    }

    return jsonResponse({ success: true, templates });
  }

  // POST /api/email/templates
  if (method === 'POST' && path === '/api/email/templates') {
    try {
      const { name, subject, body } = await request.json();

      if (!name || !subject || !body) {
        return jsonResponse({ success: false, error: 'Missing required fields: name, subject, body' }, 400);
      }

      if (!env.KV_CONFIG) {
        return jsonResponse({ success: false, error: 'KV_CONFIG not available' }, 500);
      }

      await env.KV_CONFIG.put(`email_template_${name}`, JSON.stringify({ subject, body }));

      return jsonResponse({ success: true, message: `Template '${name}' saved` });
    } catch (error) {
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // DELETE /api/email/templates/:name
  if (method === 'DELETE' && path.startsWith('/api/email/templates/')) {
    const name = path.split('/').pop();

    if (!env.KV_CONFIG) {
      return jsonResponse({ success: false, error: 'KV_CONFIG not available' }, 500);
    }

    await env.KV_CONFIG.delete(`email_template_${name}`);

    return jsonResponse({ success: true, message: `Template '${name}' deleted` });
  }

  // GET /api/email/logs
  if (method === 'GET' && path === '/api/email/logs') {
    if (!env.DB_EMAIL) {
      return jsonResponse({ success: false, error: 'DB_EMAIL not available' }, 500);
    }

    const limit = parseInt(url.searchParams.get('limit') || '50');
    const status = url.searchParams.get('status');

    let query = 'SELECT * FROM emails ORDER BY created_at DESC LIMIT ?';
    let params = [limit];

    if (status) {
      query = 'SELECT * FROM emails WHERE status = ? ORDER BY created_at DESC LIMIT ?';
      params = [status, limit];
    }

    const result = await env.DB_EMAIL.prepare(query).bind(...params).all();

    return jsonResponse({ success: true, emails: result.results || [] });
  }

  // GET /api/email/stats
  if (method === 'GET' && path === '/api/email/stats') {
    if (!env.DB_EMAIL) {
      return jsonResponse({ success: false, error: 'DB_EMAIL not available' }, 500);
    }

    const received = await env.DB_EMAIL.prepare(
      "SELECT COUNT(*) as count FROM emails WHERE status = 'received'"
    ).first();

    const sent = await env.DB_EMAIL.prepare(
      "SELECT COUNT(*) as count FROM emails WHERE status = 'sent'"
    ).first();

    const failed = await env.DB_EMAIL.prepare(
      "SELECT COUNT(*) as count FROM emails WHERE status = 'failed'"
    ).first();

    const today = await env.DB_EMAIL.prepare(
      "SELECT COUNT(*) as count FROM emails WHERE date(created_at) = date('now')"
    ).first();

    return jsonResponse({
      success: true,
      stats: {
        received: received?.count || 0,
        sent: sent?.count || 0,
        failed: failed?.count || 0,
        today: today?.count || 0
      }
    });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

export async function sendEmail({ to, subject, body, html }, env) {
  // Using MailChannels API (free with Cloudflare Workers)
  try {
    const content = [];

    if (body) {
      content.push({ type: 'text/plain', value: body });
    }

    if (html) {
      content.push({ type: 'text/html', value: html });
    }

    // If only plain text, that's fine
    if (content.length === 0 && body) {
      content.push({ type: 'text/plain', value: body });
    }

    const payload = {
      personalizations: [{
        to: [{ email: to }]
      }],
      from: {
        email: 'noreply@noizylab.ca',
        name: 'NOIZYLAB'
      },
      subject: subject || '(No Subject)',
      content
    };

    // Add reply-to if available
    if (env.REPLY_TO_EMAIL) {
      payload.reply_to = { email: env.REPLY_TO_EMAIL };
    }

    const response = await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('MailChannels error:', response.status, errorText);
      return false;
    }

    return true;
  } catch (error) {
    console.error('sendEmail error:', error);
    return false;
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export { jsonResponse };
