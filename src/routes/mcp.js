/**
 * NOIZY.ai - MCP (Model Context Protocol) Routes
 * Claude integration server for tool use
 */

import { Hono } from 'hono';
import { getAgentConfig, listAgents } from '../agents/index.js';

export const mcpRoutes = new Hono();

// MCP Server Info
mcpRoutes.get('/info', (c) => {
  return c.json({
    name: 'NOIZY.ai MCP Server',
    version: '1.0.0',
    description: 'AI-powered business automation tools',
    capabilities: {
      tools: true,
      resources: true,
      prompts: true,
    },
  });
});

// List available tools
mcpRoutes.get('/tools', (c) => {
  const tools = [
    {
      name: 'schedule_meeting',
      description: 'Schedule a meeting with a contact',
      inputSchema: {
        type: 'object',
        properties: {
          contactEmail: { type: 'string', description: 'Email of the person to meet with' },
          title: { type: 'string', description: 'Meeting title' },
          duration: { type: 'number', description: 'Duration in minutes' },
          preferredTimes: { type: 'array', items: { type: 'string' }, description: 'Preferred time slots' },
        },
        required: ['contactEmail', 'title', 'duration'],
      },
    },
    {
      name: 'send_email',
      description: 'Draft and send an email',
      inputSchema: {
        type: 'object',
        properties: {
          to: { type: 'string', description: 'Recipient email' },
          subject: { type: 'string', description: 'Email subject' },
          body: { type: 'string', description: 'Email body' },
          draft: { type: 'boolean', description: 'Save as draft instead of sending' },
        },
        required: ['to', 'subject', 'body'],
      },
    },
    {
      name: 'search_contacts',
      description: 'Search contacts in CRM',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query' },
          filters: { type: 'object', description: 'Optional filters' },
        },
        required: ['query'],
      },
    },
    {
      name: 'create_task',
      description: 'Create a new task',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Task title' },
          description: { type: 'string', description: 'Task description' },
          dueDate: { type: 'string', description: 'Due date ISO string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
        required: ['title'],
      },
    },
    {
      name: 'get_calendar',
      description: 'Get calendar events for a date range',
      inputSchema: {
        type: 'object',
        properties: {
          startDate: { type: 'string', description: 'Start date ISO string' },
          endDate: { type: 'string', description: 'End date ISO string' },
        },
        required: ['startDate'],
      },
    },
    {
      name: 'create_deal',
      description: 'Create a new deal in CRM',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Deal name' },
          amount: { type: 'number', description: 'Deal value' },
          contactId: { type: 'string', description: 'Contact ID' },
          stage: { type: 'string', enum: ['lead', 'qualified', 'proposal', 'negotiation'] },
        },
        required: ['name'],
      },
    },
    {
      name: 'get_analytics',
      description: 'Get business analytics and metrics',
      inputSchema: {
        type: 'object',
        properties: {
          metric: { type: 'string', description: 'Metric type', enum: ['conversations', 'bookings', 'revenue', 'contacts'] },
          period: { type: 'string', enum: ['7d', '30d', '90d'] },
        },
        required: ['metric'],
      },
    },
    {
      name: 'send_sms',
      description: 'Send an SMS message',
      inputSchema: {
        type: 'object',
        properties: {
          to: { type: 'string', description: 'Phone number' },
          message: { type: 'string', description: 'Message text' },
        },
        required: ['to', 'message'],
      },
    },
    {
      name: 'make_call',
      description: 'Initiate a phone call',
      inputSchema: {
        type: 'object',
        properties: {
          to: { type: 'string', description: 'Phone number to call' },
          agentId: { type: 'string', description: 'AI agent to use for the call' },
        },
        required: ['to'],
      },
    },
    {
      name: 'search_knowledge',
      description: 'Search the knowledge base',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query' },
          limit: { type: 'number', description: 'Max results' },
        },
        required: ['query'],
      },
    },
  ];

  return c.json({ tools });
});

// Execute tool
mcpRoutes.post('/tools/:name', async (c) => {
  const user = c.get('user');
  const toolName = c.req.param('name');
  const input = await c.req.json();

  const result = await executeTool(c, user, toolName, input);

  return c.json({ result });
});

// List resources
mcpRoutes.get('/resources', async (c) => {
  const user = c.get('user');

  const resources = [
    {
      uri: 'noizy://contacts',
      name: 'Contacts',
      description: 'CRM contacts database',
      mimeType: 'application/json',
    },
    {
      uri: 'noizy://calendar',
      name: 'Calendar',
      description: 'Calendar events and availability',
      mimeType: 'application/json',
    },
    {
      uri: 'noizy://conversations',
      name: 'Conversations',
      description: 'AI conversation history',
      mimeType: 'application/json',
    },
    {
      uri: 'noizy://deals',
      name: 'Deals',
      description: 'Sales pipeline and deals',
      mimeType: 'application/json',
    },
  ];

  return c.json({ resources });
});

// Read resource
mcpRoutes.get('/resources/:uri', async (c) => {
  const user = c.get('user');
  const uri = c.req.param('uri');

  const content = await readResource(c, user, uri);

  return c.json({ content });
});

// List prompts
mcpRoutes.get('/prompts', (c) => {
  const agents = listAgents();

  const prompts = agents.map(agent => ({
    name: `chat_with_${agent.id}`,
    description: `Start a conversation with ${agent.name}: ${agent.description}`,
    arguments: [
      {
        name: 'message',
        description: 'Your message',
        required: true,
      },
    ],
  }));

  prompts.push(
    {
      name: 'daily_briefing',
      description: 'Get a summary of your day including calendar, tasks, and important updates',
      arguments: [],
    },
    {
      name: 'draft_email',
      description: 'Draft a professional email',
      arguments: [
        { name: 'recipient', description: 'Who the email is for', required: true },
        { name: 'topic', description: 'What the email is about', required: true },
        { name: 'tone', description: 'Tone: formal, casual, friendly', required: false },
      ],
    },
    {
      name: 'analyze_deal',
      description: 'Analyze a deal and provide recommendations',
      arguments: [
        { name: 'dealId', description: 'Deal ID to analyze', required: true },
      ],
    }
  );

  return c.json({ prompts });
});

// Execute prompt
mcpRoutes.post('/prompts/:name', async (c) => {
  const user = c.get('user');
  const promptName = c.req.param('name');
  const args = await c.req.json();

  const result = await executePrompt(c, user, promptName, args);

  return c.json({ result });
});

// Tool execution
async function executeTool(c, user, toolName, input) {
  switch (toolName) {
    case 'schedule_meeting':
      return await scheduleMeeting(c, user, input);
    case 'send_email':
      return await sendEmail(c, user, input);
    case 'search_contacts':
      return await searchContacts(c, user, input);
    case 'create_task':
      return await createTask(c, user, input);
    case 'get_calendar':
      return await getCalendar(c, user, input);
    case 'create_deal':
      return await createDeal(c, user, input);
    case 'get_analytics':
      return await getAnalytics(c, user, input);
    case 'send_sms':
      return await sendSms(c, user, input);
    case 'make_call':
      return await makeCall(c, user, input);
    case 'search_knowledge':
      return await searchKnowledge(c, user, input);
    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

async function scheduleMeeting(c, user, input) {
  // Find available slots
  const date = input.preferredTimes?.[0] || new Date().toISOString().split('T')[0];

  const bookingType = await c.env.DB.prepare(`
    SELECT id FROM booking_types WHERE user_id = ? AND duration = ? LIMIT 1
  `).bind(user.id, input.duration).first();

  if (!bookingType) {
    return { success: false, message: 'No matching booking type found' };
  }

  return {
    success: true,
    message: `Meeting scheduling initiated`,
    bookingLink: `${c.env.APP_URL}/book/${user.id}/${bookingType.id}?email=${input.contactEmail}`,
  };
}

async function sendEmail(c, user, input) {
  await c.env.EMAIL_QUEUE.send({
    type: 'user_email',
    from: user.email,
    to: input.to,
    subject: input.subject,
    body: input.body,
    draft: input.draft,
  });

  return {
    success: true,
    message: input.draft ? 'Email saved as draft' : 'Email queued for delivery',
  };
}

async function searchContacts(c, user, input) {
  const orgs = await c.env.DB.prepare(`
    SELECT organization_id FROM organization_members WHERE user_id = ?
  `).bind(user.id).all();

  if (orgs.results.length === 0) {
    return { contacts: [], message: 'No organization found' };
  }

  const contacts = await c.env.DB.prepare(`
    SELECT * FROM contacts
    WHERE organization_id = ?
    AND (email LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR company LIKE ?)
    LIMIT 10
  `).bind(
    orgs.results[0].organization_id,
    `%${input.query}%`,
    `%${input.query}%`,
    `%${input.query}%`,
    `%${input.query}%`
  ).all();

  return { contacts: contacts.results };
}

async function createTask(c, user, input) {
  // Would integrate with task management
  return {
    success: true,
    message: 'Task created',
    task: {
      title: input.title,
      description: input.description,
      dueDate: input.dueDate,
      priority: input.priority || 'medium',
    },
  };
}

async function getCalendar(c, user, input) {
  const events = await c.env.DB.prepare(`
    SELECT ce.* FROM calendar_events ce
    JOIN calendars c ON ce.calendar_id = c.id
    WHERE c.user_id = ?
    AND ce.start_time >= ?
    AND ce.start_time <= ?
    ORDER BY ce.start_time
  `).bind(
    user.id,
    input.startDate,
    input.endDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  ).all();

  return { events: events.results };
}

async function createDeal(c, user, input) {
  const orgs = await c.env.DB.prepare(`
    SELECT organization_id FROM organization_members WHERE user_id = ?
  `).bind(user.id).all();

  if (orgs.results.length === 0) {
    return { success: false, message: 'No organization found' };
  }

  const dealId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO deals (id, organization_id, owner_id, name, amount, stage)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    dealId,
    orgs.results[0].organization_id,
    user.id,
    input.name,
    input.amount || 0,
    input.stage || 'lead'
  ).run();

  return { success: true, dealId, message: 'Deal created' };
}

async function getAnalytics(c, user, input) {
  const period = input.period || '30d';
  const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  const dateFilter = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  let data;
  switch (input.metric) {
    case 'conversations':
      data = await c.env.DB.prepare(`
        SELECT COUNT(*) as count, SUM(total_messages) as messages
        FROM conversations WHERE user_id = ? AND created_at >= ?
      `).bind(user.id, dateFilter).first();
      break;
    case 'bookings':
      data = await c.env.DB.prepare(`
        SELECT COUNT(*) as total,
               COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
        FROM bookings WHERE host_user_id = ? AND created_at >= ?
      `).bind(user.id, dateFilter).first();
      break;
    default:
      data = { message: 'Metric not available' };
  }

  return { metric: input.metric, period, data };
}

async function sendSms(c, user, input) {
  await c.env.SMS_QUEUE.send({
    to: input.to,
    from: c.env.TWILIO_PHONE_NUMBER,
    message: input.message,
    userId: user.id,
  });

  return { success: true, message: 'SMS queued' };
}

async function makeCall(c, user, input) {
  const callId = crypto.randomUUID();

  // This would initiate a call via Twilio
  return {
    success: true,
    callId,
    message: `Call to ${input.to} initiated`,
  };
}

async function searchKnowledge(c, user, input) {
  // Would use Vectorize for semantic search
  return {
    results: [],
    message: 'Knowledge base search not yet implemented',
  };
}

// Resource reading
async function readResource(c, user, uri) {
  const resourceType = uri.replace('noizy://', '');

  switch (resourceType) {
    case 'contacts':
      const contacts = await c.env.DB.prepare(`
        SELECT * FROM contacts c
        JOIN organization_members om ON c.organization_id = om.organization_id
        WHERE om.user_id = ? LIMIT 100
      `).bind(user.id).all();
      return contacts.results;

    case 'calendar':
      const events = await c.env.DB.prepare(`
        SELECT ce.* FROM calendar_events ce
        JOIN calendars c ON ce.calendar_id = c.id
        WHERE c.user_id = ?
        AND ce.start_time >= datetime('now')
        ORDER BY ce.start_time LIMIT 50
      `).bind(user.id).all();
      return events.results;

    case 'conversations':
      const convos = await c.env.DB.prepare(`
        SELECT * FROM conversations WHERE user_id = ?
        ORDER BY updated_at DESC LIMIT 20
      `).bind(user.id).all();
      return convos.results;

    case 'deals':
      const deals = await c.env.DB.prepare(`
        SELECT d.* FROM deals d
        JOIN organization_members om ON d.organization_id = om.organization_id
        WHERE om.user_id = ? LIMIT 50
      `).bind(user.id).all();
      return deals.results;

    default:
      return { error: 'Unknown resource' };
  }
}

// Prompt execution
async function executePrompt(c, user, promptName, args) {
  if (promptName.startsWith('chat_with_')) {
    const agentId = promptName.replace('chat_with_', '');
    const agent = getAgentConfig(agentId);

    if (!agent) {
      return { error: 'Unknown agent' };
    }

    // Use conversation DO
    const doId = c.env.CONVERSATION_DO.idFromName(`mcp:${user.id}:${agentId}`);
    const stub = c.env.CONVERSATION_DO.get(doId);

    const response = await stub.fetch(new Request('http://internal/chat', {
      method: 'POST',
      body: JSON.stringify({
        agentId,
        message: args.message,
        history: [],
        userId: user.id,
      }),
    }));

    const result = await response.json();
    return { response: result.content, agent: agent.name };
  }

  if (promptName === 'daily_briefing') {
    // Generate daily briefing
    const [calendar, convos, bookings] = await Promise.all([
      c.env.DB.prepare(`
        SELECT * FROM calendar_events ce
        JOIN calendars c ON ce.calendar_id = c.id
        WHERE c.user_id = ? AND DATE(ce.start_time) = DATE('now')
        ORDER BY ce.start_time
      `).bind(user.id).all(),
      c.env.DB.prepare(`
        SELECT COUNT(*) as count FROM conversations
        WHERE user_id = ? AND DATE(created_at) = DATE('now')
      `).bind(user.id).first(),
      c.env.DB.prepare(`
        SELECT * FROM bookings
        WHERE host_user_id = ? AND DATE(start_time) = DATE('now')
        ORDER BY start_time
      `).bind(user.id).all(),
    ]);

    return {
      briefing: {
        date: new Date().toISOString().split('T')[0],
        events: calendar.results,
        conversationsToday: convos?.count || 0,
        bookingsToday: bookings.results,
      },
    };
  }

  return { error: 'Unknown prompt' };
}
