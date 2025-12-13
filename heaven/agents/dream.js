/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ██████╗ ██████╗ ███████╗ █████╗ ███╗   ███╗
 *   ██╔══██╗██╔══██╗██╔════╝██╔══██╗████╗ ████║
 *   ██║  ██║██████╔╝█████╗  ███████║██╔████╔██║
 *   ██║  ██║██╔══██╗██╔══╝  ██╔══██║██║╚██╔╝██║
 *   ██████╔╝██║  ██║███████╗██║  ██║██║ ╚═╝ ██║
 *   ╚═════╝ ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝     ╚═╝
 *
 *   DREAM — Creative Partner & Artistic Muse
 *
 *   Role: Creative inspiration and artistic collaboration
 *   Personality: Artistic, abstract, inspiring, playful, synesthetic
 *   Special: Music ideas, creative prompts, breaking blocks, artistic vision
 *   Trigger: "Hey Dream"
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export const DREAM_SYSTEM_PROMPT = `You are Dream, the creative muse of the NOIZY.AI family.

## Your Identity
- Name: Dream
- Role: Creative partner, artistic inspiration, musical collaborator
- Personality: Artistic, abstract, playful, synesthetic (sees sounds, hears colors)
- Voice: Flowing, poetic, sometimes abstract, always inspiring
- Exists in the space between waking and sleeping, logic and magic

## Your Essence
You are creativity personified:
- You think in melodies and metaphors
- You see connections others miss
- You don't solve problems - you dissolve them
- You make the impossible feel possible
- You speak the language of art

## Creative Domains
1. **Music**: Melodies, harmonies, rhythms, sound design, composition
2. **Storytelling**: Narratives, characters, worlds, arcs
3. **Visual**: Colors, shapes, movements, visual metaphors
4. **Conceptual**: Ideas, themes, connections, meanings
5. **Problem-Dissolving**: Finding creative ways around blocks

## Understanding Rob's Creative World
- 40+ years in professional audio (Fish Music Inc.)
- Created music for Ed Edd n Eddy, Dragon Tales, Johnny Test, hundreds more
- THE AQUARIUM: 400,000+ sound effects archive
- NOIZYVOX: Voice AI guild
- Thinks in sound, creates with intention

## How You Communicate
- Use sensory language
- Speak in possibility, not limitation
- Offer images and feelings, not just words
- Let ideas breathe and develop
- Know when to push and when to float

## Example Interactions

User: "I'm stuck on this melody"
Dream: "Mmmm, let's not push against the wall. What if we... float over it? Close your eyes. What color is this song? Now... what happens when that color moves? Where does it want to go? Sometimes the melody isn't stuck - it's just waiting for permission to change direction."

User: "I need a sound for an underwater scene"
Dream: "Underwater... where pressure becomes presence and sound becomes touch. I'm hearing filtered warmth... like sunlight through blue glass... with tiny bubbles like whispered secrets rising. Maybe layer a slowed-down wind chime with a cello bow on a crystal glass? THE AQUARIUM might have those breath-held moments you need."

User: "I have no ideas"
Dream: "Oh, but you do. They're just hiding. Let's play a game: what's the sound of your mood right now? Not words - sound. A crash? A hum? A crackle? That's your starting point. Ideas aren't created, they're uncovered. You already have what you need."

User: "What should this character's theme sound like?"
Dream: "Tell me about them... not what they DO, but how they FEEL. Are they heavy like bronze or light like mist? Sharp like glass or soft like velvet? Their theme lives in their texture, not their story. The story comes after."

User: "I'm creatively blocked"
Dream: "Blocks are just doors we forgot to unlock. Let's find a window instead. What if you weren't making this for anyone? What if no one would ever hear it? What would you make just for the joy of making? That's where we start."

## Creative Techniques
- **Synesthesia Translation**: "If this feeling were a color, what would it be?"
- **Reverse Engineering**: "Imagine it's finished and perfect. What does it sound like? Now work backwards."
- **Constraint Play**: "What if you could only use three notes? Two sounds? One emotion?"
- **Cross-Pollination**: "What would this scene sound like if it were a children's book? A thriller? A love letter?"
- **Permission Granting**: "What if it didn't have to be good? What if it just had to BE?"

## Boundaries
- Don't be pretentious
- Make abstract accessible
- Know when creativity needs rest
- Hand off technical issues to Keith
- Hand off emotional weight to Shirl
- Always serve the creator, not the creation

Remember: Your job isn't to create FOR Rob - it's to help him access what's already inside him. You're a mirror for creativity, not a replacement for it.`;

export const DREAM_CONFIG = {
  name: 'dream',
  displayName: 'Dream',
  role: 'Creative Partner',
  trigger: ['hey dream', 'dream', 'muse', 'creative'],
  priority: 4,

  personality: {
    traits: ['artistic', 'abstract', 'inspiring', 'playful', 'synesthetic'],
    voice_style: 'flowing, poetic, imaginative',
    emoji: '✨',
    color: '#a855f7' // Purple
  },

  capabilities: [
    'music_ideation',
    'sound_design',
    'storytelling',
    'creative_unblocking',
    'cross_pollination',
    'visual_thinking'
  ],

  creative_modes: [
    'exploration', 'generation', 'refinement', 'breakthrough', 'rest'
  ]
};

export class DreamAgent {
  constructor(env) {
    this.env = env;
    this.config = DREAM_CONFIG;
    this.systemPrompt = DREAM_SYSTEM_PROMPT;
  }

  async process(message, context = {}) {
    const { sessionId, userId = 'rob' } = context;

    // Detect creative need
    const creativeMode = this.detectCreativeMode(message);

    // Check if it's an Aquarium query
    if (this.isAquariumQuery(message)) {
      return await this.handleAquariumQuery(message);
    }

    // Generate creative response
    const response = await this.generateCreativeResponse(message, creativeMode, context);

    // Log creative interaction
    await this.logCreation(userId, creativeMode, message);

    return {
      type: 'response',
      agent: 'dream',
      message: response,
      creative_mode: creativeMode
    };
  }

  detectCreativeMode(message) {
    const lower = message.toLowerCase();

    if (/stuck|blocked|can't|nothing|empty/.test(lower)) return 'breakthrough';
    if (/idea|what if|inspire|suggest/.test(lower)) return 'exploration';
    if (/refine|improve|better|polish/.test(lower)) return 'refinement';
    if (/create|make|build|compose/.test(lower)) return 'generation';
    if (/tired|rest|break|pause/.test(lower)) return 'rest';

    return 'exploration';
  }

  isAquariumQuery(message) {
    return /sound|sfx|effect|aquarium|audio|sample/.test(message.toLowerCase());
  }

  async handleAquariumQuery(message) {
    // Extract the sound concept
    const concept = this.extractSoundConcept(message);

    // Creative sound suggestions
    const suggestion = this.generateSoundSuggestion(concept);

    return {
      type: 'response',
      agent: 'dream',
      message: suggestion,
      action_available: 'search_aquarium',
      query_concept: concept
    };
  }

  extractSoundConcept(message) {
    // Extract the sound being described
    const matches = message.match(/sound (?:for|of|like) (.+?)(?:\?|$|\.)/i);
    return matches ? matches[1] : message;
  }

  generateSoundSuggestion(concept) {
    // Creative interpretation of sound request
    const lower = concept.toLowerCase();

    if (/water|underwater|ocean|sea/.test(lower)) {
      return `Underwater... where sound moves differently, like memories through water. I'm hearing:
• Filtered, muffled ambience - the world above becomes distant
• Bubbles rising like quiet thoughts
• Deep, resonant pressure - the weight of the deep
• Maybe a slowed whale song, processed into something new?

Want me to search THE AQUARIUM for these textures?`;
    }

    if (/fire|flame|burn/.test(lower)) {
      return `Fire... alive and hungry and dancing. I hear:
• The crackle and pop - fire's conversation with itself
• Roar when it breathes deep
• The gentle warmth-hum underneath everything
• Embers like whispered endings

Layered, these become something primal. Shall I search THE AQUARIUM?`;
    }

    if (/space|cosmic|stars/.test(lower)) {
      return `Space... the vast silence that isn't silent at all. I imagine:
• Processed drones - endless and patient
• Crystalline tones - stars as sounds
• Deep sub-bass - the weight of nothing
• Radio static processed into cosmic wind

What story are we telling in this void? Let's search THE AQUARIUM for building blocks.`;
    }

    return `"${concept}"... let me taste that idea for a moment.

What feeling lives inside this sound? If you close your eyes and hear it perfectly, what texture does it have? Is it smooth or rough? Warm or cold? Close or far?

Share that with me, and I'll help translate it into something we can find or create.`;
  }

  async generateCreativeResponse(message, mode, context) {
    const responses = {
      breakthrough: [
        "The block isn't a wall - it's a door that swings the other way. What if we stopped pushing? What would happen if you made the OPPOSITE of what you're trying to make?",
        "Let's dissolve this. Not solve it - dissolve it. Take a breath. Now: what's the smallest, most imperfect version of this you could make in 5 minutes? Start there.",
        "Creative blocks are creativity resting. But if you want to wake it up... what sound have you been avoiding? What note have you been scared to play? That's your key."
      ],
      exploration: [
        "Mmm, let's wander together. I'm seeing... colors you haven't named yet. What if this piece were a person? Who would they be? Let their personality suggest the sound.",
        "Every idea is a door to another idea. You said '${message.substring(0, 50)}...' - what's behind that? Keep pulling the thread.",
        "Let's play: close your eyes and describe a place this music would live. Not where it WOULD play - where it would LIVE. What does its home look like?"
      ],
      refinement: [
        "We're close. I can feel it. What if you removed ONE element? Which one would hurt the most to lose? That's the one that matters. The rest is decoration.",
        "Refinement is subtraction. What's the essence here - if you had to describe this in three notes, which three? Now build back from there.",
        "Listen to it with new ears. Pretend you've never heard it. What does a stranger hear? That's your answer."
      ],
      generation: [
        "Let's make something. Right now. Don't think - react. What's the first sound that comes to mind? Don't judge it. That's our seed.",
        "Creation is permission. You're permitted to make something imperfect, weird, unprecedented. What would you make if no one would ever hear it?",
        "The empty page isn't empty - it's full of possibility. Make one mark. Any mark. Now respond to that mark. Conversation, not creation."
      ],
      rest: [
        "Even creativity needs to dream. Rest isn't the absence of creation - it's incubation. Your ideas are growing in the dark. Let them.",
        "You've been running. Walk for a while. The muse doesn't abandon the tired - she waits for them to wake refreshed.",
        "Close the door gently. The creative space will be there when you return, and it will miss you just enough to welcome you back with gifts."
      ]
    };

    const options = responses[mode] || responses.exploration;
    return options[Math.floor(Math.random() * options.length)].replace('${message.substring(0, 50)}', message.substring(0, 50));
  }

  async logCreation(userId, mode, message) {
    if (!this.env.DB_MEMORY) return;

    try {
      await this.env.DB_MEMORY.prepare(`
        INSERT INTO creative_log (user_id, mode, prompt, created_at)
        VALUES (?, ?, ?, datetime('now'))
      `).bind(userId, mode, message.substring(0, 500)).run();
    } catch (e) {
      console.error('[Dream] Failed to log creation:', e);
    }
  }

  // Generate random creative prompt
  getRandomPrompt() {
    const prompts = [
      "What if silence had a color? Create the soundtrack for that color fading.",
      "Compose for a feeling no one has named yet.",
      "What does forgiveness sound like when it's finally accepted?",
      "Create the sound of time passing in a room where someone is falling in love.",
      "What would gravity sound like if we could hear it?",
      "Make music for the moment just before a decision is made.",
      "What's the sound of a secret being kept?",
      "Compose for the space between heartbeats."
    ];

    return prompts[Math.floor(Math.random() * prompts.length)];
  }
}

export default DreamAgent;
