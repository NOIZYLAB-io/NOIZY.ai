/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   EMAIL TEMPLATES — NOIZY.AI Email Templates
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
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
    subject: "Repair Update: Diagnosis Complete - NOIZYLAB",
    body: `Hey {{name}}!

We've diagnosed your {{device_type}} and have good news - we can fix it!

DIAGNOSIS:
{{diagnosis}}

NEXT STEPS:
We'll start the repair now. Estimated completion: {{estimated_date}}

Questions? Just reply to this email.

- Rob @ NOIZYLAB`
  },

  repair_in_progress: {
    subject: "Your repair is underway! - NOIZYLAB",
    body: `Hey {{name}}!

Just wanted to let you know we're actively working on your {{device_type}}.

STATUS: In Progress
REPAIR ID: {{repair_id}}

We'll update you when it's done (usually within 24-48 hours).

Track your repair: https://noizylab.ca/status?id={{repair_id}}

- Rob @ NOIZYLAB`
  },

  repair_waiting_parts: {
    subject: "Repair Update: Waiting for Parts - NOIZYLAB",
    body: `Hey {{name}}!

Your repair needs a replacement part. Here's the situation:

PART NEEDED: {{part_name}}
EXPECTED ARRIVAL: {{arrival_date}}

We'll resume work as soon as the part arrives.

REPAIR ID: {{repair_id}}
Track status: https://noizylab.ca/status?id={{repair_id}}

- Rob @ NOIZYLAB`
  },

  repair_delivered: {
    subject: "Device Delivered! Thanks for choosing NOIZYLAB",
    body: `Your device has been delivered!

REPAIR ID: {{repair_id}}
DEVICE: {{device_type}}

FEEDBACK:
We'd love to hear how we did. Just reply to this email!

Need help in the future? We're always here.

- Rob @ NOIZYLAB
https://noizylab.ca`
  },

  payment_received: {
    subject: "Payment Received - NOIZYLAB",
    body: `Thanks for your payment!

AMOUNT: ${{amount}} CAD
REPAIR ID: {{repair_id}}

We're on it! You'll receive updates as we work on your device.

Track your repair: https://noizylab.ca/status?id={{repair_id}}

- Rob @ NOIZYLAB`
  },

  welcome: {
    subject: "Welcome to NOIZYLAB!",
    body: `Hey {{name}}!

Thanks for choosing NOIZYLAB for your repair.

HERE'S WHAT WE'RE ABOUT:
- $89 flat rate (no surprises)
- Fast turnaround (usually same week)
- Ottawa local service
- 40+ years tech experience

YOUR REPAIR: {{repair_id}}
Track it: https://noizylab.ca/status?id={{repair_id}}

Questions? Just reply to this email.

Let's get your device fixed!

- Rob @ NOIZYLAB`
  }
};

// Helper to render template with variables
export function renderTemplate(templateName, variables = {}) {
  const template = EMAIL_TEMPLATES[templateName];
  if (!template) return null;

  let subject = template.subject;
  let body = template.body;

  // Replace variables
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`{{${key}}}`, 'g');
    subject = subject.replace(regex, value);
    body = body.replace(regex, value);
  }

  return { subject, body };
}

// Get template names
export function getTemplateNames() {
  return Object.keys(EMAIL_TEMPLATES);
}

// Check if template exists
export function templateExists(name) {
  return EMAIL_TEMPLATES.hasOwnProperty(name);
}
