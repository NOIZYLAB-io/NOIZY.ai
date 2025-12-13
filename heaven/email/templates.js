/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 * NOIZY.AI EMAIL TEMPLATES
 *
 * All email templates for the NOIZY.AI platform.
 * Templates support {{variable}} placeholders.
 *
 * GORUNFREE - Rob Plowman + Claude - December 2025
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const EMAIL_TEMPLATES = {

  // ═══════════════════════════════════════════════════════════════════════════════════════════════
  // REPAIR TEMPLATES
  // ═══════════════════════════════════════════════════════════════════════════════════════════════

  repair_received: {
    subject: "We got your repair request! - NOIZYLAB",
    body: `Hey there!

We received your repair request and we're on it.

Your Repair ID: {{repair_id}}
Track your repair: https://lab.noizy.ai/status?id={{repair_id}}

WHAT HAPPENS NEXT:
━━━━━━━━━━━━━━━━━━
1. We'll review your issue within 24 hours
2. You'll get a quote (usually $89 flat rate)
3. We'll schedule a time that works for you

GOT QUESTIONS?
Just reply to this email - goes straight to Rob.

- The NOIZYLAB Team
Ottawa's $89 CPU Repair Shop
https://lab.noizy.ai`,
    replyTo: 'help@noizylab.ca'
  },

  repair_diagnosed: {
    subject: "Your repair diagnosis is ready - NOIZYLAB",
    body: `Hey {{customer_name}}!

Good news - we've diagnosed your {{device_type}}.

DIAGNOSIS:
━━━━━━━━━━━━━━━━━━
{{diagnosis}}

REPAIR COST: ${{price}}
ESTIMATED TIME: {{timeline}}

Ready to proceed? Just reply "GO" to this email.

Questions? Just reply - we're here to help.

- Rob @ NOIZYLAB
Track your repair: https://lab.noizy.ai/status?id={{repair_id}}`,
    replyTo: 'help@noizylab.ca'
  },

  repair_in_progress: {
    subject: "Repair started! - NOIZYLAB",
    body: `Hey {{customer_name}}!

Just letting you know - we've started working on your {{device_type}}.

CURRENT STATUS: In Progress
REPAIR ID: {{repair_id}}

We'll update you as soon as it's done.

Track anytime: https://lab.noizy.ai/status?id={{repair_id}}

- Rob @ NOIZYLAB`,
    replyTo: 'help@noizylab.ca'
  },

  repair_complete: {
    subject: "Your repair is DONE! - NOIZYLAB",
    body: `Great news, {{customer_name}} - your {{device_type}} is fixed!

PICKUP/DELIVERY:
━━━━━━━━━━━━━━━━━━
{{pickup_instructions}}

WHAT WE DID:
{{repair_summary}}

TOTAL: ${{price}} {{payment_status}}

HOW'D WE DO?
Reply to this email and let us know! Reviews help other folks find us.

Thanks for choosing NOIZYLAB.

- Rob
Ottawa's $89 CPU Repair Shop`,
    replyTo: 'help@noizylab.ca'
  },

  repair_delayed: {
    subject: "Update on your repair - NOIZYLAB",
    body: `Hey {{customer_name}},

Quick update on your {{device_type}} repair.

STATUS UPDATE:
━━━━━━━━━━━━━━━━━━
{{delay_reason}}

NEW TIMELINE: {{new_timeline}}

Sorry for the delay. We want to do this right.

Questions? Just reply.

- Rob @ NOIZYLAB
Track: https://lab.noizy.ai/status?id={{repair_id}}`,
    replyTo: 'help@noizylab.ca'
  },

  // ═══════════════════════════════════════════════════════════════════════════════════════════════
  // BOOKING TEMPLATES
  // ═══════════════════════════════════════════════════════════════════════════════════════════════

  booking_received: {
    subject: "Booking request received - NOIZYLAB",
    body: `Thanks for reaching out!

We got your booking request and will confirm your appointment within 24 hours.

NEXT STEPS:
━━━━━━━━━━━━━━━━━━
1. We'll check our schedule
2. You'll get a confirmation with exact time
3. Bring your device and we'll take care of the rest

Need something sooner? Call us: (613) 555-1234

- The NOIZYLAB Team
https://lab.noizy.ai`,
    replyTo: 'book@noizylab.ca'
  },

  booking_confirmed: {
    subject: "Appointment Confirmed - NOIZYLAB",
    body: `You're all set, {{customer_name}}!

YOUR APPOINTMENT:
━━━━━━━━━━━━━━━━━━
Date: {{appointment_date}}
Time: {{appointment_time}}
Location: {{location}}

WHAT TO BRING:
- Your device
- Power cable (if laptop)
- Any login passwords we might need

See you soon!

- Rob @ NOIZYLAB

Need to reschedule? Just reply to this email.`,
    replyTo: 'book@noizylab.ca'
  },

  booking_reminder: {
    subject: "Reminder: Your repair appointment tomorrow - NOIZYLAB",
    body: `Hey {{customer_name}}!

Just a friendly reminder about your appointment tomorrow.

YOUR APPOINTMENT:
━━━━━━━━━━━━━━━━━━
Date: {{appointment_date}}
Time: {{appointment_time}}
Location: {{location}}

Don't forget to bring your device and power cable!

See you soon.

- Rob @ NOIZYLAB`,
    replyTo: 'book@noizylab.ca'
  },

  // ═══════════════════════════════════════════════════════════════════════════════════════════════
  // INFO & GENERAL TEMPLATES
  // ═══════════════════════════════════════════════════════════════════════════════════════════════

  info_response: {
    subject: "Thanks for contacting NOIZYLAB",
    body: `Hey!

Thanks for reaching out to NOIZYLAB.

WHAT WE DO:
━━━━━━━━━━━━━━━━━━
- $89 flat-rate CPU repairs
- Fast turnaround (usually same week)
- Mac & PC service
- Ottawa area coverage

COMMON REPAIRS:
- Won't turn on / boot issues
- Slow performance
- Blue screen / crashes
- Virus/malware removal
- Data recovery
- Hardware upgrades

BOOK A REPAIR:
Visit: https://lab.noizy.ai/book

Or just reply to this email with your issue!

- Rob @ NOIZYLAB
40+ years tech experience`,
    replyTo: 'help@noizylab.ca'
  },

  quote_request: {
    subject: "Your repair quote - NOIZYLAB",
    body: `Hey {{customer_name}}!

Thanks for requesting a quote. Here's what we found:

DEVICE: {{device_type}}
ISSUE: {{issue_summary}}

QUOTE:
━━━━━━━━━━━━━━━━━━
Repair Cost: ${{price}}
Timeline: {{timeline}}

WHAT'S INCLUDED:
- Diagnosis
- All labor
- 30-day warranty on repair

Ready to proceed? Just reply "Yes" or book online:
https://lab.noizy.ai/book

- Rob @ NOIZYLAB`,
    replyTo: 'help@noizylab.ca'
  },

  // ═══════════════════════════════════════════════════════════════════════════════════════════════
  // NEWSLETTER TEMPLATES
  // ═══════════════════════════════════════════════════════════════════════════════════════════════

  newsletter_welcome: {
    subject: "Welcome to NOIZYLAB updates!",
    body: `Hey there!

You're now subscribed to NOIZYLAB updates.

WHAT YOU'LL GET:
━━━━━━━━━━━━━━━━━━
- Tech tips & tricks
- Maintenance reminders
- Special offers (rare, we promise)

That's it. No spam. Ever.

Unsubscribe anytime by emailing: unsubscribe@noizylab.ca

- The NOIZYLAB Team`,
    replyTo: 'newsletter@noizylab.ca'
  },

  unsubscribe_confirm: {
    subject: "You've been unsubscribed - NOIZYLAB",
    body: `Done!

You've been unsubscribed from NOIZYLAB updates.

Sorry to see you go. If this was a mistake, just email us at newsletter@noizylab.ca.

Take care!

- The NOIZYLAB Team`,
    replyTo: 'help@noizylab.ca'
  },

  // ═══════════════════════════════════════════════════════════════════════════════════════════════
  // PAYMENT TEMPLATES
  // ═══════════════════════════════════════════════════════════════════════════════════════════════

  payment_received: {
    subject: "Payment received - NOIZYLAB",
    body: `Thanks, {{customer_name}}!

We got your payment of ${{amount}}.

RECEIPT:
━━━━━━━━━━━━━━━━━━
Repair ID: {{repair_id}}
Amount: ${{amount}}
Date: {{date}}
Payment Method: {{payment_method}}

Your repair is now in the queue.

Track progress: https://lab.noizy.ai/status?id={{repair_id}}

- NOIZYLAB`,
    replyTo: 'help@noizylab.ca'
  },

  payment_reminder: {
    subject: "Payment reminder - NOIZYLAB",
    body: `Hey {{customer_name}},

Just a friendly reminder that payment is due for your repair.

REPAIR: {{repair_id}}
DEVICE: {{device_type}}
AMOUNT DUE: ${{amount}}

Pay online: {{payment_link}}

Questions? Just reply.

- Rob @ NOIZYLAB`,
    replyTo: 'help@noizylab.ca'
  },

  // ═══════════════════════════════════════════════════════════════════════════════════════════════
  // FOLLOW-UP TEMPLATES
  // ═══════════════════════════════════════════════════════════════════════════════════════════════

  followup_satisfaction: {
    subject: "How's your computer doing? - NOIZYLAB",
    body: `Hey {{customer_name}}!

It's been a week since we fixed your {{device_type}}. How's it doing?

Quick questions:
1. Is everything working well?
2. Any issues we should know about?
3. Would you recommend us to a friend?

Just reply with any feedback - good or bad. We read everything.

Thanks again for trusting NOIZYLAB!

- Rob
P.S. If you're happy, a Google review would mean the world: {{review_link}}`,
    replyTo: 'help@noizylab.ca'
  },

  followup_warranty_expiring: {
    subject: "Your repair warranty expires soon - NOIZYLAB",
    body: `Hey {{customer_name}},

Quick heads up - the 30-day warranty on your {{device_type}} repair expires on {{expiry_date}}.

If you're experiencing any issues, let us know ASAP and we'll make it right.

Everything good? Great! No action needed.

- Rob @ NOIZYLAB`,
    replyTo: 'help@noizylab.ca'
  }
};

/**
 * Get a template by name
 * @param {string} templateName - Name of the template
 * @returns {Object|null} Template object or null if not found
 */
export function getTemplate(templateName) {
  return EMAIL_TEMPLATES[templateName] || null;
}

/**
 * Get all template names
 * @returns {string[]} Array of template names
 */
export function getTemplateNames() {
  return Object.keys(EMAIL_TEMPLATES);
}

/**
 * Render a template with variables
 * @param {string} templateName - Name of the template
 * @param {Object} variables - Variables to replace in template
 * @returns {Object|null} Rendered template with subject and body
 */
export function renderTemplate(templateName, variables = {}) {
  const template = getTemplate(templateName);
  if (!template) return null;

  let body = template.body;
  let subject = template.subject;

  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`{{${key}}}`, 'g');
    body = body.replace(regex, value || '');
    subject = subject.replace(regex, value || '');
  }

  return {
    subject,
    body,
    replyTo: template.replyTo
  };
}

/**
 * Validate that all required variables are present for a template
 * @param {string} templateName - Name of the template
 * @param {Object} variables - Variables to check
 * @returns {Object} { valid: boolean, missing: string[] }
 */
export function validateTemplateVariables(templateName, variables = {}) {
  const template = getTemplate(templateName);
  if (!template) return { valid: false, missing: ['template_not_found'] };

  const content = template.subject + ' ' + template.body;
  const matches = content.match(/{{(\w+)}}/g) || [];
  const requiredVars = [...new Set(matches.map(m => m.replace(/[{}]/g, '')))];

  const missing = requiredVars.filter(v => !variables.hasOwnProperty(v) || variables[v] === undefined);

  return {
    valid: missing.length === 0,
    missing
  };
}

export default EMAIL_TEMPLATES;
