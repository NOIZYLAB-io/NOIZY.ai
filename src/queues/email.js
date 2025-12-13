/**
 * NOIZY.ai - Email Queue Handler
 */

export async function handleEmailQueue(batch, env, ctx) {
  for (const message of batch.messages) {
    try {
      await processEmail(message.body, env);
      message.ack();
    } catch (error) {
      console.error('Email queue error:', error);
      if (message.attempts < 3) {
        message.retry({ delaySeconds: Math.pow(2, message.attempts) * 60 });
      } else {
        message.ack(); // Give up after 3 attempts
      }
    }
  }
}

async function processEmail(data, env) {
  const { type, to, data: emailData } = data;

  // Get template based on type
  const template = getEmailTemplate(type, emailData);

  // Send via SendGrid
  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.SENDGRID_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: 'noreply@noizy.ai', name: 'NOIZY.ai' },
      subject: template.subject,
      content: [
        { type: 'text/plain', value: template.text },
        { type: 'text/html', value: template.html },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`SendGrid error: ${response.status}`);
  }

  // Log email
  const messageId = response.headers.get('X-Message-Id');
  await env.DB.prepare(`
    INSERT INTO email_logs (
      id, to_email, from_email, from_name, subject, body_html, body_text,
      status, provider, provider_message_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'sent', 'sendgrid', ?)
  `).bind(
    crypto.randomUUID(),
    to,
    'noreply@noizy.ai',
    'NOIZY.ai',
    template.subject,
    template.html,
    template.text,
    messageId
  ).run();
}

function getEmailTemplate(type, data) {
  const templates = {
    verification: {
      subject: 'Verify your NOIZY.ai account',
      text: `Welcome to NOIZY.ai! Please verify your email by clicking this link: ${data.verifyUrl || `https://noizy.ai/verify?token=${data.token}`}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #6366f1;">Welcome to NOIZY.ai!</h1>
          <p>Hi${data.firstName ? ` ${data.firstName}` : ''},</p>
          <p>Thanks for signing up. Please verify your email address by clicking the button below:</p>
          <a href="https://noizy.ai/verify?token=${data.token}"
             style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            Verify Email
          </a>
          <p>This link expires in 24 hours.</p>
          <p>Best,<br>The NOIZY.ai Team</p>
        </div>
      `,
    },
    password_reset: {
      subject: 'Reset your NOIZY.ai password',
      text: `Reset your password: https://noizy.ai/reset-password?token=${data.token}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #6366f1;">Reset Your Password</h1>
          <p>Hi${data.firstName ? ` ${data.firstName}` : ''},</p>
          <p>We received a request to reset your password. Click the button below:</p>
          <a href="https://noizy.ai/reset-password?token=${data.token}"
             style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            Reset Password
          </a>
          <p>This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>
        </div>
      `,
    },
    invitation: {
      subject: `You're invited to join ${data.organizationName} on NOIZY.ai`,
      text: `${data.inviterName} invited you to join ${data.organizationName}. Accept here: https://noizy.ai/invite?token=${data.token}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #6366f1;">You're Invited!</h1>
          <p><strong>${data.inviterName}</strong> has invited you to join <strong>${data.organizationName}</strong> on NOIZY.ai as a ${data.role}.</p>
          <a href="https://noizy.ai/invite?token=${data.token}"
             style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            Accept Invitation
          </a>
          <p>This invitation expires in 7 days.</p>
        </div>
      `,
    },
    booking_confirmation: {
      subject: `Booking Confirmed: ${data.bookingType}`,
      text: `Your booking for ${data.bookingType} on ${data.startTime} has been confirmed.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #6366f1;">Booking Confirmed!</h1>
          <p>Hi ${data.guestName},</p>
          <p>Your booking has been confirmed:</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>${data.bookingType}</strong></p>
            <p>Date: ${new Date(data.startTime).toLocaleDateString()}</p>
            <p>Time: ${new Date(data.startTime).toLocaleTimeString()}</p>
          </div>
          <p>We look forward to speaking with you!</p>
        </div>
      `,
    },
    booking_cancelled: {
      subject: 'Booking Cancelled',
      text: `Your booking on ${data.startTime} has been cancelled.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #ef4444;">Booking Cancelled</h1>
          <p>Hi ${data.guestName},</p>
          <p>Unfortunately, your booking for ${new Date(data.startTime).toLocaleDateString()} has been cancelled.</p>
          <p>If you'd like to reschedule, please book a new time.</p>
        </div>
      `,
    },
    payment_failed: {
      subject: 'Payment Failed - Action Required',
      text: `Your payment for invoice ${data.invoiceNumber} failed. Please update your payment method.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #ef4444;">Payment Failed</h1>
          <p>We couldn't process your payment for invoice #${data.invoiceNumber} (${data.currency.toUpperCase()} ${data.amount}).</p>
          <p>Please update your payment method to continue your subscription:</p>
          <a href="https://noizy.ai/settings/billing"
             style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            Update Payment
          </a>
        </div>
      `,
    },
    notification: {
      subject: data.title || 'Notification from NOIZY.ai',
      text: data.body,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #6366f1;">${data.title}</h1>
          <p>${data.body}</p>
          ${data.actionUrl ? `<a href="${data.actionUrl}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">View Details</a>` : ''}
        </div>
      `,
    },
    test: {
      subject: 'Test Email from NOIZY.ai',
      text: 'This is a test email from NOIZY.ai. If you received this, email is working correctly!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #6366f1;">Test Email</h1>
          <p>This is a test email from NOIZY.ai.</p>
          <p>If you received this, email is working correctly!</p>
        </div>
      `,
    },
  };

  return templates[type] || templates.notification;
}
