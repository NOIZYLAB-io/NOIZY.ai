/**
 * NOIZY.ai - Authentication Routes
 */

import { Hono } from 'hono';
import { sign, generateSessionId, generateRefreshToken } from '../utils/jwt.js';
import { hashPassword, verifyPassword, generateToken, generateOTP } from '../utils/crypto.js';
import { registerSchema, loginSchema, emailSchema, passwordSchema } from '../utils/validation.js';
import { ApiError } from '../middleware/errorHandler.js';

export const authRoutes = new Hono();

// Register
authRoutes.post('/register', async (c) => {
  const body = await c.req.json();
  const data = registerSchema.parse(body);

  // Check if email exists
  const existing = await c.env.DB.prepare(
    'SELECT id FROM users WHERE email = ?'
  ).bind(data.email).first();

  if (existing) {
    throw new ApiError('Email already registered', 409, 'EMAIL_EXISTS');
  }

  // Create user
  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(data.password);
  const verificationToken = generateToken();

  await c.env.DB.prepare(`
    INSERT INTO users (id, email, password_hash, first_name, last_name, phone, timezone, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `).bind(
    userId,
    data.email,
    passwordHash,
    data.firstName || null,
    data.lastName || null,
    data.phone || null,
    data.timezone || 'UTC'
  ).run();

  // Create preferences
  await c.env.DB.prepare(`
    INSERT INTO user_preferences (id, user_id) VALUES (?, ?)
  `).bind(crypto.randomUUID(), userId).run();

  // Store verification token
  await c.env.SESSIONS.put(
    `verify:${verificationToken}`,
    JSON.stringify({ userId, email: data.email }),
    { expirationTtl: 86400 } // 24 hours
  );

  // Queue verification email
  await c.env.EMAIL_QUEUE.send({
    type: 'verification',
    to: data.email,
    data: { token: verificationToken, firstName: data.firstName },
  });

  // Auto-login if no verification required in dev
  if (c.env.ENVIRONMENT === 'development') {
    const session = await createSession(c, userId);
    return c.json({
      message: 'Registration successful',
      user: { id: userId, email: data.email },
      ...session,
    }, 201);
  }

  return c.json({
    message: 'Registration successful. Please check your email to verify your account.',
    userId,
  }, 201);
});

// Login
authRoutes.post('/login', async (c) => {
  const body = await c.req.json();
  const data = loginSchema.parse(body);

  const user = await c.env.DB.prepare(`
    SELECT * FROM users WHERE email = ?
  `).bind(data.email).first();

  if (!user) {
    await logSecurityEvent(c, null, 'login_failure', 'User not found');
    throw new ApiError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  if (user.status === 'suspended') {
    throw new ApiError('Account suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const validPassword = await verifyPassword(data.password, user.password_hash);
  if (!validPassword) {
    await logSecurityEvent(c, user.id, 'login_failure', 'Invalid password');
    throw new ApiError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Check 2FA
  if (user.two_factor_enabled) {
    const challengeToken = generateToken();
    await c.env.SESSIONS.put(
      `2fa:${challengeToken}`,
      JSON.stringify({ userId: user.id }),
      { expirationTtl: 300 }
    );

    return c.json({
      requiresTwoFactor: true,
      challengeToken,
    });
  }

  const session = await createSession(c, user.id, data.remember);
  await logSecurityEvent(c, user.id, 'login_success');

  return c.json({
    message: 'Login successful',
    user: sanitizeUser(user),
    ...session,
  });
});

// 2FA Verify
authRoutes.post('/2fa/verify', async (c) => {
  const { challengeToken, code } = await c.req.json();

  const challenge = await c.env.SESSIONS.get(`2fa:${challengeToken}`, { type: 'json' });
  if (!challenge) {
    throw new ApiError('Invalid or expired challenge', 401, 'INVALID_CHALLENGE');
  }

  const user = await c.env.DB.prepare(
    'SELECT * FROM users WHERE id = ?'
  ).bind(challenge.userId).first();

  // Verify TOTP code
  const isValid = await verifyTOTP(code, user.two_factor_secret);
  if (!isValid) {
    await logSecurityEvent(c, user.id, 'mfa_failure');
    throw new ApiError('Invalid code', 401, 'INVALID_CODE');
  }

  await c.env.SESSIONS.delete(`2fa:${challengeToken}`);
  const session = await createSession(c, user.id);
  await logSecurityEvent(c, user.id, 'login_success');

  return c.json({
    message: 'Login successful',
    user: sanitizeUser(user),
    ...session,
  });
});

// Logout
authRoutes.post('/logout', async (c) => {
  const authHeader = c.req.header('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const payload = await verify(token, c.env.JWT_SECRET);
      await c.env.SESSIONS.delete(`session:${payload.sessionId}`);
      await logSecurityEvent(c, payload.userId, 'logout');
    } catch (e) {
      // Token invalid, just proceed
    }
  }

  return c.json({ message: 'Logged out successfully' });
});

// Verify Email
authRoutes.post('/verify-email', async (c) => {
  const { token } = await c.req.json();

  const data = await c.env.SESSIONS.get(`verify:${token}`, { type: 'json' });
  if (!data) {
    throw new ApiError('Invalid or expired token', 400, 'INVALID_TOKEN');
  }

  await c.env.DB.prepare(`
    UPDATE users SET email_verified = 1, status = 'active', updated_at = datetime('now')
    WHERE id = ?
  `).bind(data.userId).run();

  await c.env.SESSIONS.delete(`verify:${token}`);

  return c.json({ message: 'Email verified successfully' });
});

// Forgot Password
authRoutes.post('/forgot-password', async (c) => {
  const { email } = await c.req.json();
  const validEmail = emailSchema.parse(email);

  const user = await c.env.DB.prepare(
    'SELECT id, first_name FROM users WHERE email = ?'
  ).bind(validEmail).first();

  // Always return success to prevent email enumeration
  if (user) {
    const resetToken = generateToken();
    await c.env.SESSIONS.put(
      `reset:${resetToken}`,
      JSON.stringify({ userId: user.id }),
      { expirationTtl: 3600 } // 1 hour
    );

    await c.env.EMAIL_QUEUE.send({
      type: 'password_reset',
      to: validEmail,
      data: { token: resetToken, firstName: user.first_name },
    });
  }

  return c.json({ message: 'If an account exists, a password reset link has been sent.' });
});

// Reset Password
authRoutes.post('/reset-password', async (c) => {
  const { token, password } = await c.req.json();
  const validPassword = passwordSchema.parse(password);

  const data = await c.env.SESSIONS.get(`reset:${token}`, { type: 'json' });
  if (!data) {
    throw new ApiError('Invalid or expired token', 400, 'INVALID_TOKEN');
  }

  const passwordHash = await hashPassword(validPassword);

  await c.env.DB.prepare(`
    UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?
  `).bind(passwordHash, data.userId).run();

  await c.env.SESSIONS.delete(`reset:${token}`);
  await logSecurityEvent(c, data.userId, 'password_change');

  // Invalidate all sessions
  await invalidateUserSessions(c, data.userId);

  return c.json({ message: 'Password reset successfully' });
});

// Refresh Token
authRoutes.post('/refresh', async (c) => {
  const { refreshToken } = await c.req.json();

  const data = await c.env.SESSIONS.get(`refresh:${refreshToken}`, { type: 'json' });
  if (!data) {
    throw new ApiError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const user = await c.env.DB.prepare(
    'SELECT * FROM users WHERE id = ? AND status = ?'
  ).bind(data.userId, 'active').first();

  if (!user) {
    throw new ApiError('User not found', 401, 'USER_NOT_FOUND');
  }

  // Delete old refresh token
  await c.env.SESSIONS.delete(`refresh:${refreshToken}`);

  // Create new session
  const session = await createSession(c, user.id);

  return c.json({
    user: sanitizeUser(user),
    ...session,
  });
});

// Helpers
async function createSession(c, userId, remember = false) {
  const sessionId = generateSessionId();
  const refreshToken = generateRefreshToken();
  const expiresIn = remember ? '30d' : '7d';

  const accessToken = await sign(
    { userId, sessionId },
    c.env.JWT_SECRET,
    expiresIn
  );

  // Store session
  const sessionTtl = remember ? 2592000 : 604800; // 30d or 7d
  await c.env.SESSIONS.put(
    `session:${sessionId}`,
    JSON.stringify({
      userId,
      createdAt: Date.now(),
      ip: c.req.header('CF-Connecting-IP'),
      userAgent: c.req.header('User-Agent'),
    }),
    { expirationTtl: sessionTtl }
  );

  // Store refresh token
  await c.env.SESSIONS.put(
    `refresh:${refreshToken}`,
    JSON.stringify({ userId, sessionId }),
    { expirationTtl: sessionTtl * 2 }
  );

  // Update last login
  await c.env.DB.prepare(
    'UPDATE users SET last_login_at = datetime("now") WHERE id = ?'
  ).bind(userId).run();

  return { accessToken, refreshToken, expiresIn };
}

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
    createdAt: user.created_at,
  };
}

async function invalidateUserSessions(c, userId) {
  // In production, you'd want to track session IDs per user
  // For now, we'll rely on token expiration
  await c.env.DB.prepare(`
    DELETE FROM user_sessions WHERE user_id = ?
  `).bind(userId).run();
}

async function logSecurityEvent(c, userId, eventType, description = '') {
  await c.env.DB.prepare(`
    INSERT INTO security_events (id, user_id, event_type, description, ip_address, user_agent)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    userId,
    eventType,
    description,
    c.req.header('CF-Connecting-IP'),
    c.req.header('User-Agent')
  ).run();
}

async function verifyTOTP(code, secret) {
  // Simple TOTP verification (in production use a proper library)
  const encoder = new TextEncoder();
  const time = Math.floor(Date.now() / 30000);

  for (let i = -1; i <= 1; i++) {
    const counter = time + i;
    const data = new ArrayBuffer(8);
    new DataView(data).setBigUint64(0, BigInt(counter), false);

    const key = await crypto.subtle.importKey(
      'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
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
