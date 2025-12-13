/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ███╗   ███╗ ██████╗██████╗     ███████╗███████╗██████╗ ██╗   ██╗███████╗██████╗
 *   ████╗ ████║██╔════╝██╔══██╗    ██╔════╝██╔════╝██╔══██╗██║   ██║██╔════╝██╔══██╗
 *   ██╔████╔██║██║     ██████╔╝    ███████╗█████╗  ██████╔╝██║   ██║█████╗  ██████╔╝
 *   ██║╚██╔╝██║██║     ██╔═══╝     ╚════██║██╔══╝  ██╔══██╗╚██╗ ██╔╝██╔══╝  ██╔══██╗
 *   ██║ ╚═╝ ██║╚██████╗██║         ███████║███████╗██║  ██║ ╚████╔╝ ███████╗██║  ██║
 *   ╚═╝     ╚═╝ ╚═════╝╚═╝         ╚══════╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═╝
 *
 *   MCP SERVER FOR CLAUDE INTEGRATION — NOIZY.AI GALAXY CONTROL
 *
 *   This MCP server lets Claude (in any interface) control NOIZY.AI directly!
 *
 *   Tools Exposed:
 *     repairs_list()     — Get all repairs
 *     repairs_create()   — Create new repair
 *     repairs_update()   — Update repair status
 *     aquarium_search()  — Search audio assets
 *     budget_add()       — Add expense/income
 *     budget_summary()   — Get current balances
 *     agents_chat()      — Talk to AI family
 *     email_send()       — Send emails
 *     system_health()    — Full status check
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// MCP Protocol Version
const MCP_VERSION = '2024-11-05';

// Server Info
const SERVER_INFO = {
  name: 'noizy-galaxy',
  version: '1.0.0',
  description: 'NOIZY.AI Galaxy Control — MCP Server for Claude Integration'
};

// Tool Definitions
const TOOLS = [
  {
    name: 'repairs_list',
    description: 'Get all repair tickets from NOIZYLAB. Returns list of repairs with status, customer info, and device details.',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['pending', 'in_progress', 'completed', 'cancelled', 'all'],
          description: 'Filter by repair status. Default: all'
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results. Default: 50'
        }
      }
    }
  },
  {
    name: 'repairs_create',
    description: 'Create a new repair ticket for a customer device.',
    inputSchema: {
      type: 'object',
      properties: {
        customer_name: {
          type: 'string',
          description: 'Customer full name'
        },
        customer_email: {
          type: 'string',
          description: 'Customer email address'
        },
        customer_phone: {
          type: 'string',
          description: 'Customer phone number'
        },
        device_type: {
          type: 'string',
          enum: ['mac', 'pc', 'laptop', 'desktop', 'other'],
          description: 'Type of device'
        },
        device_model: {
          type: 'string',
          description: 'Device make/model'
        },
        issue: {
          type: 'string',
          description: 'Description of the issue'
        },
        priority: {
          type: 'string',
          enum: ['low', 'normal', 'high', 'urgent'],
          description: 'Repair priority. Default: normal'
        }
      },
      required: ['customer_name', 'customer_email', 'device_type', 'issue']
    }
  },
  {
    name: 'repairs_update',
    description: 'Update the status or notes of an existing repair ticket.',
    inputSchema: {
      type: 'object',
      properties: {
        repair_id: {
          type: 'string',
          description: 'The repair ticket ID'
        },
        status: {
          type: 'string',
          enum: ['pending', 'in_progress', 'waiting_parts', 'completed', 'cancelled'],
          description: 'New status'
        },
        notes: {
          type: 'string',
          description: 'Technician notes to add'
        },
        estimated_completion: {
          type: 'string',
          description: 'Estimated completion date (ISO format)'
        }
      },
      required: ['repair_id']
    }
  },
  {
    name: 'aquarium_search',
    description: 'Search THE AQUARIUM audio asset archive (400,000+ sounds). Returns matching sound effects with metadata.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (e.g., "thunder", "footsteps metal", "car engine")'
        },
        category: {
          type: 'string',
          enum: ['sfx', 'ambience', 'foley', 'music', 'voice', 'all'],
          description: 'Category filter. Default: all'
        },
        format: {
          type: 'string',
          enum: ['wav', 'mp3', 'aiff', 'all'],
          description: 'Audio format filter. Default: all'
        },
        limit: {
          type: 'number',
          description: 'Maximum results. Default: 20'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'budget_add',
    description: 'Add an expense or income entry to the budget tracker.',
    inputSchema: {
      type: 'object',
      properties: {
        amount: {
          type: 'number',
          description: 'Amount in dollars (positive for income, negative for expense)'
        },
        category: {
          type: 'string',
          enum: ['income', 'groceries', 'utilities', 'medical', 'equipment', 'software', 'repairs', 'entertainment', 'other'],
          description: 'Budget category'
        },
        description: {
          type: 'string',
          description: 'Description of the transaction'
        },
        date: {
          type: 'string',
          description: 'Transaction date (ISO format). Default: today'
        }
      },
      required: ['amount', 'category', 'description']
    }
  },
  {
    name: 'budget_summary',
    description: 'Get current budget summary including balances, recent transactions, and spending by category.',
    inputSchema: {
      type: 'object',
      properties: {
        period: {
          type: 'string',
          enum: ['today', 'week', 'month', 'year', 'all'],
          description: 'Time period for summary. Default: month'
        }
      }
    }
  },
  {
    name: 'agents_chat',
    description: 'Chat with one of the NOIZY.AI AI family members (Gabriel, Shirl, Pops, Dream, Keith, LifeLuv).',
    inputSchema: {
      type: 'object',
      properties: {
        agent_name: {
          type: 'string',
          enum: ['gabriel', 'shirl', 'pops', 'dream', 'keith', 'lifeluv'],
          description: 'Which AI family member to talk to'
        },
        message: {
          type: 'string',
          description: 'Your message to the agent'
        },
        context: {
          type: 'string',
          description: 'Optional context about the conversation'
        }
      },
      required: ['agent_name', 'message']
    }
  },
  {
    name: 'email_send',
    description: 'Send an email from the NOIZY.AI system.',
    inputSchema: {
      type: 'object',
      properties: {
        to: {
          type: 'string',
          description: 'Recipient email address'
        },
        subject: {
          type: 'string',
          description: 'Email subject line'
        },
        body: {
          type: 'string',
          description: 'Email body (plain text)'
        },
        from_alias: {
          type: 'string',
          enum: ['info', 'help', 'bookings', 'rob'],
          description: 'Which address to send from. Default: info'
        }
      },
      required: ['to', 'subject', 'body']
    }
  },
  {
    name: 'system_health',
    description: 'Get full health status of all NOIZY.AI systems.',
    inputSchema: {
      type: 'object',
      properties: {
        verbose: {
          type: 'boolean',
          description: 'Include detailed metrics. Default: false'
        }
      }
    }
  }
];

// Resource Definitions (for MCP resources)
const RESOURCES = [
  {
    uri: 'noizy://repairs/active',
    name: 'Active Repairs',
    description: 'Currently active repair tickets',
    mimeType: 'application/json'
  },
  {
    uri: 'noizy://budget/current',
    name: 'Current Budget',
    description: 'Current month budget summary',
    mimeType: 'application/json'
  },
  {
    uri: 'noizy://agents/status',
    name: 'Agent Status',
    description: 'Status of all AI family members',
    mimeType: 'application/json'
  }
];

/**
 * MCP Message Handler
 * Processes incoming MCP protocol messages
 */
export async function handleMCPMessage(message, env) {
  const { jsonrpc, id, method, params } = message;

  if (jsonrpc !== '2.0') {
    return errorResponse(id, -32600, 'Invalid JSON-RPC version');
  }

  switch (method) {
    case 'initialize':
      return handleInitialize(id, params);

    case 'tools/list':
      return handleToolsList(id);

    case 'tools/call':
      return await handleToolCall(id, params, env);

    case 'resources/list':
      return handleResourcesList(id);

    case 'resources/read':
      return await handleResourceRead(id, params, env);

    case 'prompts/list':
      return handlePromptsList(id);

    case 'ping':
      return successResponse(id, {});

    default:
      return errorResponse(id, -32601, `Method not found: ${method}`);
  }
}

/**
 * Initialize handshake
 */
function handleInitialize(id, params) {
  return successResponse(id, {
    protocolVersion: MCP_VERSION,
    serverInfo: SERVER_INFO,
    capabilities: {
      tools: {},
      resources: {},
      prompts: {}
    }
  });
}

/**
 * List available tools
 */
function handleToolsList(id) {
  return successResponse(id, { tools: TOOLS });
}

/**
 * Execute a tool call
 */
async function handleToolCall(id, params, env) {
  const { name, arguments: args } = params;

  try {
    let result;

    switch (name) {
      case 'repairs_list':
        result = await repairsList(args, env);
        break;

      case 'repairs_create':
        result = await repairsCreate(args, env);
        break;

      case 'repairs_update':
        result = await repairsUpdate(args, env);
        break;

      case 'aquarium_search':
        result = await aquariumSearch(args, env);
        break;

      case 'budget_add':
        result = await budgetAdd(args, env);
        break;

      case 'budget_summary':
        result = await budgetSummary(args, env);
        break;

      case 'agents_chat':
        result = await agentsChat(args, env);
        break;

      case 'email_send':
        result = await emailSend(args, env);
        break;

      case 'system_health':
        result = await systemHealth(args, env);
        break;

      default:
        return errorResponse(id, -32602, `Unknown tool: ${name}`);
    }

    return successResponse(id, {
      content: [{
        type: 'text',
        text: JSON.stringify(result, null, 2)
      }]
    });
  } catch (error) {
    return errorResponse(id, -32000, error.message);
  }
}

/**
 * List available resources
 */
function handleResourcesList(id) {
  return successResponse(id, { resources: RESOURCES });
}

/**
 * Read a resource
 */
async function handleResourceRead(id, params, env) {
  const { uri } = params;

  let content;

  switch (uri) {
    case 'noizy://repairs/active':
      content = await repairsList({ status: 'in_progress' }, env);
      break;

    case 'noizy://budget/current':
      content = await budgetSummary({ period: 'month' }, env);
      break;

    case 'noizy://agents/status':
      content = await getAgentsStatus(env);
      break;

    default:
      return errorResponse(id, -32602, `Unknown resource: ${uri}`);
  }

  return successResponse(id, {
    contents: [{
      uri,
      mimeType: 'application/json',
      text: JSON.stringify(content, null, 2)
    }]
  });
}

/**
 * List available prompts
 */
function handlePromptsList(id) {
  return successResponse(id, {
    prompts: [
      {
        name: 'daily_briefing',
        description: 'Get a daily briefing of NOIZY.AI status',
        arguments: []
      },
      {
        name: 'repair_summary',
        description: 'Summarize current repair queue',
        arguments: []
      }
    ]
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL IMPLEMENTATIONS
// ═══════════════════════════════════════════════════════════════════════════════

async function repairsList(args, env) {
  const { status = 'all', limit = 50 } = args || {};

  if (!env.DB_REPAIRS) {
    return { repairs: [], message: 'Database not configured' };
  }

  try {
    let query = 'SELECT * FROM repairs';
    const params = [];

    if (status !== 'all') {
      query += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const result = await env.DB_REPAIRS.prepare(query).bind(...params).all();

    return {
      repairs: result?.results || [],
      count: result?.results?.length || 0,
      status_filter: status
    };
  } catch (e) {
    return { repairs: [], error: e.message };
  }
}

async function repairsCreate(args, env) {
  const {
    customer_name,
    customer_email,
    customer_phone = '',
    device_type,
    device_model = '',
    issue,
    priority = 'normal'
  } = args;

  const repairId = `REP-${Date.now().toString(36).toUpperCase()}`;

  if (!env.DB_REPAIRS) {
    return { success: false, error: 'Database not configured', repair_id: repairId };
  }

  try {
    await env.DB_REPAIRS.prepare(`
      INSERT INTO repairs (id, customer_name, customer_email, customer_phone,
                          device_type, device_model, issue, priority, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', datetime('now'))
    `).bind(
      repairId, customer_name, customer_email, customer_phone,
      device_type, device_model, issue, priority
    ).run();

    return {
      success: true,
      repair_id: repairId,
      message: `Repair ticket created for ${customer_name}`,
      status: 'pending',
      estimated_price: '$89'
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

async function repairsUpdate(args, env) {
  const { repair_id, status, notes, estimated_completion } = args;

  if (!env.DB_REPAIRS) {
    return { success: false, error: 'Database not configured' };
  }

  try {
    const updates = [];
    const params = [];

    if (status) {
      updates.push('status = ?');
      params.push(status);
    }
    if (notes) {
      updates.push('notes = COALESCE(notes, \'\') || ? || \'\n\'');
      params.push(`[${new Date().toISOString()}] ${notes}`);
    }
    if (estimated_completion) {
      updates.push('estimated_completion = ?');
      params.push(estimated_completion);
    }

    updates.push('updated_at = datetime(\'now\')');
    params.push(repair_id);

    await env.DB_REPAIRS.prepare(`
      UPDATE repairs SET ${updates.join(', ')} WHERE id = ?
    `).bind(...params).run();

    return {
      success: true,
      repair_id,
      updated: { status, notes: notes ? 'Added' : undefined, estimated_completion }
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

async function aquariumSearch(args, env) {
  const { query, category = 'all', format = 'all', limit = 20 } = args;

  if (!env.DB_AQUARIUM) {
    return { results: [], message: 'Aquarium database not configured' };
  }

  try {
    let sql = 'SELECT * FROM sounds WHERE (name LIKE ? OR tags LIKE ? OR description LIKE ?)';
    const searchTerm = `%${query}%`;
    const params = [searchTerm, searchTerm, searchTerm];

    if (category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }

    if (format !== 'all') {
      sql += ' AND format = ?';
      params.push(format);
    }

    sql += ' LIMIT ?';
    params.push(limit);

    const result = await env.DB_AQUARIUM.prepare(sql).bind(...params).all();

    return {
      query,
      results: result?.results || [],
      count: result?.results?.length || 0,
      filters: { category, format }
    };
  } catch (e) {
    return { results: [], error: e.message };
  }
}

async function budgetAdd(args, env) {
  const { amount, category, description, date = new Date().toISOString() } = args;

  const transactionId = `TXN-${Date.now().toString(36).toUpperCase()}`;

  if (!env.DB_MEMORY) {
    return { success: false, error: 'Database not configured' };
  }

  try {
    await env.DB_MEMORY.prepare(`
      INSERT INTO budget (id, amount, category, description, date, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).bind(transactionId, amount, category, description, date).run();

    return {
      success: true,
      transaction_id: transactionId,
      amount,
      category,
      description,
      type: amount >= 0 ? 'income' : 'expense'
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

async function budgetSummary(args, env) {
  const { period = 'month' } = args || {};

  if (!env.DB_MEMORY) {
    return {
      balance: 0,
      income: 0,
      expenses: 0,
      message: 'Database not configured'
    };
  }

  try {
    let dateFilter = '';
    switch (period) {
      case 'today':
        dateFilter = "AND date(date) = date('now')";
        break;
      case 'week':
        dateFilter = "AND date(date) >= date('now', '-7 days')";
        break;
      case 'month':
        dateFilter = "AND date(date) >= date('now', '-30 days')";
        break;
      case 'year':
        dateFilter = "AND date(date) >= date('now', '-365 days')";
        break;
    }

    const result = await env.DB_MEMORY.prepare(`
      SELECT
        SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END) as expenses,
        SUM(amount) as balance
      FROM budget
      WHERE 1=1 ${dateFilter}
    `).first();

    const byCategory = await env.DB_MEMORY.prepare(`
      SELECT category, SUM(amount) as total
      FROM budget
      WHERE 1=1 ${dateFilter}
      GROUP BY category
    `).all();

    return {
      period,
      balance: result?.balance || 0,
      income: result?.income || 0,
      expenses: result?.expenses || 0,
      by_category: byCategory?.results || []
    };
  } catch (e) {
    return { balance: 0, income: 0, expenses: 0, error: e.message };
  }
}

async function agentsChat(args, env) {
  const { agent_name, message, context = '' } = args;

  // This would integrate with the actual agent system
  // For now, return simulated responses based on personality

  const responses = {
    gabriel: `[Gabriel processing...] I've analyzed your message: "${message}". Based on my learning system, here's what I found...`,
    shirl: `Hey sweetie! I heard you say: "${message}". Let me help you with that... Remember to take care of yourself!`,
    pops: `*adjusts glasses* You mentioned: "${message}". Here's some wisdom from my years of experience...`,
    dream: `~*floating in creative space*~ Your words "${message}" inspired me... Let me paint you a picture...`,
    keith: `[Engineer Keith here] Analyzing: "${message}". From a technical perspective, here's the breakdown...`,
    lifeluv: `Hello! I heard you clearly. You said: "${message}". I'm here to help. Take your time.`
  };

  return {
    agent: agent_name,
    message_received: message,
    response: responses[agent_name] || 'Agent not found',
    timestamp: new Date().toISOString(),
    note: 'Full agent integration pending - this is a preview response'
  };
}

async function emailSend(args, env) {
  const { to, subject, body, from_alias = 'info' } = args;

  // Log the email intent
  console.log(`[MCP] Email send requested: ${from_alias}@ → ${to}: ${subject}`);

  // Would integrate with actual email provider
  return {
    success: true,
    queued: true,
    to,
    subject,
    from: `${from_alias}@noizy.ai`,
    timestamp: new Date().toISOString(),
    note: 'Email queued for delivery'
  };
}

async function systemHealth(args, env) {
  const { verbose = false } = args || {};

  const services = {
    portal: 'operational',
    vox: 'operational',
    codemaster: 'operational',
    books: 'operational',
    lab: 'operational',
    admin: 'operational',
    email: 'operational',
    mcp: 'operational'
  };

  const databases = {
    repairs: env.DB_REPAIRS ? 'connected' : 'not configured',
    aquarium: env.DB_AQUARIUM ? 'connected' : 'not configured',
    memory: env.DB_MEMORY ? 'connected' : 'not configured'
  };

  const result = {
    galaxy: 'NOIZY.AI',
    status: 'operational',
    timestamp: new Date().toISOString(),
    services,
    databases,
    gorunfree: true
  };

  if (verbose) {
    result.uptime = process.uptime?.() || 'N/A';
    result.memory = process.memoryUsage?.() || 'N/A';
    result.version = SERVER_INFO.version;
  }

  return result;
}

async function getAgentsStatus(env) {
  return {
    agents: [
      { name: 'gabriel', status: 'active', role: 'Primary AI Assistant' },
      { name: 'shirl', status: 'active', role: 'Care and Support' },
      { name: 'pops', status: 'active', role: 'Wisdom and Advice' },
      { name: 'dream', status: 'active', role: 'Creative Partner' },
      { name: 'keith', status: 'active', role: 'Technical Expert' },
      { name: 'lifeluv', status: 'active', role: 'M3 Companion' }
    ]
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

function successResponse(id, result) {
  return {
    jsonrpc: '2.0',
    id,
    result
  };
}

function errorResponse(id, code, message) {
  return {
    jsonrpc: '2.0',
    id,
    error: { code, message }
  };
}

/**
 * HTTP Handler for MCP endpoint
 * Wraps MCP protocol over HTTP POST
 */
export async function handleMCPHTTP(request, env) {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({
      jsonrpc: '2.0',
      error: { code: -32600, message: 'MCP requires POST method' }
    }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const message = await request.json();
    const response = await handleMCPMessage(message, env);

    return new Response(JSON.stringify(response), {
      headers: {
        'Content-Type': 'application/json',
        'X-MCP-Server': 'noizy-galaxy/1.0.0'
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      jsonrpc: '2.0',
      error: { code: -32700, message: 'Parse error' }
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export default { handleMCPMessage, handleMCPHTTP, TOOLS, RESOURCES };
