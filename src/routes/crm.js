/**
 * NOIZY.ai - CRM Routes
 * Contacts, Companies, Deals, Activities
 */

import { Hono } from 'hono';
import { createContactSchema, createDealSchema, paginationSchema } from '../utils/validation.js';
import { NotFoundError, ApiError } from '../middleware/errorHandler.js';

export const crmRoutes = new Hono();

// ============================================
// CONTACTS
// ============================================

// List contacts
crmRoutes.get('/contacts', async (c) => {
  const user = c.get('user');
  const query = c.req.query();
  const { page, limit } = paginationSchema.parse(query);
  const offset = (page - 1) * limit;

  const { organizationId, search, stage, ownerId } = query;

  let sql = `
    SELECT c.*, co.name as company_name
    FROM contacts c
    LEFT JOIN contact_company cc ON c.id = cc.contact_id AND cc.is_primary = 1
    LEFT JOIN companies co ON cc.company_id = co.id
    WHERE c.organization_id = ?
  `;
  const params = [organizationId];

  if (search) {
    sql += ` AND (c.email LIKE ? OR c.first_name LIKE ? OR c.last_name LIKE ? OR c.phone LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (stage) {
    sql += ' AND c.lifecycle_stage = ?';
    params.push(stage);
  }

  if (ownerId) {
    sql += ' AND c.owner_id = ?';
    params.push(ownerId);
  }

  sql += ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const contacts = await c.env.DB.prepare(sql).bind(...params).all();

  const countSql = `SELECT COUNT(*) as count FROM contacts WHERE organization_id = ?`;
  const { count } = await c.env.DB.prepare(countSql).bind(organizationId).first();

  return c.json({
    contacts: contacts.results.map(contact => ({
      ...contact,
      tags: JSON.parse(contact.tags || '[]'),
      customFields: JSON.parse(contact.custom_fields || '{}'),
    })),
    pagination: { page, limit, total: count, pages: Math.ceil(count / limit) },
  });
});

// Get contact
crmRoutes.get('/contacts/:id', async (c) => {
  const contactId = c.req.param('id');

  const contact = await c.env.DB.prepare(`
    SELECT c.*, u.first_name as owner_first_name, u.last_name as owner_last_name
    FROM contacts c
    LEFT JOIN users u ON c.owner_id = u.id
    WHERE c.id = ?
  `).bind(contactId).first();

  if (!contact) throw new NotFoundError('Contact');

  // Get companies
  const companies = await c.env.DB.prepare(`
    SELECT co.*, cc.is_primary, cc.role
    FROM companies co
    JOIN contact_company cc ON co.id = cc.company_id
    WHERE cc.contact_id = ?
  `).bind(contactId).all();

  // Get deals
  const deals = await c.env.DB.prepare(`
    SELECT * FROM deals WHERE contact_id = ?
    ORDER BY created_at DESC
  `).bind(contactId).all();

  // Get recent activities
  const activities = await c.env.DB.prepare(`
    SELECT * FROM activities WHERE contact_id = ?
    ORDER BY created_at DESC LIMIT 10
  `).bind(contactId).all();

  return c.json({
    contact: {
      ...contact,
      tags: JSON.parse(contact.tags || '[]'),
      customFields: JSON.parse(contact.custom_fields || '{}'),
    },
    companies: companies.results,
    deals: deals.results,
    activities: activities.results,
  });
});

// Create contact
crmRoutes.post('/contacts', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = createContactSchema.parse(body);

  const contactId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO contacts (
      id, organization_id, owner_id, email, phone,
      first_name, last_name, company, job_title, source, tags, custom_fields
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    contactId,
    body.organizationId,
    user.id,
    data.email || null,
    data.phone || null,
    data.firstName || null,
    data.lastName || null,
    data.company || null,
    data.jobTitle || null,
    data.source || 'manual',
    JSON.stringify(data.tags || []),
    JSON.stringify(data.customFields || {})
  ).run();

  // Log activity
  await logActivity(c, {
    organizationId: body.organizationId,
    userId: user.id,
    contactId,
    type: 'note',
    subject: 'Contact created',
    description: `Contact created by ${user.email}`,
  });

  const contact = await c.env.DB.prepare(
    'SELECT * FROM contacts WHERE id = ?'
  ).bind(contactId).first();

  return c.json({ contact }, 201);
});

// Update contact
crmRoutes.patch('/contacts/:id', async (c) => {
  const contactId = c.req.param('id');
  const body = await c.req.json();

  const contact = await c.env.DB.prepare(
    'SELECT * FROM contacts WHERE id = ?'
  ).bind(contactId).first();

  if (!contact) throw new NotFoundError('Contact');

  const fields = [
    'email', 'phone', 'first_name', 'last_name', 'company', 'job_title',
    'source', 'status', 'lifecycle_stage', 'lead_score', 'owner_id',
    'address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country',
  ];

  const updates = [];
  const values = [];

  for (const field of fields) {
    const camelCase = field.replace(/_([a-z])/g, (_, l) => l.toUpperCase());
    if (body[camelCase] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(body[camelCase]);
    }
  }

  if (body.tags) {
    updates.push('tags = ?');
    values.push(JSON.stringify(body.tags));
  }

  if (body.customFields) {
    updates.push('custom_fields = ?');
    values.push(JSON.stringify(body.customFields));
  }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(contactId);

    await c.env.DB.prepare(`
      UPDATE contacts SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  const updated = await c.env.DB.prepare(
    'SELECT * FROM contacts WHERE id = ?'
  ).bind(contactId).first();

  return c.json({ contact: updated });
});

// Delete contact
crmRoutes.delete('/contacts/:id', async (c) => {
  const contactId = c.req.param('id');

  const result = await c.env.DB.prepare(
    'DELETE FROM contacts WHERE id = ?'
  ).bind(contactId).run();

  if (result.changes === 0) throw new NotFoundError('Contact');

  return c.json({ message: 'Contact deleted' });
});

// ============================================
// COMPANIES
// ============================================

// List companies
crmRoutes.get('/companies', async (c) => {
  const query = c.req.query();
  const { page, limit } = paginationSchema.parse(query);
  const offset = (page - 1) * limit;
  const { organizationId, search } = query;

  let sql = 'SELECT * FROM companies WHERE organization_id = ?';
  const params = [organizationId];

  if (search) {
    sql += ' AND (name LIKE ? OR domain LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  sql += ' ORDER BY name LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const companies = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({
    companies: companies.results,
    pagination: { page, limit },
  });
});

// Create company
crmRoutes.post('/companies', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const companyId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO companies (
      id, organization_id, owner_id, name, domain, industry,
      size, website, phone, description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    companyId,
    body.organizationId,
    user.id,
    body.name,
    body.domain || null,
    body.industry || null,
    body.size || null,
    body.website || null,
    body.phone || null,
    body.description || null
  ).run();

  const company = await c.env.DB.prepare(
    'SELECT * FROM companies WHERE id = ?'
  ).bind(companyId).first();

  return c.json({ company }, 201);
});

// ============================================
// DEALS
// ============================================

// List deals
crmRoutes.get('/deals', async (c) => {
  const query = c.req.query();
  const { page, limit } = paginationSchema.parse(query);
  const offset = (page - 1) * limit;
  const { organizationId, stage, ownerId } = query;

  let sql = `
    SELECT d.*, c.first_name as contact_first_name, c.last_name as contact_last_name,
           co.name as company_name
    FROM deals d
    LEFT JOIN contacts c ON d.contact_id = c.id
    LEFT JOIN companies co ON d.company_id = co.id
    WHERE d.organization_id = ?
  `;
  const params = [organizationId];

  if (stage) {
    sql += ' AND d.stage = ?';
    params.push(stage);
  }

  if (ownerId) {
    sql += ' AND d.owner_id = ?';
    params.push(ownerId);
  }

  sql += ' ORDER BY d.created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const deals = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({
    deals: deals.results,
    pagination: { page, limit },
  });
});

// Get deal
crmRoutes.get('/deals/:id', async (c) => {
  const dealId = c.req.param('id');

  const deal = await c.env.DB.prepare(`
    SELECT d.*, c.email as contact_email, c.first_name as contact_first_name,
           c.last_name as contact_last_name, co.name as company_name
    FROM deals d
    LEFT JOIN contacts c ON d.contact_id = c.id
    LEFT JOIN companies co ON d.company_id = co.id
    WHERE d.id = ?
  `).bind(dealId).first();

  if (!deal) throw new NotFoundError('Deal');

  const activities = await c.env.DB.prepare(`
    SELECT * FROM activities WHERE deal_id = ?
    ORDER BY created_at DESC LIMIT 20
  `).bind(dealId).all();

  const notes = await c.env.DB.prepare(`
    SELECT n.*, u.first_name, u.last_name FROM notes n
    JOIN users u ON n.user_id = u.id
    WHERE n.deal_id = ?
    ORDER BY n.created_at DESC
  `).bind(dealId).all();

  return c.json({
    deal: {
      ...deal,
      tags: JSON.parse(deal.tags || '[]'),
      customFields: JSON.parse(deal.custom_fields || '{}'),
    },
    activities: activities.results,
    notes: notes.results,
  });
});

// Create deal
crmRoutes.post('/deals', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = createDealSchema.parse(body);

  const dealId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO deals (
      id, organization_id, owner_id, contact_id, company_id,
      name, amount, currency, stage, expected_close_date, source
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    dealId,
    body.organizationId,
    user.id,
    data.contactId || null,
    data.companyId || null,
    data.name,
    data.amount || 0,
    data.currency || 'USD',
    data.stage || 'lead',
    data.expectedCloseDate || null,
    data.source || null
  ).run();

  // Log activity
  await logActivity(c, {
    organizationId: body.organizationId,
    userId: user.id,
    contactId: data.contactId,
    dealId,
    type: 'note',
    subject: 'Deal created',
    description: `Deal "${data.name}" created`,
  });

  const deal = await c.env.DB.prepare(
    'SELECT * FROM deals WHERE id = ?'
  ).bind(dealId).first();

  return c.json({ deal }, 201);
});

// Update deal
crmRoutes.patch('/deals/:id', async (c) => {
  const dealId = c.req.param('id');
  const body = await c.req.json();

  const deal = await c.env.DB.prepare(
    'SELECT * FROM deals WHERE id = ?'
  ).bind(dealId).first();

  if (!deal) throw new NotFoundError('Deal');

  const updates = [];
  const values = [];

  const fields = ['name', 'amount', 'stage', 'probability', 'expected_close_date', 'lost_reason', 'owner_id'];

  for (const field of fields) {
    const camelCase = field.replace(/_([a-z])/g, (_, l) => l.toUpperCase());
    if (body[camelCase] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(body[camelCase]);
    }
  }

  // Track stage changes
  if (body.stage && body.stage !== deal.stage) {
    if (body.stage === 'won') {
      updates.push('actual_close_date = datetime("now")');
    }

    await logActivity(c, {
      organizationId: deal.organization_id,
      userId: c.get('user').id,
      contactId: deal.contact_id,
      dealId,
      type: 'note',
      subject: 'Stage changed',
      description: `Stage changed from ${deal.stage} to ${body.stage}`,
    });
  }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(dealId);

    await c.env.DB.prepare(`
      UPDATE deals SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  const updated = await c.env.DB.prepare(
    'SELECT * FROM deals WHERE id = ?'
  ).bind(dealId).first();

  return c.json({ deal: updated });
});

// ============================================
// ACTIVITIES
// ============================================

// Get activities
crmRoutes.get('/activities', async (c) => {
  const { organizationId, contactId, dealId, type, page = 1, limit = 50 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let sql = 'SELECT * FROM activities WHERE organization_id = ?';
  const params = [organizationId];

  if (contactId) { sql += ' AND contact_id = ?'; params.push(contactId); }
  if (dealId) { sql += ' AND deal_id = ?'; params.push(dealId); }
  if (type) { sql += ' AND type = ?'; params.push(type); }

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const activities = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({ activities: activities.results });
});

// Create activity
crmRoutes.post('/activities', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  await logActivity(c, {
    organizationId: body.organizationId,
    userId: user.id,
    contactId: body.contactId,
    companyId: body.companyId,
    dealId: body.dealId,
    type: body.type,
    subject: body.subject,
    description: body.description,
    dueDate: body.dueDate,
    duration: body.duration,
    outcome: body.outcome,
    status: body.status || 'completed',
  });

  return c.json({ message: 'Activity logged' }, 201);
});

// ============================================
// NOTES
// ============================================

// Add note
crmRoutes.post('/notes', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const noteId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO notes (id, organization_id, user_id, contact_id, company_id, deal_id, content)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(
    noteId,
    body.organizationId,
    user.id,
    body.contactId || null,
    body.companyId || null,
    body.dealId || null,
    body.content
  ).run();

  const note = await c.env.DB.prepare(
    'SELECT * FROM notes WHERE id = ?'
  ).bind(noteId).first();

  return c.json({ note }, 201);
});

// ============================================
// PIPELINE STATS
// ============================================

crmRoutes.get('/pipeline', async (c) => {
  const { organizationId } = c.req.query();

  const pipeline = await c.env.DB.prepare(`
    SELECT stage, COUNT(*) as count, SUM(amount) as value
    FROM deals
    WHERE organization_id = ? AND stage NOT IN ('won', 'lost')
    GROUP BY stage
  `).bind(organizationId).all();

  const totals = await c.env.DB.prepare(`
    SELECT
      SUM(CASE WHEN stage = 'won' THEN amount ELSE 0 END) as won_value,
      COUNT(CASE WHEN stage = 'won' THEN 1 END) as won_count,
      SUM(CASE WHEN stage = 'lost' THEN amount ELSE 0 END) as lost_value,
      COUNT(CASE WHEN stage = 'lost' THEN 1 END) as lost_count
    FROM deals
    WHERE organization_id = ?
  `).bind(organizationId).first();

  return c.json({
    pipeline: pipeline.results,
    totals,
  });
});

// Helper
async function logActivity(c, data) {
  await c.env.DB.prepare(`
    INSERT INTO activities (
      id, organization_id, user_id, contact_id, company_id, deal_id,
      type, subject, description, due_date, duration, outcome, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    data.organizationId,
    data.userId,
    data.contactId || null,
    data.companyId || null,
    data.dealId || null,
    data.type,
    data.subject || null,
    data.description || null,
    data.dueDate || null,
    data.duration || null,
    data.outcome || null,
    data.status || 'completed'
  ).run();
}
