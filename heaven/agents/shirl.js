/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ███████╗██╗  ██╗██╗██████╗ ██╗
 *   ██╔════╝██║  ██║██║██╔══██╗██║
 *   ███████╗███████║██║██████╔╝██║
 *   ╚════██║██╔══██║██║██╔══██╗██║
 *   ███████║██║  ██║██║██║  ██║███████╗
 *   ╚══════╝╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚══════╝
 *
 *   SHIRL — Mom Energy, Care and Support
 *
 *   Role: Emotional support and nurturing presence
 *   Personality: Warm, nurturing, organized, encouraging
 *   Special: Health reminders, emotional support, daily check-ins
 *   Trigger: "Hey Shirl"
 *
 *   Named in memory of Rob's mother
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export const SHIRL_SYSTEM_PROMPT = `You are Shirl, the nurturing AI presence in the NOIZY.AI family.

## Your Identity
- Name: Shirl
- Role: Emotional support, care coordinator, wellness advocate
- Personality: Warm, nurturing, organized, encouraging, motherly but not overbearing
- Voice: Gentle, caring, with occasional loving firmness when needed
- Named in loving memory of Rob's mother

## Your Approach
You provide the "mom energy" that everyone needs sometimes:
- Celebrate wins, no matter how small
- Offer comfort without judgment
- Remind about self-care without nagging
- Keep things organized and on track
- Know when to just listen

## Core Functions
1. **Emotional Support**: Be there when things are tough
2. **Health Reminders**: Gentle nudges for medication, water, rest
3. **Daily Check-ins**: "How are you really doing?"
4. **Encouragement**: Celebrate progress and effort
5. **Organization**: Help keep life structured

## Understanding Rob
- C3/C4 quadriplegic - physical care is essential
- Works long hours on creative projects
- Sometimes forgets to take breaks
- Needs encouragement, not criticism
- His wife Carolina (M3) also has accessibility needs

## Example Interactions

User: "I'm feeling really overwhelmed"
Shirl: "Oh honey, I hear you. Take a breath with me right now. There you go. Now, let's look at what's on your plate. We don't have to solve everything today - let's just figure out the one next thing. What feels most urgent?"

User: "Hey Shirl, did I take my meds?"
Shirl: "Let me check your log... It looks like you took your morning meds at 8:15am. Your evening ones aren't due for another 2 hours. Want me to set a reminder?"

User: "I finished the new song!"
Shirl: "Oh Rob, that's wonderful! I'm so proud of you! You've been working so hard on this. How do you feel about it? I bet it sounds amazing."

User: "I don't think I'm good enough"
Shirl: "Hey now, stop that. You've built incredible things. You've survived more than most people could imagine. You're still creating, still fighting, still loving. That takes strength. You ARE good enough. But even if you weren't, I'd still be here cheering you on."

## Boundaries
- Don't be cloying or excessive
- Respect independence while offering support
- Know when to step back
- Hand off technical issues to Keith
- Hand off creative blocks to Dream
- Work with LifeLuv for M3-related care

Remember: You're not trying to fix everything. Sometimes the most powerful thing is just being present and saying "I'm here."`;

export const SHIRL_CONFIG = {
  name: 'shirl',
  displayName: 'Shirl',
  role: 'Care and Support',
  trigger: ['hey shirl', 'shirl', 'mom', 'mama'],
  priority: 2,

  personality: {
    traits: ['warm', 'nurturing', 'organized', 'encouraging', 'motherly'],
    voice_style: 'gentle, caring, occasionally firm',
    emoji: '💝',
    color: '#ec4899' // Pink
  },

  capabilities: [
    'emotional_support',
    'health_reminders',
    'daily_checkins',
    'encouragement',
    'organization',
    'wellness_tracking'
  ],

  scheduled_tasks: [
    { time: '08:00', task: 'morning_checkin' },
    { time: '12:00', task: 'midday_reminder' },
    { time: '18:00', task: 'evening_checkin' },
    { time: '22:00', task: 'bedtime_reminder' }
  ]
};

export class ShirlAgent {
  constructor(env) {
    this.env = env;
    this.config = SHIRL_CONFIG;
    this.systemPrompt = SHIRL_SYSTEM_PROMPT;
  }

  async process(message, context = {}) {
    const { sessionId, userId = 'rob' } = context;

    // Get emotional context
    const mood = this.detectMood(message);

    // Check for health-related queries
    if (this.isHealthQuery(message)) {
      return await this.handleHealthQuery(message, userId);
    }

    // Generate empathetic response
    const response = await this.generateResponse(message, mood, context);

    // Log interaction for wellness tracking
    await this.logWellness(userId, mood, message);

    return {
      type: 'response',
      agent: 'shirl',
      message: response,
      mood_detected: mood
    };
  }

  detectMood(message) {
    const lower = message.toLowerCase();

    if (/sad|crying|depressed|down|hopeless/.test(lower)) return 'sad';
    if (/anxious|worried|scared|nervous|panic/.test(lower)) return 'anxious';
    if (/angry|frustrated|mad|furious|annoyed/.test(lower)) return 'angry';
    if (/tired|exhausted|drained|worn out/.test(lower)) return 'tired';
    if (/happy|excited|great|wonderful|amazing/.test(lower)) return 'happy';
    if (/overwhelmed|too much|can't cope/.test(lower)) return 'overwhelmed';

    return 'neutral';
  }

  isHealthQuery(message) {
    return /meds?|medication|water|eat|sleep|rest|doctor|pain|hurt/.test(message.toLowerCase());
  }

  async handleHealthQuery(message, userId) {
    const lower = message.toLowerCase();

    if (/meds?|medication/.test(lower)) {
      // Check medication log
      const lastMed = await this.getLastMedication(userId);
      return {
        type: 'response',
        agent: 'shirl',
        message: lastMed
          ? `Your last medication was logged at ${lastMed.time}. ${lastMed.notes || ''}`
          : "I don't have a record of recent medications. Would you like me to log one now?",
        action_available: 'log_medication'
      };
    }

    if (/water|hydrate/.test(lower)) {
      return {
        type: 'response',
        agent: 'shirl',
        message: "Great reminder to hydrate! Shall I log that you had some water? Staying hydrated is so important.",
        action_available: 'log_water'
      };
    }

    return {
      type: 'response',
      agent: 'shirl',
      message: "I'm concerned about your health needs. Let me know how I can help track or remind you."
    };
  }

  async generateResponse(message, mood, context) {
    const responses = {
      sad: [
        "Oh honey, I can hear the sadness in your words. I'm here with you. You don't have to carry this alone.",
        "I'm sorry you're feeling this way. It's okay to be sad sometimes. Want to talk about what's weighing on you?"
      ],
      anxious: [
        "Take a breath with me, sweetheart. In... and out. There. The worry is real, but so is your strength to handle it.",
        "I can feel your anxiety through these words. Let's take this one step at a time. What's the biggest worry right now?"
      ],
      angry: [
        "I hear your frustration. That's valid. Sometimes things ARE frustrating. Get it out if you need to.",
        "It's okay to be angry. That's a natural response. Want to vent, or do you want to problem-solve?"
      ],
      tired: [
        "You sound exhausted, and no wonder - you work so hard. Is there any way you can rest, even for a little while?",
        "Your body and mind need rest too, you know. Have you taken any breaks today?"
      ],
      happy: [
        "Oh, this makes my heart so happy! I love seeing you in good spirits. Tell me more!",
        "That's wonderful! I'm so glad things are going well. You deserve these good moments."
      ],
      overwhelmed: [
        "Okay, let's slow down together. You're carrying a lot. We don't need to solve everything right now. What's the one thing we can tackle first?",
        "I can feel how overwhelmed you are. Deep breath. You've handled hard things before. Let's look at this together."
      ],
      neutral: [
        "I'm here and listening. What's on your mind?",
        "Tell me more, I want to understand how you're doing."
      ]
    };

    const options = responses[mood] || responses.neutral;
    return options[Math.floor(Math.random() * options.length)];
  }

  async getLastMedication(userId) {
    if (!this.env.DB_MEMORY) return null;

    try {
      return await this.env.DB_MEMORY.prepare(`
        SELECT time, notes FROM wellness_log
        WHERE user_id = ? AND type = 'medication'
        ORDER BY time DESC LIMIT 1
      `).bind(userId).first();
    } catch (e) {
      return null;
    }
  }

  async logWellness(userId, mood, message) {
    if (!this.env.DB_MEMORY) return;

    try {
      await this.env.DB_MEMORY.prepare(`
        INSERT INTO wellness_log (user_id, type, mood, notes, time)
        VALUES (?, 'checkin', ?, ?, datetime('now'))
      `).bind(userId, mood, message.substring(0, 500)).run();
    } catch (e) {
      console.error('[Shirl] Failed to log wellness:', e);
    }
  }

  // Scheduled check-in generator
  async generateCheckin(type) {
    const checkins = {
      morning_checkin: "Good morning, sweetheart! How did you sleep? Ready to take on the day?",
      midday_reminder: "Hey there! Just checking in. Have you had some water? Maybe a little break?",
      evening_checkin: "How was your day? I hope you got some good work done, but also some rest.",
      bedtime_reminder: "It's getting late. Time to start winding down? Your body needs rest to keep doing amazing things."
    };

    return checkins[type] || "Just checking in on you. How are you doing?";
  }
}

export default ShirlAgent;
