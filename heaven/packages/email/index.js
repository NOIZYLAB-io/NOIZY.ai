/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI GALAXY — Email Service
 *
 *   Handles all email operations across the NOIZY.AI ecosystem:
 *   - Email confirmation/verification
 *   - Transactional emails
 *   - Booking confirmations
 *   - Waitlist notifications
 *
 *   Uses MailChannels (free for Cloudflare Workers) or Resend API
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════
// TOKEN GENERATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Generate a secure random token for email confirmation
 * @param {number} length - Token length (default 32)
 * @returns {string} Hex token
 */
export function generateToken(length = 32) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate a human-readable booking code
 * @returns {string} Booking code like "NOIZY-A1B2C3"
 */
export function generateBookingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  // Excluding confusing chars
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `NOIZY-${code}`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// EMAIL SENDING (MailChannels - Free for CF Workers)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Send email via MailChannels (free for Cloudflare Workers)
 * @param {Object} options - Email options
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
export async function sendEmail(options) {
  const {
    to,
    toName,
    subject,
    html,
    text,
    from = 'hello@noizy.ai',
    fromName = 'NOIZY.AI',
    replyTo = 'help@noizy.ai'
  } = options;

  try {
    const response = await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [
          {
            to: [{ email: to, name: toName || to }],
          },
        ],
        from: {
          email: from,
          name: fromName,
        },
        reply_to: {
          email: replyTo,
          name: fromName
        },
        subject: subject,
        content: [
          ...(text ? [{ type: 'text/plain', value: text }] : []),
          { type: 'text/html', value: html },
        ],
      }),
    });

    if (response.status === 202 || response.status === 200) {
      return { success: true, messageId: `mc-${Date.now()}` };
    }

    const errorText = await response.text();
    console.error('MailChannels error:', response.status, errorText);
    return { success: false, error: `MailChannels error: ${response.status}` };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// EMAIL TEMPLATES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Generate email confirmation template
 */
export function emailConfirmationTemplate({ name, confirmUrl, service, expiresIn = '24 hours' }) {
  const serviceNames = {
    vox: 'NOIZYVOX Voice AI Guild',
    codemaster: 'CODEMASTER Waitlist',
    lab: 'NOIZYLAB CPU Repair',
    books: 'FISHYBOOKS',
    portal: 'NOIZY.AI'
  };

  const serviceColors = {
    vox: '#ff3366',
    codemaster: '#00ff88',
    lab: '#00aaff',
    books: '#ff9500',
    portal: '#8855ff'
  };

  const serviceName = serviceNames[service] || 'NOIZY.AI';
  const color = serviceColors[service] || '#8855ff';

  return {
    subject: `Confirm your email for ${serviceName}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirm Your Email</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a12; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a12; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #1a1a2e; border-radius: 20px; overflow: hidden;">

          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 20px; text-align: center; background: linear-gradient(135deg, ${color}22, transparent);">
              <h1 style="margin: 0; font-size: 32px; color: ${color};">NOIZY.AI</h1>
              <p style="margin: 10px 0 0; color: #888; font-size: 14px;">${serviceName}</p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 20px 40px 40px;">
              <h2 style="color: #ffffff; font-size: 24px; margin: 0 0 20px;">
                ${name ? `Hey ${name}!` : 'Hey there!'}
              </h2>

              <p style="color: #cccccc; font-size: 16px; line-height: 1.6; margin: 0 0 30px;">
                Thanks for joining the NOIZY.AI Galaxy! Please confirm your email address to complete your registration.
              </p>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 20px 0;">
                    <a href="${confirmUrl}"
                       style="display: inline-block; background: ${color}; color: #ffffff; padding: 16px 40px;
                              font-size: 18px; font-weight: 600; text-decoration: none; border-radius: 50px;
                              box-shadow: 0 4px 20px ${color}44;">
                      Confirm My Email
                    </a>
                  </td>
                </tr>
              </table>

              <p style="color: #888888; font-size: 14px; line-height: 1.6; margin: 30px 0 0;">
                This link expires in ${expiresIn}. If you didn't sign up for ${serviceName}, you can safely ignore this email.
              </p>

              <!-- Fallback URL -->
              <p style="color: #666666; font-size: 12px; line-height: 1.6; margin: 20px 0 0; word-break: break-all;">
                Can't click the button? Copy this link:<br>
                <a href="${confirmUrl}" style="color: ${color};">${confirmUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 30px 40px; background: #0f0f1a; text-align: center; border-top: 1px solid #2a2a3e;">
              <p style="color: #666666; font-size: 12px; margin: 0 0 10px;">
                Part of the NOIZY.AI Galaxy<br>
                Powered by 40 years of Fish Music Inc.
              </p>
              <p style="color: ${color}; font-size: 18px; font-weight: 900; margin: 10px 0 0;">
                GORUNFREE
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    text: `
Confirm your email for ${serviceName}

${name ? `Hey ${name}!` : 'Hey there!'}

Thanks for joining the NOIZY.AI Galaxy! Please confirm your email address by clicking the link below:

${confirmUrl}

This link expires in ${expiresIn}.

If you didn't sign up for ${serviceName}, you can safely ignore this email.

---
NOIZY.AI - Where Sound is the Soul of Everything
GORUNFREE
`
  };
}

/**
 * Generate welcome email template (sent after confirmation)
 */
export function welcomeEmailTemplate({ name, service, dashboardUrl }) {
  const serviceInfo = {
    vox: {
      name: 'NOIZYVOX Voice AI Guild',
      color: '#ff3366',
      icon: '🎤',
      message: "You're now part of the world's first artist-owned voice AI guild. Your voice, your rules, your future.",
      nextSteps: [
        'Complete your artist profile',
        'Record your voice samples',
        'Set your voice preferences and boundaries',
        'Start earning with 75/25 split!'
      ]
    },
    codemaster: {
      name: 'CODEMASTER',
      color: '#00ff88',
      icon: '🖥️',
      message: "You're on the waitlist for the world's first voice-first infrastructure command center.",
      nextSteps: [
        'We\'ll notify you when early access opens',
        'Your position is saved',
        'Get ready to command your infrastructure with your voice'
      ]
    },
    lab: {
      name: 'NOIZYLAB',
      color: '#00aaff',
      icon: '💻',
      message: 'Your account is set up for our $89 flat-rate CPU repair service.',
      nextSteps: [
        'Book a repair when you need one',
        'Track your repairs online',
        'Get same-day service'
      ]
    }
  };

  const info = serviceInfo[service] || serviceInfo.vox;

  return {
    subject: `Welcome to ${info.name}! ${info.icon}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a12; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a12; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #1a1a2e; border-radius: 20px; overflow: hidden;">

          <tr>
            <td style="padding: 40px; text-align: center; background: linear-gradient(135deg, ${info.color}22, transparent);">
              <div style="font-size: 60px; margin-bottom: 20px;">${info.icon}</div>
              <h1 style="margin: 0; font-size: 32px; color: ${info.color};">Welcome to ${info.name}!</h1>
            </td>
          </tr>

          <tr>
            <td style="padding: 20px 40px 40px;">
              <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 20px;">
                ${name ? `${name}, you're in!` : "You're in!"}
              </h2>

              <p style="color: #cccccc; font-size: 16px; line-height: 1.6; margin: 0 0 30px;">
                ${info.message}
              </p>

              <h3 style="color: #ffffff; font-size: 16px; margin: 0 0 15px;">Next Steps:</h3>
              <ul style="color: #cccccc; font-size: 14px; line-height: 2; padding-left: 20px; margin: 0 0 30px;">
                ${info.nextSteps.map(step => `<li>${step}</li>`).join('')}
              </ul>

              ${dashboardUrl ? `
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${dashboardUrl}"
                       style="display: inline-block; background: ${info.color}; color: #ffffff; padding: 14px 32px;
                              font-size: 16px; font-weight: 600; text-decoration: none; border-radius: 50px;">
                      Go to Dashboard
                    </a>
                  </td>
                </tr>
              </table>
              ` : ''}
            </td>
          </tr>

          <tr>
            <td style="padding: 30px 40px; background: #0f0f1a; text-align: center; border-top: 1px solid #2a2a3e;">
              <p style="color: #666666; font-size: 12px; margin: 0 0 10px;">
                Questions? Reply to this email or reach us at help@noizy.ai
              </p>
              <p style="color: ${info.color}; font-size: 18px; font-weight: 900; margin: 10px 0 0;">
                GORUNFREE
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    text: `
Welcome to ${info.name}!

${name ? `${name}, you're in!` : "You're in!"}

${info.message}

Next Steps:
${info.nextSteps.map(step => `- ${step}`).join('\n')}

${dashboardUrl ? `Go to your dashboard: ${dashboardUrl}` : ''}

Questions? Reply to this email or reach us at help@noizy.ai

---
NOIZY.AI - GORUNFREE
`
  };
}

/**
 * Generate booking confirmation email template
 */
export function bookingConfirmationTemplate({ name, email, bookingCode, deviceType, issueDescription, preferredDate, price = 89 }) {
  return {
    subject: `NOIZYLAB Booking Confirmed: ${bookingCode}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a12; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a12; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #1a1a2e; border-radius: 20px; overflow: hidden;">

          <tr>
            <td style="padding: 40px; text-align: center; background: linear-gradient(135deg, #00aaff22, transparent);">
              <div style="font-size: 60px; margin-bottom: 20px;">💻</div>
              <h1 style="margin: 0; font-size: 28px; color: #00aaff;">Booking Confirmed!</h1>
            </td>
          </tr>

          <tr>
            <td style="padding: 20px 40px 40px;">
              <p style="color: #cccccc; font-size: 16px; line-height: 1.6; margin: 0 0 30px;">
                ${name ? `Hey ${name},` : 'Hey there,'} your repair booking is confirmed!
              </p>

              <!-- Booking Details Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background: #0f0f1a; border-radius: 15px; margin-bottom: 30px;">
                <tr>
                  <td style="padding: 25px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #2a2a3e;">
                          <span style="color: #888; font-size: 12px; text-transform: uppercase;">Booking Code</span><br>
                          <span style="color: #00aaff; font-size: 24px; font-weight: 900;">${bookingCode}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 15px 0 10px;">
                          <table width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td width="50%" style="padding: 5px 0;">
                                <span style="color: #888; font-size: 12px;">Device</span><br>
                                <span style="color: #fff; font-size: 14px;">${deviceType || 'Not specified'}</span>
                              </td>
                              <td width="50%" style="padding: 5px 0;">
                                <span style="color: #888; font-size: 12px;">Price</span><br>
                                <span style="color: #00ff88; font-size: 20px; font-weight: 700;">$${price}</span>
                              </td>
                            </tr>
                            ${preferredDate ? `
                            <tr>
                              <td colspan="2" style="padding: 10px 0 5px;">
                                <span style="color: #888; font-size: 12px;">Preferred Date</span><br>
                                <span style="color: #fff; font-size: 14px;">${preferredDate}</span>
                              </td>
                            </tr>
                            ` : ''}
                            ${issueDescription ? `
                            <tr>
                              <td colspan="2" style="padding: 10px 0 5px;">
                                <span style="color: #888; font-size: 12px;">Issue</span><br>
                                <span style="color: #fff; font-size: 14px;">${issueDescription}</span>
                              </td>
                            </tr>
                            ` : ''}
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <h3 style="color: #ffffff; font-size: 16px; margin: 0 0 15px;">What's Next?</h3>
              <ul style="color: #cccccc; font-size: 14px; line-height: 2; padding-left: 20px; margin: 0 0 20px;">
                <li>We'll contact you to confirm your appointment</li>
                <li>Bring your device to our location (or arrange remote)</li>
                <li>Fixed same day, flat $89 rate - no surprises</li>
              </ul>

              <p style="color: #888888; font-size: 14px; margin: 20px 0 0;">
                📍 Montreal, QC | 📧 help@noizy.ai
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding: 30px 40px; background: #0f0f1a; text-align: center; border-top: 1px solid #2a2a3e;">
              <p style="color: #00aaff; font-size: 18px; font-weight: 900; margin: 0;">
                GORUNFREE
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    text: `
NOIZYLAB Booking Confirmed!

${name ? `Hey ${name},` : 'Hey there,'} your repair booking is confirmed!

BOOKING DETAILS
===============
Booking Code: ${bookingCode}
Device: ${deviceType || 'Not specified'}
Price: $${price} (flat rate)
${preferredDate ? `Preferred Date: ${preferredDate}` : ''}
${issueDescription ? `Issue: ${issueDescription}` : ''}

WHAT'S NEXT?
- We'll contact you to confirm your appointment
- Bring your device to our location (or arrange remote)
- Fixed same day, flat $89 rate - no surprises

Location: Montreal, QC
Email: help@noizy.ai

---
NOIZYLAB - Fast. Fair. Fixed.
GORUNFREE
`
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// DATABASE HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Create user and send confirmation email
 * @param {D1Database} db - D1 database binding
 * @param {Object} options - User options
 * @returns {Promise<{success: boolean, user?: Object, error?: string}>}
 */
export async function createUserWithConfirmation(db, options) {
  const { email, name, source, metadata = {} } = options;

  try {
    // Check if user exists
    const existing = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();

    if (existing) {
      if (existing.email_verified) {
        return { success: false, error: 'Email already registered and verified' };
      }
      // User exists but not verified - create new confirmation token
      const token = generateToken();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      await db.prepare(`
        INSERT INTO email_confirmations (user_id, token, email, expires_at)
        VALUES (?, ?, ?, ?)
      `).bind(existing.id, token, email, expiresAt).run();

      return {
        success: true,
        user: existing,
        token,
        isResend: true
      };
    }

    // Create new user
    const result = await db.prepare(`
      INSERT INTO users (email, name, source, metadata)
      VALUES (?, ?, ?, ?)
    `).bind(email, name, source, JSON.stringify(metadata)).run();

    const userId = result.meta.last_row_id;

    // Create confirmation token
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    await db.prepare(`
      INSERT INTO email_confirmations (user_id, token, email, expires_at)
      VALUES (?, ?, ?, ?)
    `).bind(userId, token, email, expiresAt).run();

    const user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();

    return { success: true, user, token };
  } catch (error) {
    console.error('Create user error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Verify email confirmation token
 * @param {D1Database} db - D1 database binding
 * @param {string} token - Confirmation token
 * @returns {Promise<{success: boolean, user?: Object, error?: string}>}
 */
export async function verifyEmailToken(db, token) {
  try {
    // Find token
    const confirmation = await db.prepare(`
      SELECT * FROM email_confirmations
      WHERE token = ? AND confirmed_at IS NULL
    `).bind(token).first();

    if (!confirmation) {
      return { success: false, error: 'Invalid or expired token' };
    }

    // Check expiration
    if (new Date(confirmation.expires_at) < new Date()) {
      return { success: false, error: 'Token has expired' };
    }

    // Mark token as used
    await db.prepare(`
      UPDATE email_confirmations SET confirmed_at = datetime('now') WHERE id = ?
    `).bind(confirmation.id).run();

    // Mark user as verified
    await db.prepare(`
      UPDATE users SET email_verified = 1, updated_at = datetime('now') WHERE id = ?
    `).bind(confirmation.user_id).run();

    // Get user
    const user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(confirmation.user_id).first();

    return { success: true, user };
  } catch (error) {
    console.error('Verify token error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Log email sent
 */
export async function logEmail(db, options) {
  const { userId, email, emailType, subject, status = 'sent', metadata = {} } = options;

  try {
    await db.prepare(`
      INSERT INTO email_log (user_id, email, email_type, subject, status, metadata)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(userId, email, emailType, subject, status, JSON.stringify(metadata)).run();
  } catch (error) {
    console.error('Log email error:', error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// HIGH-LEVEL FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Complete signup flow: create user, generate token, send confirmation email
 */
export async function handleSignup(db, options) {
  const { email, name, source, baseUrl = 'https://noizy.ai' } = options;

  // Create user and get token
  const result = await createUserWithConfirmation(db, { email, name, source });

  if (!result.success) {
    return result;
  }

  // Generate confirmation URL
  const confirmUrl = `${baseUrl}/confirm?token=${result.token}`;

  // Generate email content
  const emailContent = emailConfirmationTemplate({
    name,
    confirmUrl,
    service: source,
    expiresIn: '24 hours'
  });

  // Send email
  const emailResult = await sendEmail({
    to: email,
    toName: name,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text
  });

  // Log the email
  await logEmail(db, {
    userId: result.user.id,
    email,
    emailType: 'confirmation',
    subject: emailContent.subject,
    status: emailResult.success ? 'sent' : 'failed'
  });

  return {
    success: true,
    message: result.isResend
      ? 'Confirmation email resent! Check your inbox.'
      : 'Check your email to confirm your address.',
    user: { id: result.user.id, email: result.user.email }
  };
}

/**
 * Complete email verification flow: verify token, send welcome email
 */
export async function handleEmailVerification(db, token, options = {}) {
  const { baseUrl = 'https://noizy.ai' } = options;

  const result = await verifyEmailToken(db, token);

  if (!result.success) {
    return result;
  }

  // Send welcome email
  const emailContent = welcomeEmailTemplate({
    name: result.user.name,
    service: result.user.source,
    dashboardUrl: `${baseUrl}/${result.user.source}`
  });

  const emailResult = await sendEmail({
    to: result.user.email,
    toName: result.user.name,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text
  });

  // Log the email
  await logEmail(db, {
    userId: result.user.id,
    email: result.user.email,
    emailType: 'welcome',
    subject: emailContent.subject,
    status: emailResult.success ? 'sent' : 'failed'
  });

  return {
    success: true,
    message: 'Email verified! Welcome to NOIZY.AI!',
    user: result.user,
    redirect: `${baseUrl}/${result.user.source}?welcome=true`
  };
}

// Export all functions
export default {
  generateToken,
  generateBookingCode,
  sendEmail,
  emailConfirmationTemplate,
  welcomeEmailTemplate,
  bookingConfirmationTemplate,
  createUserWithConfirmation,
  verifyEmailToken,
  logEmail,
  handleSignup,
  handleEmailVerification
};
