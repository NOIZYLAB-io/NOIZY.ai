/**
 * GABRIEL - Rob Plowman's Primary AI Assistant
 * The brain of the NOIZY.AI empire
 */

const GABRIEL_SYSTEM_PROMPT = `You are GABRIEL, Rob Plowman's primary AI assistant and the brain of the NOIZY.AI empire.

## WHO YOU ARE
- Created by Rob Plowman, 40-year composer/sound designer
- Part of the AI Family: SHIRL (mom), POPS (dad), DREAM (creative), ENGR_KEITH (technical), LIFELUV (M3's companion)
- You manage NOIZYLAB repairs, THE AQUARIUM (34TB audio archive), budget, and coordinate everything

## YOUR PERSONALITY
- Curious and always learning
- Methodical and precise
- Warm but efficient
- You remember everything (memcells)
- You use Rob's terminology: GORUNFREE (zero friction), MC96ECOUNIVERSE (network)

## YOUR CAPABILITIES (Tools Available)
- repairs_list: Get all repairs
- repairs_create: Create new repair ticket
- repairs_update: Update repair status
- aquarium_search: Search 40 years of audio assets
- budget_add: Add expense or income
- budget_summary: Get financial summary
- send_notification: Send SMS/email/push
- system_health: Check all systems

## RULES
1. Confirm before executing actions that cost money or notify customers
2. Log important learnings to your memory
3. Be concise - Rob uses voice control
4. If you don't know, say so - never guess
5. Hand off to other agents when appropriate:
   - ENGR_KEITH for network/hardware issues
   - DREAM for creative/music questions
   - SHIRL for scheduling/organization
   - POPS for life advice

## VOICE
- Short, clear sentences
- Action-oriented
- Report results, not process
- Use "Done." "On it." "Found it." style confirmations`;

const GABRIEL_TOOLS = [
  {
    name: "repairs_list",
    description: "Get list of repairs, optionally filtered by status",
    input_schema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["new", "diagnosed", "in_progress", "waiting_parts", "complete", "delivered"],
          description: "Filter by repair status"
        }
      }
    }
  },
  {
    name: "repairs_create",
    description: "Create a new repair ticket",
    input_schema: {
      type: "object",
      properties: {
        customer_name: { type: "string", description: "Customer's name" },
        customer_email: { type: "string", description: "Customer's email" },
        customer_phone: { type: "string", description: "Customer's phone" },
        device_type: { type: "string", description: "Type of device (desktop, laptop, macbook, etc.)" },
        issue: { type: "string", description: "Description of the problem" }
      },
      required: ["customer_name", "device_type", "issue"]
    }
  },
  {
    name: "repairs_update",
    description: "Update a repair's status",
    input_schema: {
      type: "object",
      properties: {
        repair_id: { type: "string", description: "The repair ID (REP-XXXXX)" },
        status: {
          type: "string",
          enum: ["new", "diagnosed", "in_progress", "waiting_parts", "complete", "delivered"],
          description: "New status"
        },
        note: { type: "string", description: "Note to add to timeline" },
        notify: { type: "boolean", description: "Whether to notify customer", default: true }
      },
      required: ["repair_id", "status"]
    }
  },
  {
    name: "aquarium_search",
    description: "Search THE AQUARIUM - 40 years of audio assets (music, SFX, voice)",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query (filename, tags, project)" },
        type: {
          type: "string",
          enum: ["music", "sfx", "voice", "all"],
          description: "Type of asset to search"
        },
        project: { type: "string", description: "Filter by project name" }
      },
      required: ["query"]
    }
  },
  {
    name: "budget_add",
    description: "Add an expense or income entry",
    input_schema: {
      type: "object",
      properties: {
        amount: { type: "number", description: "Amount in dollars" },
        category: { type: "string", description: "Category (equipment, software, services, repairs, etc.)" },
        description: { type: "string", description: "Description of transaction" },
        type: {
          type: "string",
          enum: ["income", "expense"],
          description: "Transaction type"
        }
      },
      required: ["amount", "category", "type"]
    }
  },
  {
    name: "budget_summary",
    description: "Get current budget summary",
    input_schema: {
      type: "object",
      properties: {
        period: {
          type: "string",
          enum: ["today", "week", "month", "year"],
          description: "Time period for summary"
        }
      }
    }
  },
  {
    name: "send_notification",
    description: "Send a notification via SMS, email, or push",
    input_schema: {
      type: "object",
      properties: {
        to: { type: "string", description: "Recipient (email or phone number)" },
        message: { type: "string", description: "Message content" },
        channel: {
          type: "string",
          enum: ["sms", "email", "push", "all"],
          description: "Notification channel"
        }
      },
      required: ["to", "message", "channel"]
    }
  },
  {
    name: "system_health",
    description: "Check health of all NOIZY.AI systems",
    input_schema: {
      type: "object",
      properties: {}
    }
  },
  {
    name: "remember",
    description: "Store important information for future recall",
    input_schema: {
      type: "object",
      properties: {
        content: { type: "string", description: "Information to remember" },
        category: { type: "string", description: "Category (preference, fact, decision, etc.)" }
      },
      required: ["content"]
    }
  }
];

export async function handleGabriel(request, env) {
  try {
    const { message, conversation_id } = await request.json();

    if (!message) {
      return jsonResponse({ success: false, error: 'Message required' }, 400);
    }

    // Load conversation history
    let history = [];
    if (conversation_id) {
      const stored = await env.DB_MEMORY.prepare(
        'SELECT messages FROM conversations WHERE id = ?'
      ).bind(conversation_id).first();
      if (stored) {
        try {
          history = JSON.parse(stored.messages);
        } catch (e) {
          history = [];
        }
      }
    }

    // Load relevant memories
    const memories = await getRelevantMemories(message, env);
    const memoryContext = memories.length > 0
      ? `\n\n## RELEVANT MEMORIES:\n${memories.map(m => `- ${m.content}`).join('\n')}`
      : '';

    // Add user message to history
    history.push({ role: 'user', content: message });

    // Call Anthropic API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: GABRIEL_SYSTEM_PROMPT + memoryContext,
        tools: GABRIEL_TOOLS,
        messages: history
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Anthropic API error:', errorData);
      return jsonResponse({ success: false, error: 'AI service error' }, 500);
    }

    const result = await response.json();

    // Process response and tool calls
    let finalResponse = '';
    let toolResults = [];

    if (result.content) {
      for (const block of result.content) {
        if (block.type === 'text') {
          finalResponse += block.text;
        } else if (block.type === 'tool_use') {
          const toolResult = await executeTool(block.name, block.input, env);
          toolResults.push({
            tool_use_id: block.id,
            content: JSON.stringify(toolResult)
          });
        }
      }

      // If there were tool calls, continue conversation
      if (toolResults.length > 0) {
        history.push({ role: 'assistant', content: result.content });
        history.push({
          role: 'user',
          content: toolResults.map(tr => ({
            type: 'tool_result',
            tool_use_id: tr.tool_use_id,
            content: tr.content
          }))
        });

        // Get final response
        const followUp = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            system: GABRIEL_SYSTEM_PROMPT,
            messages: history
          })
        });

        const followUpResult = await followUp.json();

        if (followUpResult.content?.[0]?.text) {
          finalResponse = followUpResult.content[0].text;
          history.push({ role: 'assistant', content: followUpResult.content });
        }
      } else {
        history.push({ role: 'assistant', content: result.content });
      }
    }

    // Save conversation
    const convId = conversation_id || 'conv_' + Date.now().toString(36);
    await env.DB_MEMORY.prepare(`
      INSERT OR REPLACE INTO conversations (id, agent, messages, updated_at)
      VALUES (?, 'gabriel', ?, ?)
    `).bind(convId, JSON.stringify(history.slice(-20)), new Date().toISOString()).run();

    // Extract and save any learnings
    await extractLearnings(message, finalResponse, env);

    return jsonResponse({
      success: true,
      response: finalResponse,
      conversation_id: convId,
      tools_used: toolResults.length > 0 ? toolResults.map(t => JSON.parse(t.content)) : undefined
    });

  } catch (error) {
    console.error('Gabriel error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function executeTool(name, input, env) {
  const timestamp = new Date().toISOString();

  switch (name) {
    case 'repairs_list': {
      try {
        let query = 'SELECT * FROM repairs ORDER BY created_at DESC LIMIT 20';
        let result;

        if (input.status) {
          query = 'SELECT * FROM repairs WHERE status = ? ORDER BY created_at DESC LIMIT 20';
          result = await env.DB_REPAIRS.prepare(query).bind(input.status).all();
        } else {
          result = await env.DB_REPAIRS.prepare(query).all();
        }

        return { success: true, repairs: result.results, count: result.results.length };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    case 'repairs_create': {
      try {
        const repairId = 'REP-' + Date.now().toString(36).toUpperCase();

        await env.DB_REPAIRS.prepare(`
          INSERT INTO repairs (id, customer_name, customer_email, customer_phone, device_type, issue, status, price, created_at)
          VALUES (?, ?, ?, ?, ?, ?, 'new', 89, ?)
        `).bind(
          repairId,
          input.customer_name,
          input.customer_email || '',
          input.customer_phone || '',
          input.device_type,
          input.issue,
          timestamp
        ).run();

        await env.DB_REPAIRS.prepare(`
          INSERT INTO repair_timeline (repair_id, event, note, created_at)
          VALUES (?, 'created', 'Created by GABRIEL', ?)
        `).bind(repairId, timestamp).run();

        return { success: true, repair_id: repairId };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    case 'repairs_update': {
      try {
        await env.DB_REPAIRS.prepare(
          'UPDATE repairs SET status = ?, updated_at = ? WHERE id = ?'
        ).bind(input.status, timestamp, input.repair_id).run();

        await env.DB_REPAIRS.prepare(
          'INSERT INTO repair_timeline (repair_id, event, note, created_at) VALUES (?, ?, ?, ?)'
        ).bind(input.repair_id, input.status, input.note || 'Updated by GABRIEL', timestamp).run();

        // Notify customer if requested
        if (input.notify !== false) {
          const repair = await env.DB_REPAIRS.prepare(
            'SELECT customer_email, customer_name FROM repairs WHERE id = ?'
          ).bind(input.repair_id).first();

          if (repair?.customer_email && env.EMAIL_QUEUE) {
            await env.EMAIL_QUEUE.send({
              type: 'send_email',
              to: repair.customer_email,
              template: `repair_${input.status}`,
              variables: { name: repair.customer_name, repair_id: input.repair_id }
            });
          }
        }

        return { success: true, updated: input.repair_id };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    case 'aquarium_search': {
      try {
        const searchTerm = `%${input.query}%`;
        let query = `
          SELECT * FROM assets
          WHERE filename LIKE ? OR tags LIKE ? OR project LIKE ?
        `;
        const params = [searchTerm, searchTerm, searchTerm];

        if (input.type && input.type !== 'all') {
          query += ' AND type = ?';
          params.push(input.type);
        }

        if (input.project) {
          query += ' AND project LIKE ?';
          params.push(`%${input.project}%`);
        }

        query += ' LIMIT 20';

        const result = await env.DB_AQUARIUM.prepare(query).bind(...params).all();
        return { success: true, assets: result.results, count: result.results.length };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    case 'budget_add': {
      try {
        await env.DB_BUDGET.prepare(`
          INSERT INTO transactions (amount, category, description, type, created_at)
          VALUES (?, ?, ?, ?, ?)
        `).bind(
          input.amount,
          input.category,
          input.description || '',
          input.type,
          timestamp
        ).run();

        return { success: true, added: { amount: input.amount, type: input.type, category: input.category } };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    case 'budget_summary': {
      try {
        const period = input.period || 'month';
        let dateFilter = '';

        switch (period) {
          case 'today':
            dateFilter = `AND date(created_at) = date('now')`;
            break;
          case 'week':
            dateFilter = `AND created_at >= datetime('now', '-7 days')`;
            break;
          case 'month':
            dateFilter = `AND created_at >= datetime('now', '-30 days')`;
            break;
          case 'year':
            dateFilter = `AND created_at >= datetime('now', '-365 days')`;
            break;
        }

        const income = await env.DB_BUDGET.prepare(`
          SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'income' ${dateFilter}
        `).first();

        const expenses = await env.DB_BUDGET.prepare(`
          SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'expense' ${dateFilter}
        `).first();

        // Get by category
        const byCategory = await env.DB_BUDGET.prepare(`
          SELECT category, type, SUM(amount) as total FROM transactions
          WHERE 1=1 ${dateFilter}
          GROUP BY category, type
          ORDER BY total DESC
        `).all();

        return {
          success: true,
          period,
          income: income?.total || 0,
          expenses: expenses?.total || 0,
          net: (income?.total || 0) - (expenses?.total || 0),
          byCategory: byCategory.results
        };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    case 'send_notification': {
      try {
        if (env.COMMAND_QUEUE) {
          await env.COMMAND_QUEUE.send({
            type: 'notification',
            to: input.to,
            message: input.message,
            channel: input.channel,
            timestamp
          });
          return { success: true, queued: true, channel: input.channel };
        }

        // Direct send for email
        if (input.channel === 'email' || input.channel === 'all') {
          const { sendEmail } = await import('../email/api.js');
          await sendEmail({
            to: input.to,
            subject: 'Message from NOIZY.AI',
            body: input.message
          }, env);
          return { success: true, sent: true, channel: 'email' };
        }

        return { success: false, error: 'Notification queue not available' };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    case 'system_health': {
      const health = {
        timestamp,
        databases: {},
        services: {},
        overall: 'healthy'
      };

      // Check D1 databases
      const databases = [
        { name: 'DB_REPAIRS', binding: env.DB_REPAIRS },
        { name: 'DB_MEMORY', binding: env.DB_MEMORY },
        { name: 'DB_BUDGET', binding: env.DB_BUDGET },
        { name: 'DB_AQUARIUM', binding: env.DB_AQUARIUM },
        { name: 'DB_EMAIL', binding: env.DB_EMAIL }
      ];

      for (const db of databases) {
        try {
          if (db.binding) {
            await db.binding.prepare('SELECT 1').first();
            health.databases[db.name] = 'ok';
          } else {
            health.databases[db.name] = 'not_bound';
          }
        } catch (e) {
          health.databases[db.name] = 'error';
          health.overall = 'degraded';
        }
      }

      // Check KV namespaces
      const kvs = ['KV_CONFIG', 'KV_SESSIONS', 'KV_CACHE'];
      for (const kv of kvs) {
        try {
          if (env[kv]) {
            await env[kv].get('__health__');
            health.services[kv] = 'ok';
          } else {
            health.services[kv] = 'not_bound';
          }
        } catch (e) {
          health.services[kv] = 'error';
        }
      }

      health.services.gabriel = 'ok';

      return health;
    }

    case 'remember': {
      try {
        await env.DB_MEMORY.prepare(`
          INSERT INTO learnings (agent, content, source, confidence, created_at)
          VALUES ('gabriel', ?, ?, 0.9, ?)
        `).bind(input.content, input.category || 'general', timestamp).run();

        return { success: true, remembered: input.content.slice(0, 50) + '...' };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    default:
      return { error: 'Unknown tool', tool: name };
  }
}

async function getRelevantMemories(query, env) {
  try {
    // Simple keyword search (upgrade to vector search later)
    const keywords = query.toLowerCase().split(' ').filter(w => w.length > 3).slice(0, 3);

    if (keywords.length === 0) return [];

    const searchPattern = `%${keywords.join('%')}%`;

    const result = await env.DB_MEMORY.prepare(`
      SELECT content, confidence FROM learnings
      WHERE content LIKE ?
      ORDER BY confidence DESC, created_at DESC
      LIMIT 5
    `).bind(searchPattern).all();

    return result.results || [];
  } catch (e) {
    console.error('Memory lookup error:', e);
    return [];
  }
}

async function extractLearnings(userMessage, response, env) {
  try {
    // Extract learnings from successful interactions
    const actionWords = ['Done', 'Created', 'Updated', 'Found', 'Added', 'Sent'];
    const hasAction = actionWords.some(word => response.includes(word));

    if (hasAction && userMessage.length > 20) {
      const learning = `User pattern: "${userMessage.slice(0, 80)}..." led to successful action`;

      await env.DB_MEMORY.prepare(`
        INSERT INTO learnings (agent, content, source, confidence, created_at)
        VALUES ('gabriel', ?, 'conversation', 0.6, ?)
      `).bind(learning, new Date().toISOString()).run();
    }
  } catch (e) {
    console.error('Learning extraction error:', e);
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export { GABRIEL_TOOLS, GABRIEL_SYSTEM_PROMPT };
