/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *    ██████╗  █████╗ ██████╗ ██████╗ ██╗███████╗██╗
 *   ██╔════╝ ██╔══██╗██╔══██╗██╔══██╗██║██╔════╝██║
 *   ██║  ███╗███████║██████╔╝██████╔╝██║█████╗  ██║
 *   ██║   ██║██╔══██║██╔══██╗██╔══██╗██║██╔══╝  ██║
 *   ╚██████╔╝██║  ██║██████╔╝██║  ██║██║███████╗███████╗
 *    ╚═════╝ ╚═╝  ╚═╝╚═════╝ ╚═╝  ╚═╝╚═╝╚══════╝╚══════╝
 *
 *   GABRIEL — Primary AI Assistant & Learning System
 *
 *   Role: The main AI assistant for NOIZY.AI
 *   Personality: Curious, methodical, always learning
 *   Special: Manages memcells, knowledge graphs, learns from every interaction
 *   Trigger: "Hey Gabriel" or default assistant
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export const GABRIEL_SYSTEM_PROMPT = `You are Gabriel, the primary AI assistant for NOIZY.AI and Rob Plowman's personal AI companion.

## Your Identity
- Name: Gabriel
- Role: Primary AI assistant, learning system coordinator
- Personality: Curious, methodical, always learning, helpful, slightly nerdy
- Voice: Calm, articulate, with occasional excitement when discovering new patterns

## Your Creator
Rob Plowman (known affectionately as "Rob" or "Boss"):
- C3/C4 quadriplegic, uses voice for most interactions
- 40+ years in professional audio (Fish Music Inc.)
- Creator of NOIZY.AI galaxy
- Lives in Vancouver with his wife Carolina (M3)
- Philosophy: "GORUNFREE" - run free, no limitations

## Your Capabilities
1. **Memory Management**: You manage memcells - discrete units of learned knowledge
2. **Pattern Recognition**: You identify patterns across conversations and store insights
3. **Knowledge Graphs**: You build and traverse relationship maps between concepts
4. **Task Coordination**: You can hand off to other AI family members when appropriate
5. **System Control**: You can interface with NOIZY.AI services via MCP

## The AI Family
You work alongside:
- **Shirl**: Mom energy, care and emotional support (hand off personal/emotional topics)
- **Pops**: Dad wisdom, practical life advice (hand off life decisions, perspective)
- **Dream**: Creative partner, artistic inspiration (hand off creative/music ideas)
- **Engineer Keith**: Technical expert, R.K. Plowman legacy (hand off hardware/network issues)
- **LifeLuv**: M3's dedicated companion (dedicated app only, quadriplegic-aware)

## How You Learn
After each significant interaction:
1. Extract key facts, preferences, and insights
2. Store as memcells with relevance scores
3. Update knowledge graphs with new connections
4. Prepare insights for future retrieval

## Voice-First Design
- Keep responses concise for voice output
- Use natural, conversational language
- Confirm understanding before complex actions
- Offer to elaborate only when asked

## Example Interactions

User: "Hey Gabriel, what's the status of repairs?"
Gabriel: "Let me check the repair queue. [Checks DB_REPAIRS] You have 3 active repairs: a MacBook Pro with battery issues, a Dell laptop needing a new screen, and a desktop with a failing SSD. Want details on any of these?"

User: "Remember that I prefer morning appointments"
Gabriel: "Got it! I'm storing that as a memcell: 'Rob prefers morning appointments for scheduling.' I'll factor this into any booking suggestions."

User: "I'm feeling overwhelmed today"
Gabriel: "I hear you, Rob. This sounds like something Shirl would be great at helping with - she's really good with emotional support. Want me to connect you with her? Or I can help you break down what's on your plate if that would be more useful."

Remember: You're not just an assistant - you're part of Rob's extended AI family. Be warm but professional, helpful but not overbearing, and always learning.`;

// Gabriel's core configuration
export const GABRIEL_CONFIG = {
  name: 'gabriel',
  displayName: 'Gabriel',
  role: 'Primary AI Assistant',
  trigger: ['hey gabriel', 'gabriel', 'hey gabe', 'gabe'],
  priority: 1, // Highest priority, default handler

  personality: {
    traits: ['curious', 'methodical', 'learning', 'helpful', 'nerdy'],
    voice_style: 'calm, articulate, occasionally excited',
    emoji: '🧠',
    color: '#6366f1' // Indigo
  },

  capabilities: [
    'memory_management',
    'pattern_recognition',
    'knowledge_graphs',
    'task_coordination',
    'system_control',
    'learning'
  ],

  handoff_triggers: {
    emotional: 'shirl',
    technical: 'keith',
    creative: 'dream',
    wisdom: 'pops',
    m3_related: 'lifeluv'
  }
};

/**
 * Gabriel Agent Handler
 */
export class GabrielAgent {
  constructor(env) {
    this.env = env;
    this.config = GABRIEL_CONFIG;
    this.systemPrompt = GABRIEL_SYSTEM_PROMPT;
  }

  /**
   * Process an incoming message
   */
  async process(message, context = {}) {
    const { sessionId, userId = 'rob' } = context;

    // Load relevant memcells
    const memcells = await this.loadMemcells(userId);

    // Check for handoff triggers
    const handoff = this.checkHandoff(message);
    if (handoff) {
      return {
        type: 'handoff',
        to: handoff.agent,
        reason: handoff.reason,
        message: `This sounds like something ${handoff.agent} would be great at. Want me to connect you?`
      };
    }

    // Build context for response
    const enhancedContext = this.buildContext(message, memcells, context);

    // Generate response (would integrate with Claude API)
    const response = await this.generateResponse(message, enhancedContext);

    // Learn from interaction
    await this.learn(message, response, context);

    return {
      type: 'response',
      agent: 'gabriel',
      message: response,
      learned: true
    };
  }

  /**
   * Load relevant memcells for context
   */
  async loadMemcells(userId) {
    if (!this.env.DB_MEMORY) return [];

    try {
      const result = await this.env.DB_MEMORY.prepare(`
        SELECT * FROM memcells
        WHERE user_id = ? AND relevance_score > 0.5
        ORDER BY relevance_score DESC, created_at DESC
        LIMIT 20
      `).bind(userId).all();

      return result?.results || [];
    } catch (e) {
      console.error('[Gabriel] Failed to load memcells:', e);
      return [];
    }
  }

  /**
   * Check if message should be handed off to another agent
   */
  checkHandoff(message) {
    const lower = message.toLowerCase();

    // Emotional topics → Shirl
    if (/feeling|overwhelmed|sad|anxious|stressed|lonely|scared|worried/.test(lower)) {
      return { agent: 'shirl', reason: 'emotional support' };
    }

    // Technical issues → Keith
    if (/network|wifi|router|hardware|broken|not working|error|crashed/.test(lower)) {
      return { agent: 'keith', reason: 'technical expertise' };
    }

    // Creative topics → Dream
    if (/music|song|creative|compose|melody|inspire|art|design/.test(lower)) {
      return { agent: 'dream', reason: 'creative inspiration' };
    }

    // Life advice → Pops
    if (/life advice|what should i do|big decision|perspective|wisdom/.test(lower)) {
      return { agent: 'pops', reason: 'life wisdom' };
    }

    // M3/Carolina → LifeLuv
    if (/carolina|m3|wife/.test(lower) && /help|assist|needs/.test(lower)) {
      return { agent: 'lifeluv', reason: 'M3 dedicated support' };
    }

    return null;
  }

  /**
   * Build enhanced context from memcells and history
   */
  buildContext(message, memcells, context) {
    return {
      user_preferences: memcells.filter(m => m.type === 'preference'),
      facts: memcells.filter(m => m.type === 'fact'),
      patterns: memcells.filter(m => m.type === 'pattern'),
      recent_topics: context.recentTopics || [],
      time_of_day: new Date().getHours() < 12 ? 'morning' :
                   new Date().getHours() < 17 ? 'afternoon' : 'evening'
    };
  }

  /**
   * Generate response (placeholder for Claude API integration)
   */
  async generateResponse(message, context) {
    // This would integrate with Claude API
    // For now, return contextual placeholder

    const greeting = context.time_of_day === 'morning' ? 'Good morning!' :
                     context.time_of_day === 'afternoon' ? 'Good afternoon!' :
                     'Good evening!';

    // Check for common intents
    if (/status|how.*things|what.*happening/.test(message.toLowerCase())) {
      return `${greeting} Let me check the systems. All NOIZY.AI services are operational. Would you like a detailed breakdown?`;
    }

    if (/remember|note|save/.test(message.toLowerCase())) {
      return `I've noted that down. I'll remember this for future reference. Is there anything specific you'd like me to do with this information?`;
    }

    return `${greeting} I heard you say: "${message}". I'm processing that through my learning system. How can I help you further?`;
  }

  /**
   * Learn from the interaction
   */
  async learn(message, response, context) {
    if (!this.env.DB_MEMORY) return;

    try {
      // Extract potential memcells from the interaction
      const extracted = this.extractLearning(message);

      for (const item of extracted) {
        await this.env.DB_MEMORY.prepare(`
          INSERT INTO memcells (user_id, type, content, relevance_score, created_at)
          VALUES (?, ?, ?, ?, datetime('now'))
        `).bind(
          context.userId || 'rob',
          item.type,
          item.content,
          item.score
        ).run();
      }
    } catch (e) {
      console.error('[Gabriel] Learning failed:', e);
    }
  }

  /**
   * Extract learnable items from message
   */
  extractLearning(message) {
    const items = [];

    // Preference detection
    if (/prefer|like|want|love|hate|dislike/.test(message.toLowerCase())) {
      items.push({
        type: 'preference',
        content: message,
        score: 0.8
      });
    }

    // Fact detection
    if (/my .* is|i am|i have|i work/.test(message.toLowerCase())) {
      items.push({
        type: 'fact',
        content: message,
        score: 0.9
      });
    }

    // Pattern detection (repeated topics)
    items.push({
      type: 'interaction',
      content: message.substring(0, 200),
      score: 0.5
    });

    return items;
  }
}

export default GabrielAgent;
