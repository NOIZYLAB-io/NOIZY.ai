/**
 * NOIZY.AI Email API
 * Endpoints for sending emails and managing templates
 */

import { EMAIL_TEMPLATES, initializeTemplates, renderTemplate } from './templates.js';

export async function handleEmailAPI(request, env, path) {
  const method = request.method;

  // POST /api/email/send
  if (method === 'POST' && path === '/api/email/send') {
    try {
      const { to, subject, body, template, variables } = await request.json();

      let finalSubject = subject || '';
      let finalBody = body;

      if (template) {
        const tpl = await env.KV_CONFIG.get(`email_template_${template}`, 'json');
        if (tpl) {
          const rendered = renderTemplate(tpl, variables || {});
          finalSubject = subject || rendered.subject;
          finalBody = rendered.body;
        }
      }

      const success = await sendEmail({ to, subject: finalSubject, body: finalBody }, env);
      return jsonResponse({ success });
    } catch (error) {
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // GET /api/email/templates
  if (method === 'GET' && path === '/api/email/templates') {
    const templates = await env.KV_CONFIG.list({ prefix: 'email_template_' });
    const templateList = templates.keys.map(k => k.name.replace('email_template_', ''));
    return jsonResponse({ success: true, templates: templateList });
  }

  // GET /api/email/templates/:name
  if (method === 'GET' && path.startsWith('/api/email/templates/')) {
    const name = path.split('/').pop();
    const template = await env.KV_CONFIG.get(`email_template_${name}`, 'json');
    if (!template) {
      return jsonResponse({ success: false, error: 'Template not found' }, 404);
    }
    return jsonResponse({ success: true, name, template });
  }

  // POST /api/email/templates
  if (method === 'POST' && path === '/api/email/templates') {
    try {
      const { name, subject, body, variables } = await request.json();

      if (!name || !subject || !body) {
        return jsonResponse({ success: false, error: 'Name, subject, and body required' }, 400);
      }

      await env.KV_CONFIG.put(`email_template_${name}`, JSON.stringify({
        subject,
        body,
        variables: variables || []
      }));

      return jsonResponse({ success: true, name });
    } catch (error) {
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // PUT /api/email/templates/:name
  if (method === 'PUT' && path.startsWith('/api/email/templates/')) {
    try {
      const name = path.split('/').pop();
      const { subject, body, variables } = await request.json();

      const existing = await env.KV_CONFIG.get(`email_template_${name}`, 'json');
      if (!existing) {
        return jsonResponse({ success: false, error: 'Template not found' }, 404);
      }

      await env.KV_CONFIG.put(`email_template_${name}`, JSON.stringify({
        subject: subject || existing.subject,
        body: body || existing.body,
        variables: variables || existing.variables
      }));

      return jsonResponse({ success: true, name });
    } catch (error) {
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // DELETE /api/email/templates/:name
  if (method === 'DELETE' && path.startsWith('/api/email/templates/')) {
    const name = path.split('/').pop();
    await env.KV_CONFIG.delete(`email_template_${name}`);
    return jsonResponse({ success: true, deleted: name });
  }

  // POST /api/email/templates/init — Initialize default templates
  if (method === 'POST' && path === '/api/email/templates/init') {
    const result = await initializeTemplates(env);
    return jsonResponse(result);
  }

  // GET /api/email/logs — Get recent email logs
  if (method === 'GET' && path === '/api/email/logs') {
    const limit = new URL(request.url).searchParams.get('limit') || 50;
    const result = await env.DB_EMAIL.prepare(`
      SELECT * FROM emails ORDER BY created_at DESC LIMIT ?
    `).bind(parseInt(limit)).all();
    return jsonResponse({ success: true, emails: result.results });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

export async function sendEmail({ to, subject, body, html }, env) {
  // Using MailChannels API (free with Cloudflare Workers)
  const content = [];

  if (body) {
    content.push({ type: 'text/plain', value: body });
  }

  if (html) {
    content.push({ type: 'text/html', value: html });
  }

  if (content.length === 0) {
    content.push({ type: 'text/plain', value: '' });
  }

  const response = await fetch('https://api.mailchannels.net/tx/v1/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: {
        email: 'noreply@noizylab.ca',
        name: 'NOIZYLAB'
      },
      subject,
      content
    })
  });

  // Log the send attempt
  if (env.DB_EMAIL) {
    await env.DB_EMAIL.prepare(`
      INSERT INTO emails (from_addr, to_addr, subject, raw_content, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(
      'noreply@noizylab.ca',
      to,
      subject,
      body,
      response.ok ? 'sent' : 'failed',
      new Date().toISOString()
    ).run();
  }

  return response.ok;
}

export async function sendTemplatedEmail(to, templateName, variables, env) {
  const template = await env.KV_CONFIG.get(`email_template_${templateName}`, 'json');
  if (!template) {
    console.error(`Email template not found: ${templateName}`);
    return false;
  }

  const rendered = renderTemplate(template, variables);
  return sendEmail({
    to,
    subject: rendered.subject,
    body: rendered.body
  }, env);
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}
