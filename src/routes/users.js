/**
 * NOIZY.ai - User Routes
 */

import { Hono } from 'hono';
import { updateUserSchema, createApiKeySchema, paginationSchema } from '../utils/validation.js';
import { hashPassword, verifyPassword, generateApiKey, hashApiKey } from '../utils/crypto.js';
import { ApiError, NotFoundError } from '../middleware/errorHandler.js';
import { requireRole } from '../middleware/auth.js';

export const userRoutes = new Hono();

// Get current user
userRoutes.get('/me', async (c) => {
  const user = c.get('user');

  const preferences = await c.env.DB.prepare(
    'SELECT * FROM user_preferences WHERE user_id = ?'
  ).bind(user.id).first();

  const orgs = await c.env.DB.prepare(`
    SELECT o.*, om.role as member_role
    FROM organizations o
    JOIN organization_members om ON o.id = om.organization_id
    WHERE om.user_id = ?
  `).bind(user.id).all();

  return c.json({
    user: sanitizeUser(user),
    preferences: preferences || {},
    organizations: orgs.results,
  });
});

// Update current user
userRoutes.patch('/me', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = updateUserSchema.parse(body);

  const updates = [];
  const values = [];

  if (data.firstName !== undefined) { updates.push('first_name = ?'); values.push(data.firstName); }
  if (data.lastName !== undefined) { updates.push('last_name = ?'); values.push(data.lastName); }
  if (data.phone !== undefined) { updates.push('phone = ?'); values.push(data.phone); }
  if (data.timezone !== undefined) { updates.push('timezone = ?'); values.push(data.timezone); }
  if (data.language !== undefined) { updates.push('language = ?'); values.push(data.language); }
  if (data.preferredAgent !== undefined) { updates.push('preferred_agent = ?'); values.push(data.preferredAgent); }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(user.id);

    await c.env.DB.prepare(`
      UPDATE users SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  const updated = await c.env.DB.prepare(
    'SELECT * FROM users WHERE id = ?'
  ).bind(user.id).first();

  return c.json({ user: sanitizeUser(updated) });
});

// Change password
userRoutes.post('/me/password', async (c) => {
  const user = c.get('user');
  const { currentPassword, newPassword } = await c.req.json();

  const fullUser = await c.env.DB.prepare(
    'SELECT password_hash FROM users WHERE id = ?'
  ).bind(user.id).first();

  const valid = await verifyPassword(currentPassword, fullUser.password_hash);
  if (!valid) {
    throw new ApiError('Current password is incorrect', 400, 'INVALID_PASSWORD');
  }

  const newHash = await hashPassword(newPassword);
  await c.env.DB.prepare(`
    UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?
  `).bind(newHash, user.id).run();

  return c.json({ message: 'Password updated successfully' });
});

// Update preferences
userRoutes.patch('/me/preferences', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const fields = ['notification_email', 'notification_sms', 'notification_push',
                  'marketing_emails', 'theme', 'dashboard_layout'];

  const updates = [];
  const values = [];

  for (const field of fields) {
    const camelCase = field.replace(/_([a-z])/g, (_, l) => l.toUpperCase());
    if (body[camelCase] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(typeof body[camelCase] === 'object'
        ? JSON.stringify(body[camelCase])
        : body[camelCase]);
    }
  }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(user.id);

    await c.env.DB.prepare(`
      UPDATE user_preferences SET ${updates.join(', ')} WHERE user_id = ?
    `).bind(...values).run();
  }

  const prefs = await c.env.DB.prepare(
    'SELECT * FROM user_preferences WHERE user_id = ?'
  ).bind(user.id).first();

  return c.json({ preferences: prefs });
});

// Get API keys
userRoutes.get('/me/api-keys', async (c) => {
  const user = c.get('user');

  const keys = await c.env.DB.prepare(`
    SELECT id, name, key_prefix, scopes, rate_limit, last_used_at, expires_at, created_at
    FROM api_keys WHERE user_id = ?
    ORDER BY created_at DESC
  `).bind(user.id).all();

  return c.json({
    keys: keys.results.map(k => ({
      ...k,
      scopes: JSON.parse(k.scopes || '[]'),
    })),
  });
});

// Create API key
userRoutes.post('/me/api-keys', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = createApiKeySchema.parse(body);

  const key = generateApiKey();
  const keyHash = await hashApiKey(key);
  const keyId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO api_keys (id, user_id, name, key_hash, key_prefix, scopes, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(
    keyId,
    user.id,
    data.name,
    keyHash,
    key.substring(0, 12),
    JSON.stringify(data.scopes || ['*']),
    data.expiresAt || null
  ).run();

  return c.json({
    message: 'API key created',
    key: key, // Only shown once!
    id: keyId,
    prefix: key.substring(0, 12),
  }, 201);
});

// Delete API key
userRoutes.delete('/me/api-keys/:id', async (c) => {
  const user = c.get('user');
  const keyId = c.req.param('id');

  const result = await c.env.DB.prepare(
    'DELETE FROM api_keys WHERE id = ? AND user_id = ?'
  ).bind(keyId, user.id).run();

  if (result.changes === 0) {
    throw new NotFoundError('API key');
  }

  return c.json({ message: 'API key deleted' });
});

// Enable 2FA
userRoutes.post('/me/2fa/enable', async (c) => {
  const user = c.get('user');

  // Generate secret
  const secret = generateTOTPSecret();

  // Store temporarily
  await c.env.SESSIONS.put(
    `2fa-setup:${user.id}`,
    secret,
    { expirationTtl: 600 }
  );

  const otpAuthUrl = `otpauth://totp/NOIZY.ai:${user.email}?secret=${secret}&issuer=NOIZY.ai`;

  return c.json({
    secret,
    otpAuthUrl,
  });
});

// Confirm 2FA
userRoutes.post('/me/2fa/confirm', async (c) => {
  const user = c.get('user');
  const { code } = await c.req.json();

  const secret = await c.env.SESSIONS.get(`2fa-setup:${user.id}`);
  if (!secret) {
    throw new ApiError('2FA setup expired', 400, '2FA_EXPIRED');
  }

  // Verify code
  const isValid = await verifyTOTP(code, secret);
  if (!isValid) {
    throw new ApiError('Invalid code', 400, 'INVALID_CODE');
  }

  await c.env.DB.prepare(`
    UPDATE users SET two_factor_enabled = 1, two_factor_secret = ?, updated_at = datetime('now')
    WHERE id = ?
  `).bind(secret, user.id).run();

  await c.env.SESSIONS.delete(`2fa-setup:${user.id}`);

  // Generate backup codes
  const backupCodes = generateBackupCodes();
  await c.env.DB.prepare(`
    UPDATE users SET metadata = json_set(metadata, '$.backupCodes', ?)
    WHERE id = ?
  `).bind(JSON.stringify(backupCodes), user.id).run();

  return c.json({
    message: '2FA enabled successfully',
    backupCodes,
  });
});

// Disable 2FA
userRoutes.post('/me/2fa/disable', async (c) => {
  const user = c.get('user');
  const { password } = await c.req.json();

  const fullUser = await c.env.DB.prepare(
    'SELECT password_hash FROM users WHERE id = ?'
  ).bind(user.id).first();

  const valid = await verifyPassword(password, fullUser.password_hash);
  if (!valid) {
    throw new ApiError('Invalid password', 400, 'INVALID_PASSWORD');
  }

  await c.env.DB.prepare(`
    UPDATE users SET two_factor_enabled = 0, two_factor_secret = NULL, updated_at = datetime('now')
    WHERE id = ?
  `).bind(user.id).run();

  return c.json({ message: '2FA disabled' });
});

// Admin: List users
userRoutes.get('/', requireRole('admin', 'super_admin'), async (c) => {
  const query = c.req.query();
  const { page, limit } = paginationSchema.parse(query);
  const offset = (page - 1) * limit;

  const { status, role, search } = query;

  let sql = 'SELECT * FROM users WHERE 1=1';
  const params = [];

  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (role) { sql += ' AND role = ?'; params.push(role); }
  if (search) {
    sql += ' AND (email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const users = await c.env.DB.prepare(sql).bind(...params).all();

  const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as count').replace(/LIMIT.*/g, '');
  const countParams = params.slice(0, -2);
  const { count } = await c.env.DB.prepare(countSql).bind(...countParams).first();

  return c.json({
    users: users.results.map(sanitizeUser),
    pagination: {
      page,
      limit,
      total: count,
      pages: Math.ceil(count / limit),
    },
  });
});

// Admin: Get user by ID
userRoutes.get('/:id', requireRole('admin', 'super_admin'), async (c) => {
  const userId = c.req.param('id');

  const user = await c.env.DB.prepare(
    'SELECT * FROM users WHERE id = ?'
  ).bind(userId).first();

  if (!user) throw new NotFoundError('User');

  return c.json({ user: sanitizeUser(user) });
});

// Admin: Update user
userRoutes.patch('/:id', requireRole('admin', 'super_admin'), async (c) => {
  const userId = c.req.param('id');
  const body = await c.req.json();

  const user = await c.env.DB.prepare(
    'SELECT * FROM users WHERE id = ?'
  ).bind(userId).first();

  if (!user) throw new NotFoundError('User');

  const { role, status } = body;
  const updates = [];
  const values = [];

  if (role) { updates.push('role = ?'); values.push(role); }
  if (status) { updates.push('status = ?'); values.push(status); }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(userId);

    await c.env.DB.prepare(`
      UPDATE users SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  const updated = await c.env.DB.prepare(
    'SELECT * FROM users WHERE id = ?'
  ).bind(userId).first();

  return c.json({ user: sanitizeUser(updated) });
});

// Helpers
function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    phone: user.phone,
    role: user.role,
    status: user.status,
    emailVerified: !!user.email_verified,
    phoneVerified: !!user.phone_verified,
    twoFactorEnabled: !!user.two_factor_enabled,
    preferredAgent: user.preferred_agent,
    timezone: user.timezone,
    language: user.language,
    avatarUrl: user.avatar_url,
    lastLoginAt: user.last_login_at,
    createdAt: user.created_at,
  };
}

function generateTOTPSecret() {
  const buffer = new Uint8Array(20);
  crypto.getRandomValues(buffer);
  return base32Encode(buffer);
}

function base32Encode(buffer) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += alphabet[(value << (5 - bits)) & 31];
  }

  return output;
}

function generateBackupCodes() {
  const codes = [];
  for (let i = 0; i < 10; i++) {
    const buffer = new Uint8Array(4);
    crypto.getRandomValues(buffer);
    codes.push(Array.from(buffer).map(b => b.toString(16).padStart(2, '0')).join(''));
  }
  return codes;
}

async function verifyTOTP(code, secret) {
  const encoder = new TextEncoder();
  const time = Math.floor(Date.now() / 30000);

  for (let i = -1; i <= 1; i++) {
    const counter = time + i;
    const data = new ArrayBuffer(8);
    new DataView(data).setBigUint64(0, BigInt(counter), false);

    const keyData = base32Decode(secret);
    const key = await crypto.subtle.importKey(
      'raw', keyData, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
    );

    const hash = await crypto.subtle.sign('HMAC', key, data);
    const hashArray = new Uint8Array(hash);
    const offset = hashArray[hashArray.length - 1] & 0xf;
    const otp = ((hashArray[offset] & 0x7f) << 24 |
                 (hashArray[offset + 1] & 0xff) << 16 |
                 (hashArray[offset + 2] & 0xff) << 8 |
                 (hashArray[offset + 3] & 0xff)) % 1000000;

    if (otp.toString().padStart(6, '0') === code) return true;
  }
  return false;
}

function base32Decode(str) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let value = 0;
  const output = [];

  for (const char of str.toUpperCase()) {
    const idx = alphabet.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return new Uint8Array(output);
}
