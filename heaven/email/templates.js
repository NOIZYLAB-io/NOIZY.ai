/**
 * NOIZY.AI Email Templates
 * Pre-defined email templates for automated responses
 */

export const EMAIL_TEMPLATES = {
  repair_received: {
    subject: "We got your repair request! - NOIZYLAB",
    body: `Hey there!

We received your repair request and we're on it.

What happens next:
1. We'll review your issue within 24 hours
2. You'll get a quote (usually $89 flat rate)
3. We'll schedule a time that works for you

Got questions? Just reply to this email.

- The NOIZYLAB Team
Ottawa's $89 CPU Repair Shop`
  },

  booking_received: {
    subject: "Booking request received - NOIZYLAB",
    body: `Thanks for reaching out!

We got your booking request and will confirm your appointment within 24 hours.

- The NOIZYLAB Team`
  },

  info_response: {
    subject: "Thanks for contacting NOIZYLAB",
    body: `Hey!

Thanks for reaching out to NOIZYLAB.

WHAT WE DO:
- $89 flat-rate CPU repairs
- Fast turnaround (usually same week)
- Ottawa area service

BOOK A REPAIR:
Visit: https://noizylab.ca/book

Or just reply to this email with your issue!

- Rob @ NOIZYLAB`
  },

  repair_complete: {
    subject: "Your repair is DONE! - NOIZYLAB",
    body: `Great news - your repair is complete!

PICKUP/DELIVERY:
We'll reach out to arrange return of your device.

HOW'D WE DO?
Reply to this email and let us know!

Thanks for choosing NOIZYLAB.

- Rob`
  },

  repair_diagnosed: {
    subject: "Diagnosis complete - NOIZYLAB",
    body: `Hey {{name}},

We've diagnosed your device and here's what we found:

Your repair ID: {{repair_id}}

We're ready to proceed with the fix. The $89 flat rate covers everything.

Questions? Just reply.

- Rob @ NOIZYLAB`
  },

  repair_in_progress: {
    subject: "Working on your repair - NOIZYLAB",
    body: `Hey {{name}},

Just a quick update - we're actively working on your repair ({{repair_id}}).

Should have it done soon!

- Rob @ NOIZYLAB`
  },

  repair_waiting_parts: {
    subject: "Waiting for parts - NOIZYLAB",
    body: `Hey {{name}},

Quick update on your repair ({{repair_id}}):

We need to order a part for your device. This usually adds 2-3 business days. No extra charge - still $89.

We'll let you know the moment it arrives.

- Rob @ NOIZYLAB`
  },

  repair_delivered: {
    subject: "Your device is ready! - NOIZYLAB",
    body: `Hey {{name}},

Great news - your device ({{repair_id}}) is all fixed up and ready!

We'll be in touch about pickup/delivery.

Thanks for choosing NOIZYLAB!

- Rob`
  },

  welcome_guild: {
    subject: "Welcome to NOIZYVOX! - Your Voice, Your Rules",
    body: `Welcome to the Guild!

You're now part of NOIZYVOX - the world's first artist-owned voice AI guild.

HERE'S THE DEAL:
- 75% goes to YOU
- 25% covers platform costs
- You can opt out anytime
- Your voice, your rules

NEXT STEPS:
1. We'll send you our voice capture kit
2. You record in your own space
3. We handle the tech
4. You get paid

Questions? Just reply.

GORUNFREE,
The NOIZYVOX Team`
  }
};

/**
 * Initialize email templates in KV storage
 */
export async function initializeTemplates(env) {
  for (const [name, template] of Object.entries(EMAIL_TEMPLATES)) {
    await env.KV_CONFIG.put(`email_template_${name}`, JSON.stringify(template));
  }
  return { success: true, count: Object.keys(EMAIL_TEMPLATES).length };
}

/**
 * Get a template with variable replacement
 */
export function renderTemplate(template, variables = {}) {
  let { subject, body } = template;

  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`{{${key}}}`, 'g');
    subject = subject.replace(regex, value);
    body = body.replace(regex, value);
  }

  return { subject, body };
}
