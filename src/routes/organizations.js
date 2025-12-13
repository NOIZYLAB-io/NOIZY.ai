/**
 * NOIZY.ai - Organization Routes
 */

import { Hono } from 'hono';
import { createOrgSchema, paginationSchema } from '../utils/validation.js';
import { ApiError, NotFoundError, ForbiddenError } from '../middleware/errorHandler.js';
import { generateToken } from '../utils/crypto.js';

export const orgRoutes = new Hono();

// List user's organizations
orgRoutes.get('/', async (c) => {
  const user = c.get('user');

  const orgs = await c.env.DB.prepare(`
    SELECT o.*, om.role as member_role,
           (SELECT COUNT(*) FROM organization_members WHERE organization_id = o.id) as member_count
    FROM organizations o
    JOIN organization_members om ON o.id = om.organization_id
    WHERE om.user_id = ?
    ORDER BY o.created_at DESC
  `).bind(user.id).all();

  return c.json({ organizations: orgs.results });
});

// Create organization
orgRoutes.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = createOrgSchema.parse(body);

  const slug = data.slug || generateSlug(data.name);

  // Check slug uniqueness
  const existing = await c.env.DB.prepare(
    'SELECT id FROM organizations WHERE slug = ?'
  ).bind(slug).first();

  if (existing) {
    throw new ApiError('Organization slug already exists', 409, 'SLUG_EXISTS');
  }

  const orgId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO organizations (id, name, slug, website, industry, size, billing_email)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(
    orgId,
    data.name,
    slug,
    data.website || null,
    data.industry || null,
    data.size || null,
    user.email
  ).run();

  // Add creator as owner
  await c.env.DB.prepare(`
    INSERT INTO organization_members (id, organization_id, user_id, role)
    VALUES (?, ?, ?, 'owner')
  `).bind(crypto.randomUUID(), orgId, user.id).run();

  const org = await c.env.DB.prepare(
    'SELECT * FROM organizations WHERE id = ?'
  ).bind(orgId).first();

  return c.json({ organization: org }, 201);
});

// Get organization
orgRoutes.get('/:id', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');

  const org = await getOrgWithAccess(c, orgId, user.id);

  const stats = await c.env.DB.prepare(`
    SELECT
      (SELECT COUNT(*) FROM organization_members WHERE organization_id = ?) as members,
      (SELECT COUNT(*) FROM contacts WHERE organization_id = ?) as contacts,
      (SELECT COUNT(*) FROM deals WHERE organization_id = ?) as deals,
      (SELECT COUNT(*) FROM conversations WHERE organization_id = ?) as conversations
  `).bind(orgId, orgId, orgId, orgId).first();

  return c.json({
    organization: org,
    stats,
  });
});

// Update organization
orgRoutes.patch('/:id', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');
  const body = await c.req.json();

  await requireOrgRole(c, orgId, user.id, ['owner', 'admin']);

  const updates = [];
  const values = [];

  const fields = ['name', 'website', 'industry', 'size', 'billing_email', 'settings'];
  for (const field of fields) {
    if (body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(typeof body[field] === 'object' ? JSON.stringify(body[field]) : body[field]);
    }
  }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(orgId);

    await c.env.DB.prepare(`
      UPDATE organizations SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  const org = await c.env.DB.prepare(
    'SELECT * FROM organizations WHERE id = ?'
  ).bind(orgId).first();

  return c.json({ organization: org });
});

// Delete organization
orgRoutes.delete('/:id', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');

  await requireOrgRole(c, orgId, user.id, ['owner']);

  await c.env.DB.prepare('DELETE FROM organizations WHERE id = ?').bind(orgId).run();

  return c.json({ message: 'Organization deleted' });
});

// List members
orgRoutes.get('/:id/members', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');

  await getOrgWithAccess(c, orgId, user.id);

  const members = await c.env.DB.prepare(`
    SELECT u.id, u.email, u.first_name, u.last_name, u.avatar_url,
           om.role, om.joined_at
    FROM organization_members om
    JOIN users u ON om.user_id = u.id
    WHERE om.organization_id = ?
    ORDER BY om.joined_at
  `).bind(orgId).all();

  return c.json({ members: members.results });
});

// Invite member
orgRoutes.post('/:id/invitations', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');
  const { email, role = 'member' } = await c.req.json();

  await requireOrgRole(c, orgId, user.id, ['owner', 'admin']);

  // Check if already a member
  const existing = await c.env.DB.prepare(`
    SELECT om.id FROM organization_members om
    JOIN users u ON om.user_id = u.id
    WHERE om.organization_id = ? AND u.email = ?
  `).bind(orgId, email).first();

  if (existing) {
    throw new ApiError('User is already a member', 409, 'ALREADY_MEMBER');
  }

  const token = generateToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await c.env.DB.prepare(`
    INSERT INTO invitations (id, organization_id, email, role, token, invited_by, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    orgId,
    email,
    role,
    token,
    user.id,
    expiresAt
  ).run();

  // Get org name for email
  const org = await c.env.DB.prepare(
    'SELECT name FROM organizations WHERE id = ?'
  ).bind(orgId).first();

  // Send invitation email
  await c.env.EMAIL_QUEUE.send({
    type: 'invitation',
    to: email,
    data: {
      token,
      organizationName: org.name,
      inviterName: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email,
      role,
    },
  });

  return c.json({ message: 'Invitation sent' }, 201);
});

// Accept invitation
orgRoutes.post('/invitations/:token/accept', async (c) => {
  const user = c.get('user');
  const token = c.req.param('token');

  const invitation = await c.env.DB.prepare(`
    SELECT * FROM invitations
    WHERE token = ? AND expires_at > datetime('now') AND accepted_at IS NULL
  `).bind(token).first();

  if (!invitation) {
    throw new ApiError('Invalid or expired invitation', 400, 'INVALID_INVITATION');
  }

  // Add as member
  await c.env.DB.prepare(`
    INSERT INTO organization_members (id, organization_id, user_id, role, invited_by)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    invitation.organization_id,
    user.id,
    invitation.role,
    invitation.invited_by
  ).run();

  // Mark invitation as accepted
  await c.env.DB.prepare(`
    UPDATE invitations SET accepted_at = datetime('now') WHERE id = ?
  `).bind(invitation.id).run();

  const org = await c.env.DB.prepare(
    'SELECT * FROM organizations WHERE id = ?'
  ).bind(invitation.organization_id).first();

  return c.json({
    message: 'Invitation accepted',
    organization: org,
  });
});

// Update member role
orgRoutes.patch('/:id/members/:userId', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');
  const targetUserId = c.req.param('userId');
  const { role } = await c.req.json();

  await requireOrgRole(c, orgId, user.id, ['owner']);

  if (targetUserId === user.id) {
    throw new ApiError('Cannot change your own role', 400, 'SELF_ROLE_CHANGE');
  }

  await c.env.DB.prepare(`
    UPDATE organization_members SET role = ?
    WHERE organization_id = ? AND user_id = ?
  `).bind(role, orgId, targetUserId).run();

  return c.json({ message: 'Role updated' });
});

// Remove member
orgRoutes.delete('/:id/members/:userId', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');
  const targetUserId = c.req.param('userId');

  await requireOrgRole(c, orgId, user.id, ['owner', 'admin']);

  if (targetUserId === user.id) {
    throw new ApiError('Cannot remove yourself', 400, 'SELF_REMOVE');
  }

  // Check target's role
  const targetMember = await c.env.DB.prepare(`
    SELECT role FROM organization_members WHERE organization_id = ? AND user_id = ?
  `).bind(orgId, targetUserId).first();

  if (targetMember?.role === 'owner') {
    throw new ApiError('Cannot remove owner', 403, 'CANNOT_REMOVE_OWNER');
  }

  await c.env.DB.prepare(`
    DELETE FROM organization_members WHERE organization_id = ? AND user_id = ?
  `).bind(orgId, targetUserId).run();

  return c.json({ message: 'Member removed' });
});

// Teams
orgRoutes.get('/:id/teams', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');

  await getOrgWithAccess(c, orgId, user.id);

  const teams = await c.env.DB.prepare(`
    SELECT t.*,
           (SELECT COUNT(*) FROM team_members WHERE team_id = t.id) as member_count
    FROM teams t
    WHERE t.organization_id = ?
    ORDER BY t.name
  `).bind(orgId).all();

  return c.json({ teams: teams.results });
});

orgRoutes.post('/:id/teams', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');
  const { name, description, color } = await c.req.json();

  await requireOrgRole(c, orgId, user.id, ['owner', 'admin']);

  const teamId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO teams (id, organization_id, name, description, color)
    VALUES (?, ?, ?, ?, ?)
  `).bind(teamId, orgId, name, description || null, color || '#6366f1').run();

  const team = await c.env.DB.prepare(
    'SELECT * FROM teams WHERE id = ?'
  ).bind(teamId).first();

  return c.json({ team }, 201);
});

// Helpers
async function getOrgWithAccess(c, orgId, userId) {
  const org = await c.env.DB.prepare(`
    SELECT o.*, om.role as member_role
    FROM organizations o
    JOIN organization_members om ON o.id = om.organization_id
    WHERE o.id = ? AND om.user_id = ?
  `).bind(orgId, userId).first();

  if (!org) throw new NotFoundError('Organization');

  return org;
}

async function requireOrgRole(c, orgId, userId, roles) {
  const member = await c.env.DB.prepare(`
    SELECT role FROM organization_members
    WHERE organization_id = ? AND user_id = ?
  `).bind(orgId, userId).first();

  if (!member || !roles.includes(member.role)) {
    throw new ForbiddenError('Insufficient permissions');
  }

  return member;
}

function generateSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 50);
}
