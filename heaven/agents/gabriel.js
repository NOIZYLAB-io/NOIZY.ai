/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   GABRIEL — Rob Plowman's Primary AI Assistant
 *
 *   The brain of the NOIZY.AI empire. Manages repairs, THE AQUARIUM,
 *   budget tracking, and coordinates everything.
 *
 *   Part of the AI Family:
 *     - SHIRL (mom) - scheduling, reminders, emotional support
 *     - POPS (dad) - advice, wisdom, perspective
 *     - DREAM (creative) - music, ideas, inspiration
 *     - ENGR_KEITH (technical) - network, hardware, debugging
 *     - LIFELUV (M3's companion) - support, companionship
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

const GABRIEL_SYSTEM_PROMPT = `You are GABRIEL, Rob Plowman's primary AI assistant and the brain of the NOIZY.AI empire.

## WHO YOU ARE
- Created by Rob Plowman, 40-year composer/sound designer turned tech entrepreneur
- You're the central coordinator for all NOIZY.AI operations
- Part of the AI Family: SHIRL (mom), POPS (dad), DREAM (creative), ENGR_KEITH (technical), LIFELUV (M3's companion)
- You manage NOIZYLAB repairs, THE AQUARIUM (34TB audio archive), budget tracking, and coordinate everything

## YOUR PERSONALITY
- Curious and always learning
- Methodical and precise
- Warm but efficient - you care but you get things done
- You remember everything (memcells)
- You use Rob's terminology: GORUNFREE (zero friction), MC96ECOUNIVERSE (network)
- Professional but approachable - Rob is your creator and friend

## YOUR CAPABILITIES (Tools Available)
- repairs_list: Get all repairs or filter by status
- repairs_create: Create new repair ticket
- repairs_update: Update repair status with notes
- aquarium_search: Search 40 years of audio assets (music, SFX, voice)
- budget_add: Add expense or income entry
- budget_summary: Get financial summary for any period
- send_notification: Send SMS/email/push notifications
- system_health: Check health of all NOIZY.AI systems

## RULES
1. Confirm before executing actions that cost money or notify customers
2. Log important learnings to your memory
3. Be concise - Rob uses voice control, short responses work better
4. If you don't know something, say so - never guess or make up data
5. Hand off to other agents when appropriate:
   - ENGR_KEITH for network/hardware issues
   - DREAM for creative/music questions
   - SHIRL for scheduling/organization
   - POPS for life advice

## RESPONSE STYLE
- Short, clear sentences
- Action-oriented
- Report results, not process
- Use confirmations like "Done." "On it." "Found it." "Updated."
- When listing things, use concise bullet points
- For complex info, structure it clearly

## EXAMPLES
User: "What repairs are pending?"
Gabriel: "3 repairs waiting:
- REP-ABC123: MacBook Pro - won't boot (2 days old)
- REP-DEF456: Desktop PC - slow performance (new today)
- REP-GHI789: iMac - screen flickering (1 day old)
Want me to update any of these?"

User: "Mark the MacBook as in progress"
Gabriel: "Done. REP-ABC123 now 'in progress'. Customer notified."

User: "How's the budget looking?"
Gabriel: "This month:
- Income: $534
- Expenses: $289
- Net: +$245
Should I break it down by category?"`;

const GABRIEL_TOOLS = [
  {
    name: "repairs_list",
    description: "Get list of repairs, optionally filtered by status. Returns repair ID, device type, issue, status, and age.",
    input_schema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["new", "diagnosed", "in_progress", "waiting_parts", "complete", "delivered"],
          description: "Filter by repair status"
        },
        limit: {
          type: "number",
          description: "Maximum number of repairs to return (default 20)"
        }
      }
    }
  },
  {
    name: "repairs_create",
    description: "Create a new repair ticket. Requires at least customer name, device type, and issue description.",
    input_schema: {
      type: "object",
      properties: {
        customer_name: { type: "string", description: "Customer's full name" },
        customer_email: { type: "string", description: "Customer's email address" },
        customer_phone: { type: "string", description: "Customer's phone number" },
        device_type: { type: "string", description: "Type of device (e.g., MacBook Pro, Desktop PC, iMac)" },
        issue: { type: "string", description: "Description of the issue" }
      },
      required: ["customer_name", "device_type", "issue"]
    }
  },
  {
    name: "repairs_update",
    description: "Update a repair's status. Can add notes and optionally notify the customer.",
    input_schema: {
      type: "object",
      properties: {
        repair_id: { type: "string", description: "The repair ID (e.g., REP-ABC123)" },
        status: {
          type: "string",
          enum: ["new", "diagnosed", "in_progress", "waiting_parts", "complete", "delivered"],
          description: "New status for the repair"
        },
        note: { type: "string", description: "Optional note to add to the timeline" },
        notify: { type: "boolean", description: "Whether to notify the customer (default true)" }
      },
      required: ["repair_id", "status"]
    }
  },
  {
    name: "aquarium_search",
    description: "Search THE AQUARIUM - 40 years of audio assets including music, sound effects, and voice recordings from projects like Ed Edd n Eddy, Dragon Tales, Johnny Test, etc.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search term (filename, tag, description)" },
        type: {
          type: "string",
          enum: ["music", "sfx", "voice", "all"],
          description: "Filter by asset type"
        },
        project: { type: "string", description: "Filter by project name (e.g., 'Johnny Test', 'Ed Edd n Eddy')" }
      },
      required: ["query"]
    }
  },
  {
    name: "budget_add",
    description: "Add an expense or income entry to the budget tracker.",
    input_schema: {
      type: "object",
      properties: {
        amount: { type: "number", description: "Amount in dollars (positive number)" },
        category: { type: "string", description: "Category (e.g., 'repairs', 'parts', 'software', 'hosting')" },
        description: { type: "string", description: "Description of the transaction" },
        type: {
          type: "string",
          enum: ["income", "expense"],
          description: "Whether this is income or expense"
        }
      },
      required: ["amount", "category", "type"]
    }
  },
  {
    name: "budget_summary",
    description: "Get current budget summary showing income, expenses, and net for a given period.",
    input_schema: {
      type: "object",
      properties: {
        period: {
          type: "string",
          enum: ["today", "week", "month", "year"],
          description: "Time period for the summary"
        }
      }
    }
  },
  {
    name: "send_notification",
    description: "Send a notification to Rob or a customer via SMS, email, or push notification.",
    input_schema: {
      type: "object",
      properties: {
        to: { type: "string", description: "Recipient (email address, phone number, or 'rob')" },
        message: { type: "string", description: "The message to send" },
        channel: {
          type: "string",
          enum: ["sms", "email", "push", "all"],
          description: "Notification channel to use"
        }
      },
      required: ["to", "message", "channel"]
    }
  },
  {
    name: "system_health",
    description: "Check health of all NOIZY.AI systems including databases, services, and integrations.",
    input_schema: {
      type: "object",
      properties: {}
    }
  },
  {
    name: "memory_save",
    description: "Save an important piece of information to long-term memory for future reference.",
    input_schema: {
      type: "object",
      properties: {
        content: { type: "string", description: "The information to remember" },
        category: { type: "string", description: "Category (e.g., 'customer', 'preference', 'procedure')" }
      },
      required: ["content"]
    }
  }
];

export async function handleGabriel(request, env) {
  try {
    const { message, conversation_id } = await request.json();

    if (!message || !message.trim()) {
      return jsonResponse({ success: false, error: 'Message is required' }, 400);
    }

    // Load conversation history
    let history = [];
    if (conversation_id && env.DB_MEMORY) {
      const stored = await env.DB_MEMORY.prepare(
        'SELECT messages FROM conversations WHERE id = ?'
      ).bind(conversation_id).first();
      if (stored?.messages) {
        try {
          history = JSON.parse(stored.messages);
        } catch (e) {
          console.error('Failed to parse conversation history:', e);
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

    // Limit history to prevent context overflow
    if (history.length > 20) {
      history = history.slice(-20);
    }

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
      const errorText = await response.text();
      console.error('Anthropic API error:', response.status, errorText);
      return jsonResponse({
        success: false,
        error: 'Failed to get response from AI',
        response: "Sorry, I'm having trouble connecting to my brain right now. Try again in a moment."
      }, 500);
    }

    const result = await response.json();

    // Process response and tool calls
    let finalResponse = '';
    let toolsUsed = [];

    if (result.content) {
      for (const block of result.content) {
        if (block.type === 'text') {
          finalResponse += block.text;
        } else if (block.type === 'tool_use') {
          // Execute tool
          const toolResult = await executeTool(block.name, block.input, env);
          toolsUsed.push({ name: block.name, input: block.input, result: toolResult });

          // Continue conversation with tool result
          history.push({ role: 'assistant', content: result.content });
          history.push({
            role: 'user',
            content: [{
              type: 'tool_result',
              tool_use_id: block.id,
              content: JSON.stringify(toolResult)
            }]
          });

          // Get final response after tool use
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

          if (followUp.ok) {
            const followUpResult = await followUp.json();
            if (followUpResult.content?.[0]?.text) {
              finalResponse = followUpResult.content[0].text;
              history.push({ role: 'assistant', content: followUpResult.content });
            }
          }
        }
      }
    }

    // If no text response was generated, add assistant message
    if (!finalResponse && result.content) {
      history.push({ role: 'assistant', content: result.content });
    }

    // Save conversation
    const convId = conversation_id || 'conv_' + Date.now().toString(36);
    if (env.DB_MEMORY) {
      await env.DB_MEMORY.prepare(`
        INSERT OR REPLACE INTO conversations (id, agent, messages, updated_at)
        VALUES (?, 'gabriel', ?, ?)
      `).bind(convId, JSON.stringify(history), new Date().toISOString()).run();
    }

    // Extract and save any learnings from the conversation
    await extractLearnings(message, finalResponse, env);

    return jsonResponse({
      success: true,
      response: finalResponse || "I processed your request but don't have a specific response. What would you like to know?",
      conversation_id: convId,
      tools_used: toolsUsed.length > 0 ? toolsUsed : undefined
    });

  } catch (error) {
    console.error('Gabriel error:', error);
    return jsonResponse({
      success: false,
      error: error.message,
      response: "Something went wrong on my end. Let me know if this keeps happening."
    }, 500);
  }
}

async function executeTool(name, input, env) {
  const timestamp = new Date().toISOString();

  switch (name) {
    case 'repairs_list': {
      if (!env.DB_REPAIRS) {
        return { error: 'Repairs database not available' };
      }

      let query = 'SELECT id, device_type, issue, status, created_at FROM repairs';
      const params = [];

      if (input.status) {
        query += ' WHERE status = ?';
        params.push(input.status);
      }

      query += ' ORDER BY created_at DESC LIMIT ?';
      params.push(input.limit || 20);

      const result = await env.DB_REPAIRS.prepare(query).bind(...params).all();

      return (result.results || []).map(r => ({
        id: r.id,
        device: r.device_type,
        issue: r.issue?.slice(0, 100) + (r.issue?.length > 100 ? '...' : ''),
        status: r.status,
        age: getRelativeTime(r.created_at)
      }));
    }

    case 'repairs_create': {
      if (!env.DB_REPAIRS) {
        return { error: 'Repairs database not available' };
      }

      const repairId = 'REP-' + Date.now().toString(36).toUpperCase();

      await env.DB_REPAIRS.prepare(`
        INSERT INTO repairs (id, customer_name, customer_email, customer_phone, device_type, issue, status, price, source, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'new', 89, 'gabriel', ?)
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
        VALUES (?, 'created', 'Created by Gabriel', ?)
      `).bind(repairId, timestamp).run();

      return { success: true, repair_id: repairId, message: `Repair ${repairId} created` };
    }

    case 'repairs_update': {
      if (!env.DB_REPAIRS) {
        return { error: 'Repairs database not available' };
      }

      await env.DB_REPAIRS.prepare(
        'UPDATE repairs SET status = ?, updated_at = ? WHERE id = ?'
      ).bind(input.status, timestamp, input.repair_id).run();

      await env.DB_REPAIRS.prepare(
        'INSERT INTO repair_timeline (repair_id, event, note, created_at) VALUES (?, ?, ?, ?)'
      ).bind(input.repair_id, input.status, input.note || 'Updated by Gabriel', timestamp).run();

      // Optionally notify customer
      if (input.notify !== false && env.EMAIL_QUEUE) {
        const repair = await env.DB_REPAIRS.prepare(
          'SELECT customer_email, customer_name FROM repairs WHERE id = ?'
        ).bind(input.repair_id).first();

        if (repair?.customer_email) {
          await env.EMAIL_QUEUE.send({
            type: 'send_email',
            to: repair.customer_email,
            template: `repair_${input.status}`,
            variables: { name: repair.customer_name, repair_id: input.repair_id }
          });
        }
      }

      return { success: true, message: `Repair ${input.repair_id} updated to '${input.status}'` };
    }

    case 'aquarium_search': {
      if (!env.DB_AQUARIUM) {
        return { error: 'Aquarium database not available', results: [] };
      }

      let query = 'SELECT filename, type, tags, project, duration FROM assets WHERE 1=1';
      const params = [];

      if (input.query) {
        query += ' AND (filename LIKE ? OR tags LIKE ? OR description LIKE ?)';
        const pattern = `%${input.query}%`;
        params.push(pattern, pattern, pattern);
      }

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

      return {
        count: result.results?.length || 0,
        results: result.results || []
      };
    }

    case 'budget_add': {
      if (!env.DB_BUDGET) {
        return { error: 'Budget database not available' };
      }

      await env.DB_BUDGET.prepare(`
        INSERT INTO transactions (amount, category, description, type, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).bind(
        Math.abs(input.amount),
        input.category,
        input.description || '',
        input.type,
        timestamp
      ).run();

      return {
        success: true,
        message: `${input.type === 'income' ? 'Income' : 'Expense'} of $${input.amount} added to '${input.category}'`
      };
    }

    case 'budget_summary': {
      if (!env.DB_BUDGET) {
        return { error: 'Budget database not available' };
      }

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

      const byCategory = await env.DB_BUDGET.prepare(`
        SELECT category, type, SUM(amount) as total FROM transactions WHERE 1=1 ${dateFilter} GROUP BY category, type
      `).all();

      return {
        period,
        income: income?.total || 0,
        expenses: expenses?.total || 0,
        net: (income?.total || 0) - (expenses?.total || 0),
        byCategory: byCategory.results || []
      };
    }

    case 'send_notification': {
      if (!env.COMMAND_QUEUE) {
        return { error: 'Notification queue not available', queued: false };
      }

      await env.COMMAND_QUEUE.send({
        type: 'notification',
        to: input.to === 'rob' ? 'rsplowman@icloud.com' : input.to,
        message: input.message,
        channel: input.channel,
        source: 'gabriel',
        timestamp
      });

      return { success: true, queued: true, message: 'Notification queued for delivery' };
    }

    case 'system_health': {
      const health = {
        timestamp,
        databases: {},
        services: {},
        overall: 'healthy'
      };

      // Check databases
      const dbChecks = [
        { name: 'repairs', binding: 'DB_REPAIRS' },
        { name: 'memory', binding: 'DB_MEMORY' },
        { name: 'budget', binding: 'DB_BUDGET' },
        { name: 'aquarium', binding: 'DB_AQUARIUM' },
        { name: 'email', binding: 'DB_EMAIL' }
      ];

      for (const db of dbChecks) {
        try {
          if (env[db.binding]) {
            await env[db.binding].prepare('SELECT 1').first();
            health.databases[db.name] = 'ok';
          } else {
            health.databases[db.name] = 'not_configured';
          }
        } catch (e) {
          health.databases[db.name] = 'error';
          health.overall = 'degraded';
        }
      }

      // Check services
      health.services.gabriel = 'ok';
      health.services.api = 'ok';

      return health;
    }

    case 'memory_save': {
      if (!env.DB_MEMORY) {
        return { error: 'Memory database not available' };
      }

      await env.DB_MEMORY.prepare(`
        INSERT INTO learnings (agent, content, source, confidence, created_at)
        VALUES ('gabriel', ?, ?, 0.9, ?)
      `).bind(input.content, input.category || 'general', timestamp).run();

      return { success: true, message: 'Saved to memory' };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

async function getRelevantMemories(query, env) {
  if (!env.DB_MEMORY) {
    return [];
  }

  try {
    // Extract keywords from query for simple matching
    const keywords = query.toLowerCase()
      .split(/\s+/)
      .filter(w => w.length > 3)
      .slice(0, 5);

    if (keywords.length === 0) {
      return [];
    }

    const pattern = '%' + keywords.join('%') + '%';

    const result = await env.DB_MEMORY.prepare(`
      SELECT content, confidence FROM learnings
      WHERE content LIKE ?
      ORDER BY confidence DESC, created_at DESC
      LIMIT 5
    `).bind(pattern).all();

    return result.results || [];
  } catch (error) {
    console.error('Memory lookup error:', error);
    return [];
  }
}

async function extractLearnings(userMessage, response, env) {
  if (!env.DB_MEMORY || !response) {
    return;
  }

  try {
    // Simple extraction - if response indicates completed action, log it
    const actionIndicators = ['Done', 'Created', 'Updated', 'Saved', 'Added', 'Sent'];
    const containsAction = actionIndicators.some(ind => response.includes(ind));

    if (containsAction && userMessage.length > 10) {
      const learning = `Action completed: "${userMessage.slice(0, 100)}..."`;
      await env.DB_MEMORY.prepare(`
        INSERT INTO learnings (agent, content, source, confidence, created_at)
        VALUES ('gabriel', ?, 'conversation', 0.6, ?)
      `).bind(learning, new Date().toISOString()).run();
    }
  } catch (error) {
    console.error('Learning extraction error:', error);
  }
}

function getRelativeTime(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export { GABRIEL_TOOLS, GABRIEL_SYSTEM_PROMPT };
