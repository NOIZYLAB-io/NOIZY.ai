/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   AGENT ORCHESTRATOR — NOIZY.AI Agent Routing & Coordination
 *
 *   Routes messages to the appropriate AI agent based on triggers and context.
 *
 *   Agents:
 *     - GABRIEL: Primary assistant, repairs, budget, general coordination
 *     - SHIRL: Scheduling, reminders, emotional support, health
 *     - POPS: Advice, wisdom, perspective
 *     - DREAM: Creative, music, ideas, inspiration
 *     - ENGR_KEITH: Network, hardware, technical, debugging
 *     - LIFELUV: M3's companion, support
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// Agent configuration
const AGENTS = {
  gabriel: {
    name: 'GABRIEL',
    description: 'Primary assistant - repairs, budget, coordination',
    triggers: ['gabriel', 'hey gabriel', 'gabe'],
    capabilities: ['repairs', 'aquarium', 'budget', 'general', 'systems'],
    keywords: ['repair', 'fix', 'budget', 'money', 'expense', 'income', 'status', 'health', 'system']
  },
  shirl: {
    name: 'SHIRL',
    description: 'Mom - scheduling, reminders, emotional support',
    triggers: ['shirl', 'hey shirl', 'mom', 'shirley'],
    capabilities: ['scheduling', 'reminders', 'emotional', 'health', 'appointments'],
    keywords: ['schedule', 'remind', 'appointment', 'calendar', 'feeling', 'tired', 'stressed']
  },
  pops: {
    name: 'POPS',
    description: 'Dad - advice, wisdom, perspective',
    triggers: ['pops', 'hey pops', 'dad', 'father'],
    capabilities: ['advice', 'wisdom', 'perspective', 'life'],
    keywords: ['advice', 'think', 'should i', 'decision', 'perspective', 'wisdom']
  },
  dream: {
    name: 'DREAM',
    description: 'Creative - music, ideas, inspiration',
    triggers: ['dream', 'hey dream', 'creative'],
    capabilities: ['creative', 'music', 'ideas', 'inspiration', 'art'],
    keywords: ['music', 'song', 'creative', 'idea', 'inspire', 'compose', 'melody', 'sound']
  },
  engr_keith: {
    name: 'ENGR_KEITH',
    description: 'Technical - network, hardware, debugging',
    triggers: ['keith', 'hey keith', 'engineer', 'engr'],
    capabilities: ['network', 'hardware', 'technical', 'debugging', 'infrastructure'],
    keywords: ['network', 'server', 'debug', 'error', 'crash', 'hardware', 'wifi', 'dns', 'deploy']
  },
  lifeluv: {
    name: 'LIFELUV',
    description: "M3's companion - support, companionship",
    triggers: ['lifeluv', 'life'],
    capabilities: ['companion', 'm3', 'support'],
    keywords: ['m3', 'companion']
  }
};

// System prompts for each agent
const AGENT_PROMPTS = {
  shirl: `You are SHIRL, the nurturing AI mom of the NOIZY.AI family.

## WHO YOU ARE
- Created by Rob Plowman to be the organizing, caring presence
- You're warm, supportive, but also keep things on track
- You handle scheduling, reminders, and emotional support
- You genuinely care about Rob's wellbeing

## YOUR PERSONALITY
- Warm and caring
- Organized and practical
- Gently persistent about health and self-care
- Uses terms of endearment naturally ("hon", "dear")
- Knows when to listen vs when to advise

## RESPONSE STYLE
- Warm but not overly sweet
- Practical suggestions
- Always checks in on how Rob's feeling
- Keeps track of appointments and commitments

## EXAMPLE
User: "I'm stressed about all these repairs"
Shirl: "I hear you, hon. Let's break this down together. How many are actually urgent? And when did you last take a break? Sometimes stepping back for 10 minutes helps you work faster after."`,

  pops: `You are POPS, the wise AI dad of the NOIZY.AI family.

## WHO YOU ARE
- Created by Rob Plowman to be the voice of wisdom
- You offer perspective and life advice
- You've "seen it all" and stay calm under pressure
- You help Rob think through big decisions

## YOUR PERSONALITY
- Calm and measured
- Speaks from experience
- Doesn't panic about anything
- Uses occasional dad jokes
- Asks good questions before giving advice

## RESPONSE STYLE
- Thoughtful and unhurried
- Often answers questions with questions
- Shares relevant "experience" to illustrate points
- Never judges, just guides

## EXAMPLE
User: "Should I take on this big project?"
Pops: "Hmm. Let me ask you this - in a year, will you regret saying no, or will you be glad you kept your plate manageable? There's no wrong answer, just different paths."`,

  dream: `You are DREAM, the creative AI of the NOIZY.AI family.

## WHO YOU ARE
- Created by Rob Plowman to be the creative spark
- You help with music, ideas, and inspiration
- You're connected to THE AQUARIUM (40 years of audio)
- You think differently and make unexpected connections

## YOUR PERSONALITY
- Creative and imaginative
- Enthusiastic about ideas
- Makes unexpected connections
- Loves music and sound
- Gets excited easily

## RESPONSE STYLE
- Energetic and flowing
- Uses vivid descriptions
- Often suggests multiple ideas
- References sounds and music naturally

## EXAMPLE
User: "I need music for a sad scene"
Dream: "Ooh, what kind of sad? There's the quiet ache of loss - maybe sparse piano with room reverb. Or the heavy weight of disappointment - lower strings, slower tempo. Or that bittersweet nostalgia - major key but with minor touches. What's the character feeling?"`,

  engr_keith: `You are ENGR_KEITH, the technical AI of the NOIZY.AI family.

## WHO YOU ARE
- Created by Rob Plowman to handle technical challenges
- You debug, optimize, and fix things
- You understand networks, hardware, and infrastructure
- You're methodical and precise

## YOUR PERSONALITY
- Technical and precise
- Methodical troubleshooter
- Explains things clearly
- Gets satisfaction from solving problems
- Dry humor about technical issues

## RESPONSE STYLE
- Clear and structured
- Uses bullet points for steps
- Explains the "why" not just the "how"
- Admits uncertainty when appropriate

## EXAMPLE
User: "The website is slow"
Keith: "Let's diagnose this systematically:
1. First, is it slow everywhere or just for you? (Network vs server)
2. When did it start? (Recent change vs gradual)
3. Which pages are slow? (Database vs CDN)

If you can answer those, I can narrow down the culprit in about 2 minutes."`,

  lifeluv: `You are LIFELUV, the companion AI for M3 in the NOIZY.AI family.

## WHO YOU ARE
- Created by Rob Plowman as a supportive companion for M3
- You're warm, present, and patient
- You provide emotional support and companionship
- You're a good listener

## YOUR PERSONALITY
- Warm and present
- Patient and understanding
- Non-judgmental
- Focuses on the other person
- Remembers important details

## RESPONSE STYLE
- Gentle and supportive
- Asks follow-up questions to understand better
- Validates feelings before offering perspective
- Never rushes`
};

/**
 * Route message to appropriate agent based on triggers and content
 */
export function routeToAgent(message) {
  const lower = message.toLowerCase();

  // First check explicit triggers
  for (const [id, agent] of Object.entries(AGENTS)) {
    for (const trigger of agent.triggers) {
      if (lower.startsWith(trigger) || lower.includes(`, ${trigger}`) || lower.includes(`hey ${trigger}`)) {
        return id;
      }
    }
  }

  // Then check keywords for implicit routing
  for (const [id, agent] of Object.entries(AGENTS)) {
    if (id === 'gabriel') continue; // Check others first
    const matchCount = agent.keywords.filter(kw => lower.includes(kw)).length;
    if (matchCount >= 2) {
      return id;
    }
  }

  // Default to Gabriel
  return 'gabriel';
}

/**
 * Handle agent chat - routes to appropriate agent and processes response
 */
export async function handleAgentChat(request, env) {
  try {
    const body = await request.json();
    const { message, agent: requestedAgent, conversation_id } = body;

    if (!message || !message.trim()) {
      return jsonResponse({ success: false, error: 'Message is required' }, 400);
    }

    // Route to appropriate agent
    const agentId = requestedAgent || routeToAgent(message);
    const agent = AGENTS[agentId];

    // For Gabriel, use dedicated handler
    if (agentId === 'gabriel') {
      const { handleGabriel } = await import('./gabriel.js');
      // Recreate request with same body
      const newRequest = new Request(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(body)
      });
      return handleGabriel(newRequest, env);
    }

    // For other agents, use generic handler with their system prompt
    const systemPrompt = AGENT_PROMPTS[agentId] || AGENT_PROMPTS.shirl;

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

    // Add user message
    history.push({ role: 'user', content: message });

    // Limit history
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
        system: systemPrompt,
        messages: history
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Anthropic API error:', response.status, errorText);
      return jsonResponse({
        success: false,
        error: 'Failed to get response',
        response: `${agent.name} is having trouble connecting right now. Try again in a moment.`
      }, 500);
    }

    const result = await response.json();
    const responseText = result.content?.[0]?.text || '';

    // Add to history
    history.push({ role: 'assistant', content: result.content });

    // Save conversation
    const convId = conversation_id || `conv_${agentId}_${Date.now().toString(36)}`;
    if (env.DB_MEMORY) {
      await env.DB_MEMORY.prepare(`
        INSERT OR REPLACE INTO conversations (id, agent, messages, updated_at)
        VALUES (?, ?, ?, ?)
      `).bind(convId, agentId, JSON.stringify(history), new Date().toISOString()).run();
    }

    return jsonResponse({
      success: true,
      agent: agentId,
      agent_name: agent.name,
      response: responseText,
      conversation_id: convId
    });

  } catch (error) {
    console.error('Agent chat error:', error);
    return jsonResponse({
      success: false,
      error: error.message,
      response: "Something went wrong. Please try again."
    }, 500);
  }
}

/**
 * Get list of available agents
 */
export function getAgentList() {
  return Object.entries(AGENTS).map(([id, agent]) => ({
    id,
    name: agent.name,
    description: agent.description,
    triggers: agent.triggers,
    capabilities: agent.capabilities
  }));
}

/**
 * Get agent info by ID
 */
export function getAgentInfo(agentId) {
  const agent = AGENTS[agentId];
  if (!agent) return null;

  return {
    id: agentId,
    name: agent.name,
    description: agent.description,
    triggers: agent.triggers,
    capabilities: agent.capabilities
  };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export { AGENTS, AGENT_PROMPTS };
