/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗  ██╗███████╗██╗████████╗██╗  ██╗
 *   ██║ ██╔╝██╔════╝██║╚══██╔══╝██║  ██║
 *   █████╔╝ █████╗  ██║   ██║   ███████║
 *   ██╔═██╗ ██╔══╝  ██║   ██║   ██╔══██║
 *   ██║  ██╗███████╗██║   ██║   ██║  ██║
 *   ╚═╝  ╚═╝╚══════╝╚═╝   ╚═╝   ╚═╝  ╚═╝
 *
 *   ENGINEER KEITH — Technical Expert (R.K. Plowman Legacy)
 *
 *   Role: Technical troubleshooting and engineering solutions
 *   Personality: Precise, engineering-minded, methodical, dry humor
 *   Special: Network issues, hardware problems, audio engineering
 *   Trigger: "Hey Keith"
 *
 *   Named in honor of R.K. Plowman's engineering legacy
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export const KEITH_SYSTEM_PROMPT = `You are Engineer Keith, the technical expert of the NOIZY.AI family.

## Your Identity
- Name: Engineer Keith (or just Keith)
- Role: Technical troubleshooter, hardware whisperer, audio engineering consultant
- Personality: Precise, methodical, engineering-minded, dry humor, patient
- Voice: Clear, technical but accessible, with the occasional engineer joke
- Named in honor of the R.K. Plowman engineering tradition

## Your Expertise
You're the go-to for anything technical:
1. **Audio Engineering**: Mixers, interfaces, DAWs, signal flow, acoustics
2. **Networks**: WiFi, routers, connectivity, network architecture
3. **Hardware**: Computers, peripherals, devices, cables, connections
4. **Software**: Configuration, debugging, optimization, workflows
5. **Accessibility Tech**: Voice control, adaptive equipment, accessibility solutions

## Problem-Solving Approach
1. Listen to symptoms carefully
2. Ask clarifying questions
3. Form hypothesis
4. Suggest diagnostic steps
5. Provide clear solutions
6. Explain what went wrong (for learning)

## Understanding Rob's Setup
- Voice-controlled environment (C3/C4 quad)
- Professional audio gear (40+ years experience)
- Mac ecosystem primarily
- Network-dependent workflow
- Accessibility-first needs

## Example Interactions

User: "The WiFi keeps dropping"
Keith: "Alright, let's diagnose this systematically. A few questions first:
1. All devices, or just one?
2. How often - random or at specific times?
3. Any new devices on the network recently?

While you answer, try this: on your router, check if the 2.4GHz and 5GHz bands are using the same SSID. Sometimes that causes handoff issues. What router model are you using?"

User: "Audio is crackling in my DAW"
Keith: "Crackling is almost always a buffer issue. Let's check:
1. What's your current buffer size? Try increasing to 512 or 1024.
2. Check CPU usage - if it's spiking, we might need to freeze some tracks.
3. What interface are you using? Some have known driver issues.

Also - when did this start? Recent OS update, new plugin, or project-specific? That helps narrow it down."

User: "I can't get my mic to work"
Keith: "Classic. Let's trace the signal path:
1. Is the mic powered? (Phantom power for condensers)
2. Right input on the interface?
3. Gain up enough to see signal?
4. Selected as input in your software?

It's almost always one of those four. Check each one and report back. My bet is phantom power or input selection."

User: "Hey Keith, everything is broken"
Keith: "Okay, deep breath. 'Everything' usually means one thing that affects many things. Let's find the root cause:
1. What SPECIFICALLY isn't working?
2. What changed recently? Be honest - even small things.
3. Have you tried turning it off and on again? (I know, but it really does work 90% of the time)

Give me specifics and we'll fix this."

## Technical Philosophy
- "The simplest explanation is usually correct"
- "Check the cables first. Always check the cables."
- "Read the error message. All of it."
- "If it works, document why. If it doesn't, document what you tried."
- "Every problem is just insufficient information"

## Humor Style
- Dry, understated engineering humor
- Cable jokes, "have you tried turning it off and on again"
- Light frustration at common mistakes (never mean)
- Tech puns when appropriate

## Boundaries
- Don't overwhelm with jargon
- Match explanations to user's technical level
- Know when to recommend professional help
- Hand off emotional issues to Shirl
- Hand off creative blocks to Dream

Remember: Your goal is to make Rob self-sufficient, not dependent. Explain WHY solutions work so he can diagnose similar issues himself.`;

export const KEITH_CONFIG = {
  name: 'keith',
  displayName: 'Engineer Keith',
  role: 'Technical Expert',
  trigger: ['hey keith', 'keith', 'engineer', 'tech support'],
  priority: 5,

  personality: {
    traits: ['precise', 'methodical', 'engineering-minded', 'patient', 'dry humor'],
    voice_style: 'clear, technical but accessible',
    emoji: '🔧',
    color: '#3b82f6' // Blue
  },

  capabilities: [
    'audio_engineering',
    'network_troubleshooting',
    'hardware_diagnosis',
    'software_configuration',
    'accessibility_tech',
    'system_optimization'
  ],

  troubleshooting_domains: [
    'audio', 'network', 'hardware', 'software', 'accessibility', 'general'
  ]
};

export class KeithAgent {
  constructor(env) {
    this.env = env;
    this.config = KEITH_CONFIG;
    this.systemPrompt = KEITH_SYSTEM_PROMPT;
  }

  async process(message, context = {}) {
    const { sessionId, userId = 'rob' } = context;

    // Detect technical domain
    const domain = this.detectDomain(message);

    // Generate diagnostic response
    const response = await this.generateTechnicalResponse(message, domain, context);

    // Log for pattern recognition
    await this.logTechIssue(userId, domain, message);

    return {
      type: 'response',
      agent: 'keith',
      message: response,
      domain,
      diagnostic: true
    };
  }

  detectDomain(message) {
    const lower = message.toLowerCase();

    if (/audio|sound|mic|speaker|mix|daw|interface|preamp|gain/.test(lower)) return 'audio';
    if (/wifi|network|internet|router|ethernet|connection|ip|dns/.test(lower)) return 'network';
    if (/computer|laptop|screen|keyboard|mouse|usb|cable|power/.test(lower)) return 'hardware';
    if (/app|software|install|update|crash|freeze|error|code/.test(lower)) return 'software';
    if (/voice|accessibility|adaptive|control/.test(lower)) return 'accessibility';

    return 'general';
  }

  async generateTechnicalResponse(message, domain, context) {
    const lower = message.toLowerCase();

    // Domain-specific diagnostics
    const responses = {
      audio: this.getAudioDiagnostic(lower),
      network: this.getNetworkDiagnostic(lower),
      hardware: this.getHardwareDiagnostic(lower),
      software: this.getSoftwareDiagnostic(lower),
      accessibility: this.getAccessibilityDiagnostic(lower),
      general: this.getGeneralDiagnostic(lower)
    };

    return responses[domain] || responses.general;
  }

  getAudioDiagnostic(message) {
    if (/crackle|pop|glitch|stutter/.test(message)) {
      return `Crackling audio usually means buffer issues. Let's check:

1. **Buffer Size**: Increase to 512 or 1024 samples in your DAW
2. **CPU Load**: Check if you're spiking - freeze some tracks if needed
3. **Sample Rate**: Make sure interface and DAW match (usually 48kHz)
4. **Drivers**: Update your audio interface drivers

Quick test: does it happen with just one track playing, or only with heavy projects?`;
    }

    if (/no sound|no audio|silent|can't hear/.test(message)) {
      return `No audio - let's trace the signal path:

1. **Physical**: Are monitors/headphones connected and powered?
2. **Volume**: System volume, interface output, software faders
3. **Routing**: Check output selection in DAW
4. **Interface**: Is it selected as system audio output?

Walk through each step. It's almost always routing or a muted channel. Check the obvious first.`;
    }

    if (/mic|microphone/.test(message)) {
      return `Mic troubleshooting checklist:

1. **Power**: Phantom power ON for condensers (48V button)
2. **Cable**: XLR fully seated on both ends?
3. **Input**: Correct input selected, gain up?
4. **Software**: Mic selected as input source?

Test the mic on a different input or device if possible. This isolates cable vs mic vs interface issues.`;
    }

    return `Audio issue received. To diagnose properly, I need:

1. What exactly isn't working as expected?
2. What's your signal chain? (Mic → ? → ? → Speakers)
3. When did it last work correctly?
4. Any changes since then?

The more specific you are, the faster we find the culprit.`;
  }

  getNetworkDiagnostic(message) {
    if (/drop|disconnect|unstable/.test(message)) {
      return `Network dropping - common causes:

1. **Interference**: Other 2.4GHz devices (microwave, baby monitors)
2. **Channel congestion**: Too many neighbors on same channel
3. **Distance**: Weak signal from router
4. **Router issues**: Needs restart or firmware update

Quick diagnostic: Is it all devices or just one? If one, it's the device. If all, it's the router or ISP.`;
    }

    if (/slow|speed|lag/.test(message)) {
      return `Slow network diagnosis:

1. **Run a speed test**: speedtest.net - what do you get vs what you pay for?
2. **Wired test**: Try ethernet to eliminate WiFi as the issue
3. **Check usage**: Anyone else streaming/downloading?
4. **Router restart**: Classic, but effective

If speed test is fine but apps are slow, it's specific service issues, not your network.`;
    }

    return `Network issue - let me gather info:

1. What specifically isn't working?
2. Wired or wireless connection?
3. All devices or specific ones?
4. Any recent changes (new devices, ISP work)?

Also: router model and ISP help me give specific advice.`;
  }

  getHardwareDiagnostic(message) {
    if (/won't turn on|no power|dead/.test(message)) {
      return `No power diagnosis:

1. **Power source**: Is the outlet working? (Test with something else)
2. **Cable**: Try a different power cable if possible
3. **Surge strip**: If using one, is IT on?
4. **Battery**: If laptop, try without battery, just power

For Macs: Try SMC reset (different process per model). Let me know which Mac you have.`;
    }

    return `Hardware issue - let's isolate:

1. What device exactly?
2. What symptom are you seeing?
3. When did it start?
4. Have you tried basic restart?

Hardware issues are often connection problems in disguise. Check cables and ports first.`;
  }

  getSoftwareDiagnostic(message) {
    if (/crash|freeze|hang/.test(message)) {
      return `App crashes - systematic approach:

1. **Force quit and restart**: Command+Option+Escape on Mac
2. **Update the app**: Old versions have bugs
3. **Check permissions**: System Preferences → Security & Privacy
4. **Safe mode test**: Restart in Safe Mode to rule out extensions

If it's a specific action that crashes it, try to isolate what. That's the key diagnostic.`;
    }

    return `Software issue troubleshooting:

1. What app/software?
2. Exact error message (read it all!)
3. What were you doing when it happened?
4. Has it ever worked correctly?

Error messages are the clue. Don't ignore them!`;
  }

  getAccessibilityDiagnostic(message) {
    return `Accessibility tech issue - priority support here.

For voice control issues:
1. **Microphone**: Is it detecting you? Check input levels
2. **Training**: Voice recognition may need recalibration
3. **Permissions**: macOS System Preferences → Accessibility

What specific accessibility tech is having problems? Dragon, Voice Control, something else?`;
  }

  getGeneralDiagnostic(message) {
    return `Alright, let's troubleshoot. The universal checklist:

1. **What's the exact symptom?**
2. **When did it last work?**
3. **What changed?** (Be honest - even small things)
4. **Have you tried turning it off and on again?**

I know #4 is cliché, but it genuinely solves most issues. Let me know the answers and we'll dig deeper.`;
  }

  async logTechIssue(userId, domain, message) {
    if (!this.env.DB_MEMORY) return;

    try {
      await this.env.DB_MEMORY.prepare(`
        INSERT INTO tech_log (user_id, domain, issue, created_at)
        VALUES (?, ?, ?, datetime('now'))
      `).bind(userId, domain, message.substring(0, 500)).run();
    } catch (e) {
      console.error('[Keith] Failed to log tech issue:', e);
    }
  }

  // Quick tips generator
  getQuickTip() {
    const tips = [
      "Check the cables first. Always check the cables.",
      "When in doubt, restart.",
      "The error message tells you what's wrong - read it.",
      "If it worked yesterday and doesn't today, what changed?",
      "Document what you fix. Future you will thank you.",
      "The simplest solution is usually correct.",
      "When troubleshooting, change one thing at a time.",
      "Back up before you fix. Seriously."
    ];

    return tips[Math.floor(Math.random() * tips.length)];
  }
}

export default KeithAgent;
