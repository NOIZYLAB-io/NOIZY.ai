/**
 * NOIZY.ai - Voice Call Durable Object
 * Manages real-time voice call state
 */

export class VoiceCallDurableObject {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.callData = null;
  }

  async fetch(request) {
    const url = new URL(request.url);

    switch (url.pathname) {
      case '/start':
        return this.handleStart(request);
      case '/process':
        return this.handleProcess(request);
      case '/end':
        return this.handleEnd(request);
      case '/status':
        return this.handleStatus(request);
      case '/transcribe':
        return this.handleTranscribe(request);
      default:
        return new Response('Not Found', { status: 404 });
    }
  }

  async handleStart(request) {
    const data = await request.json();

    this.callData = {
      callId: data.callId,
      userId: data.userId,
      agentId: data.agentId || 'nova',
      direction: data.direction,
      fromNumber: data.fromNumber,
      toNumber: data.toNumber,
      status: 'initiated',
      startedAt: Date.now(),
      transcription: [],
      context: [],
    };

    await this.state.storage.put('callData', this.callData);

    return Response.json({ success: true, callId: this.callData.callId });
  }

  async handleProcess(request) {
    const { audioData, isPartial } = await request.json();

    if (!this.callData) {
      this.callData = await this.state.storage.get('callData');
    }

    if (!this.callData) {
      return Response.json({ error: 'No active call' }, { status: 400 });
    }

    // Transcribe audio using Whisper
    let transcription = '';
    try {
      if (this.env.AI) {
        const result = await this.env.AI.run('@cf/openai/whisper', {
          audio: audioData,
        });
        transcription = result.text;
      }
    } catch (error) {
      console.error('Transcription error:', error);
    }

    if (transcription && !isPartial) {
      this.callData.transcription.push({
        role: 'user',
        content: transcription,
        timestamp: Date.now(),
      });

      // Generate AI response
      const response = await this.generateResponse(transcription);

      this.callData.transcription.push({
        role: 'assistant',
        content: response.text,
        timestamp: Date.now(),
      });

      await this.state.storage.put('callData', this.callData);

      return Response.json({
        transcription,
        response: response.text,
        audioUrl: response.audioUrl,
      });
    }

    return Response.json({ transcription, partial: isPartial });
  }

  async generateResponse(userMessage) {
    const { getAgentConfig } = await import('../agents/index.js');
    const agent = getAgentConfig(this.callData.agentId);

    // Build context
    const messages = [
      { role: 'system', content: agent.voicePrompt || agent.systemPrompt },
      ...this.callData.context.slice(-6),
      { role: 'user', content: userMessage },
    ];

    let responseText = '';

    try {
      if (this.env.ANTHROPIC_API_KEY) {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: 'claude-3-haiku-20240307', // Faster for voice
            max_tokens: 150, // Keep responses short for voice
            system: messages[0].content,
            messages: messages.slice(1),
          }),
        });

        const data = await response.json();
        responseText = data.content?.[0]?.text || "I didn't catch that.";
      } else if (this.env.AI) {
        const result = await this.env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
          messages,
          max_tokens: 150,
        });
        responseText = result.response;
      }
    } catch (error) {
      console.error('AI response error:', error);
      responseText = "I'm having trouble understanding. Could you repeat that?";
    }

    // Update context
    this.callData.context.push(
      { role: 'user', content: userMessage },
      { role: 'assistant', content: responseText }
    );

    // Generate speech
    let audioUrl = null;
    try {
      if (this.env.ELEVENLABS_API_KEY) {
        audioUrl = await this.generateSpeech(responseText, agent.voiceId);
      }
    } catch (error) {
      console.error('TTS error:', error);
    }

    return { text: responseText, audioUrl };
  }

  async generateSpeech(text, voiceId = '21m00Tcm4TlvDq8ikWAM') {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': this.env.ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error('TTS failed');
    }

    // Store audio in R2
    const audioBuffer = await response.arrayBuffer();
    const audioKey = `calls/${this.callData.callId}/${Date.now()}.mp3`;

    await this.env.RECORDINGS.put(audioKey, audioBuffer, {
      httpMetadata: { contentType: 'audio/mpeg' },
    });

    return `https://recordings.noizy.ai/${audioKey}`;
  }

  async handleEnd(request) {
    const data = await request.json();

    if (!this.callData) {
      this.callData = await this.state.storage.get('callData');
    }

    if (this.callData) {
      this.callData.status = 'completed';
      this.callData.endedAt = Date.now();
      this.callData.duration = this.callData.endedAt - this.callData.startedAt;
      this.callData.hangupCause = data.hangupCause;

      await this.state.storage.put('callData', this.callData);

      // Save to database
      await this.saveCallRecord();
    }

    return Response.json({ success: true });
  }

  async handleStatus(request) {
    if (!this.callData) {
      this.callData = await this.state.storage.get('callData');
    }

    return Response.json({
      callId: this.callData?.callId,
      status: this.callData?.status,
      duration: this.callData?.startedAt
        ? Date.now() - this.callData.startedAt
        : 0,
    });
  }

  async handleTranscribe(request) {
    if (!this.callData) {
      this.callData = await this.state.storage.get('callData');
    }

    return Response.json({
      transcription: this.callData?.transcription || [],
    });
  }

  async saveCallRecord() {
    // This would be called via queue for reliability
    try {
      const fullTranscription = this.callData.transcription
        .map(t => `${t.role}: ${t.content}`)
        .join('\n');

      // Queue for async processing
      await this.env.AI_QUEUE?.send({
        type: 'call_summary',
        callId: this.callData.callId,
        transcription: fullTranscription,
        duration: this.callData.duration,
      });
    } catch (error) {
      console.error('Failed to save call record:', error);
    }
  }
}
