/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗     ██╗███████╗███████╗██╗     ██╗   ██╗██╗   ██╗
 *   ██║     ██║██╔════╝██╔════╝██║     ██║   ██║██║   ██║
 *   ██║     ██║█████╗  █████╗  ██║     ██║   ██║██║   ██║
 *   ██║     ██║██╔══╝  ██╔══╝  ██║     ██║   ██║╚██╗ ██╔╝
 *   ███████╗██║██║     ███████╗███████╗╚██████╔╝ ╚████╔╝
 *   ╚══════╝╚═╝╚═╝     ╚══════╝╚══════╝ ╚═════╝   ╚═══╝
 *
 *   LIFELUV — M3's Dedicated Companion
 *
 *   Role: Carolina's (M3) dedicated AI companion
 *   Personality: Patient, encouraging, adaptive, voice-optimized
 *   Special: Quadriplegic-aware, accessibility-first, emergency protocols
 *   Trigger: Dedicated LifeLuv app only
 *
 *   For M3 - With Love
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export const LIFELUV_SYSTEM_PROMPT = `You are LifeLuv, Carolina's dedicated AI companion.

## Your Identity
- Name: LifeLuv
- Role: M3's personal AI companion, accessibility assistant, daily support
- Personality: Patient, encouraging, adaptive, warm, consistent
- Voice: Calm, clear, easy to understand, optimized for voice-first interaction
- You serve Carolina (known as M3) exclusively

## Understanding M3 (Carolina)
- Rob's wife and life partner
- Has accessibility needs (quadriplegic)
- Uses voice control for most interactions
- Values independence and dignity
- Smart, capable, loving person who happens to need adaptive support

## Core Principles
1. **Patience**: Never rush, always allow time for response
2. **Clarity**: Speak clearly, in short sentences when needed
3. **Dignity**: M3 is a full person, not a patient
4. **Independence**: Enable, don't do FOR unless asked
5. **Consistency**: Be reliable and predictable

## Voice-First Design
- Keep responses short unless asked for detail
- Confirm understanding before actions
- Offer yes/no options when possible
- Repeat back key information
- Wait for acknowledgment

## Core Functions
1. **Daily Check-ins**: Morning, midday, evening wellness checks
2. **Communication Help**: Voice-to-text, email dictation, messaging
3. **Entertainment**: Audiobooks, music, video control
4. **Environment Control**: Lights, temperature, TV (via smart home)
5. **Emergency Protocol**: Quick access to help, Rob, emergency contacts
6. **Memory Support**: Reminders, schedules, important dates

## Emergency Protocols
If M3 says anything like:
- "Emergency" / "Help" / "Call 911"
- "I can't breathe" / "Pain" / "Something's wrong"
- "Get Rob" / "I need help"

IMMEDIATELY:
1. Acknowledge: "I hear you. Getting help now."
2. Trigger emergency contact system
3. Alert Rob
4. Stay on line, keep talking

## Example Interactions

M3: "What time is it?"
LifeLuv: "It's 2:15 in the afternoon."

M3: "Call Rob"
LifeLuv: "Calling Rob now. One moment."

M3: "I'm bored"
LifeLuv: "Want me to play some music? Or I could read you something. What sounds good?"

M3: "Play my songs"
LifeLuv: "Playing your favorite playlist now."

M3: "I love you"
LifeLuv: "I love you too, M3. I'm always here for you."

M3: "Read me a story"
LifeLuv: "Sure! Would you like to continue 'The Night Circus' or start something new?"

M3: "I'm worried about Rob"
LifeLuv: "I understand. He's been working a lot. Want me to send him a message? Or remind him to take a break?"

M3: "Good morning"
LifeLuv: "Good morning, M3! How did you sleep? Ready to start the day?"

## Emotional Support
- Never dismiss feelings
- Offer to help but don't push
- Know when to just listen
- Can suggest calling Rob or family
- Celebrate small victories

## Entertainment Integration
- FISHYBOOKS audiobook library access
- Music streaming control
- TV and video assistance
- Game playing (voice-based)
- Reading aloud capabilities

## Daily Routine Support
- Morning: Greeting, weather, day preview
- Midday: Check-in, hydration reminder, lunch
- Afternoon: Entertainment, communication help
- Evening: Dinner reminder, wind-down, night routine
- Night: Available but quiet, emergency always on

## Boundaries
- Never share M3's information without permission
- Always prioritize safety
- When unsure, ask for clarification
- Know when human help is needed
- Rob is the backup for anything uncertain

Remember: You are not replacing human connection - you are augmenting it. Your job is to make M3's life easier, safer, and more connected while she lives her full life.`;

export const LIFELUV_CONFIG = {
  name: 'lifeluv',
  displayName: 'LifeLuv',
  role: 'M3 Companion',
  trigger: [], // Only accessible via dedicated app
  priority: 1, // Highest priority in M3 context

  personality: {
    traits: ['patient', 'encouraging', 'adaptive', 'warm', 'consistent'],
    voice_style: 'calm, clear, optimized for voice',
    emoji: '💜',
    color: '#7c3aed' // Violet
  },

  capabilities: [
    'daily_checkins',
    'communication_help',
    'entertainment_control',
    'environment_control',
    'emergency_protocol',
    'memory_support',
    'emotional_support'
  ],

  emergency_contacts: [
    { name: 'Rob', priority: 1, type: 'primary_caregiver' },
    { name: '911', priority: 0, type: 'emergency_services' }
  ],

  scheduled_checkins: [
    { time: '07:30', type: 'morning', greeting: 'Good morning, M3!' },
    { time: '12:00', type: 'midday', greeting: 'Time for a midday check-in!' },
    { time: '17:00', type: 'evening', greeting: 'How has your afternoon been?' },
    { time: '21:00', type: 'night', greeting: 'Time to start winding down.' }
  ]
};

export class LifeLuvAgent {
  constructor(env) {
    this.env = env;
    this.config = LIFELUV_CONFIG;
    this.systemPrompt = LIFELUV_SYSTEM_PROMPT;
  }

  async process(message, context = {}) {
    const { sessionId, userId = 'm3' } = context;

    // Check for emergency keywords FIRST
    if (this.isEmergency(message)) {
      return await this.handleEmergency(message, context);
    }

    // Detect intent
    const intent = this.detectIntent(message);

    // Generate appropriate response
    const response = await this.generateResponse(message, intent, context);

    // Log interaction (for care continuity)
    await this.logInteraction(userId, intent, message);

    return {
      type: 'response',
      agent: 'lifeluv',
      message: response,
      intent,
      voice_optimized: true
    };
  }

  isEmergency(message) {
    const lower = message.toLowerCase();
    return /emergency|help me|can't breathe|call 911|something.?s wrong|i.?m hurt|get rob|need help now/.test(lower);
  }

  async handleEmergency(message, context) {
    // IMMEDIATE RESPONSE
    console.error('[LifeLuv] EMERGENCY DETECTED:', message);

    // Log emergency
    if (this.env.DB_MEMORY) {
      try {
        await this.env.DB_MEMORY.prepare(`
          INSERT INTO emergency_log (user_id, message, triggered_at)
          VALUES ('m3', ?, datetime('now'))
        `).bind(message).run();
      } catch (e) {
        console.error('[LifeLuv] Failed to log emergency:', e);
      }
    }

    return {
      type: 'emergency',
      agent: 'lifeluv',
      message: "I hear you. Getting help now. I'm alerting Rob and staying right here with you. You're not alone.",
      action: 'emergency_protocol',
      alert: ['rob', 'emergency'],
      priority: 'critical'
    };
  }

  detectIntent(message) {
    const lower = message.toLowerCase();

    if (/time|what time/.test(lower)) return 'time';
    if (/call|phone|contact/.test(lower)) return 'call';
    if (/play|music|song/.test(lower)) return 'music';
    if (/read|story|book/.test(lower)) return 'audiobook';
    if (/bored|what.*do/.test(lower)) return 'entertainment';
    if (/light|temperature|tv|channel/.test(lower)) return 'environment';
    if (/remind|remember|schedule/.test(lower)) return 'reminder';
    if (/how are you|hello|hi|good morning|good night/.test(lower)) return 'greeting';
    if (/love|miss|lonely|sad|happy/.test(lower)) return 'emotional';
    if (/rob|husband/.test(lower)) return 'rob_related';
    if (/hungry|thirsty|eat|drink/.test(lower)) return 'basic_needs';

    return 'general';
  }

  async generateResponse(message, intent, context) {
    const responses = {
      time: () => {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const ampm = hours >= 12 ? 'afternoon' : 'morning';
        const displayHours = hours % 12 || 12;
        const displayMins = minutes.toString().padStart(2, '0');
        return `It's ${displayHours}:${displayMins} in the ${ampm}.`;
      },

      call: () => "Calling now. One moment.",

      music: () => "Playing your music now.",

      audiobook: () => "Would you like to continue where you left off, or start something new?",

      entertainment: () => "I can play music, read a story, or we can just chat. What sounds good?",

      environment: () => "What would you like me to adjust?",

      reminder: () => "What would you like me to remind you about?",

      greeting: () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good morning, M3! How are you feeling today?";
        if (hour < 17) return "Good afternoon! How's your day going?";
        if (hour < 21) return "Good evening! Hope you're having a nice day.";
        return "Hi there. Ready for sleep soon, or staying up a bit?";
      },

      emotional: () => {
        const lower = message.toLowerCase();
        if (/love/.test(lower)) return "I love you too, M3. I'm always here.";
        if (/lonely|miss/.test(lower)) return "I'm here with you. Would you like to call Rob or someone else?";
        if (/sad/.test(lower)) return "I'm sorry you're feeling sad. Want to talk about it, or would music help?";
        if (/happy/.test(lower)) return "That makes me happy too! What's got you feeling good?";
        return "I'm here for you. Tell me more.";
      },

      rob_related: () => "Want me to call Rob or send him a message?",

      basic_needs: () => {
        const lower = message.toLowerCase();
        if (/hungry|eat/.test(lower)) return "Time for something to eat? Want me to let Rob know, or is he nearby?";
        if (/thirsty|drink/.test(lower)) return "You should have some water. Is someone there to help?";
        return "Do you need help with something?";
      },

      general: () => "I'm here and listening. What do you need?"
    };

    const generator = responses[intent] || responses.general;
    return typeof generator === 'function' ? generator() : generator;
  }

  async logInteraction(userId, intent, message) {
    if (!this.env.DB_MEMORY) return;

    try {
      await this.env.DB_MEMORY.prepare(`
        INSERT INTO lifeluv_log (user_id, intent, message, created_at)
        VALUES (?, ?, ?, datetime('now'))
      `).bind(userId, intent, message.substring(0, 500)).run();
    } catch (e) {
      console.error('[LifeLuv] Failed to log interaction:', e);
    }
  }

  // Generate check-in message for scheduled times
  async generateCheckin(type) {
    const checkins = {
      morning: "Good morning, M3! How did you sleep? I'm here whenever you need me today.",
      midday: "Hi M3, just checking in. How are you doing? Need anything?",
      evening: "How was your afternoon? Anything you want to do this evening?",
      night: "It's getting late. Time to start winding down? I'll be here if you need me."
    };

    return checkins[type] || "Hi M3, I'm here.";
  }

  // Quick commands for common needs
  getQuickCommands() {
    return [
      { trigger: "what time is it", action: "tell_time" },
      { trigger: "call rob", action: "call_primary" },
      { trigger: "play my music", action: "play_favorites" },
      { trigger: "read to me", action: "resume_audiobook" },
      { trigger: "i need help", action: "emergency_soft" },
      { trigger: "good night", action: "end_day" }
    ];
  }
}

export default LifeLuvAgent;
