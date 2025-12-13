/**
 * NOIZY.ai - Voice Routes
 * Voice calling, TTS, and voice command handling
 */

import { Hono } from 'hono';
import { getAgentConfig } from '../agents/index.js';
import { NotFoundError, ApiError } from '../middleware/errorHandler.js';

export const voiceRoutes = new Hono();

// Get voice profiles
voiceRoutes.get('/profiles', async (c) => {
  const user = c.get('user');

  const profiles = await c.env.DB.prepare(`
    SELECT * FROM voice_profiles WHERE user_id = ?
    ORDER BY is_default DESC, created_at DESC
  `).bind(user.id).all();

  return c.json({ profiles: profiles.results });
});

// Create voice profile
voiceRoutes.post('/profiles', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const profileId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO voice_profiles (
      id, user_id, name, provider, voice_id, language,
      gender, style, pitch, speed, stability, similarity_boost
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    profileId,
    user.id,
    body.name,
    body.provider || 'elevenlabs',
    body.voiceId,
    body.language || 'en-US',
    body.gender || null,
    body.style || null,
    body.pitch || 1.0,
    body.speed || 1.0,
    body.stability || 0.5,
    body.similarityBoost || 0.75
  ).run();

  const profile = await c.env.DB.prepare(
    'SELECT * FROM voice_profiles WHERE id = ?'
  ).bind(profileId).first();

  return c.json({ profile }, 201);
});

// Text-to-Speech
voiceRoutes.post('/tts', async (c) => {
  const user = c.get('user');
  const { text, voiceId, agentId, settings = {} } = await c.req.json();

  if (!text) {
    throw new ApiError('Text is required', 400, 'TEXT_REQUIRED');
  }

  // Determine voice ID
  let targetVoiceId = voiceId;
  if (agentId) {
    const agent = getAgentConfig(agentId);
    targetVoiceId = agent.voiceId;
  }

  if (!targetVoiceId) {
    targetVoiceId = '21m00Tcm4TlvDq8ikWAM'; // Default voice
  }

  // Generate audio using ElevenLabs
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': c.env.ELEVENLABS_API_KEY,
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_turbo_v2',
        voice_settings: {
          stability: settings.stability || 0.5,
          similarity_boost: settings.similarityBoost || 0.75,
          style: settings.style || 0,
          use_speaker_boost: true,
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new ApiError(error.detail?.message || 'TTS failed', 500, 'TTS_ERROR');
  }

  const audioBuffer = await response.arrayBuffer();

  // Store in R2
  const audioKey = `tts/${user.id}/${Date.now()}.mp3`;
  await c.env.RECORDINGS.put(audioKey, audioBuffer, {
    httpMetadata: { contentType: 'audio/mpeg' },
  });

  // Track usage
  await c.env.DB.prepare(`
    INSERT INTO usage_records (id, organization_id, metric, quantity, timestamp)
    VALUES (?, ?, 'voice_minutes', 1, datetime('now'))
  `).bind(crypto.randomUUID(), null).run();

  return c.json({
    audioUrl: `https://recordings.noizy.ai/${audioKey}`,
    voiceId: targetVoiceId,
    textLength: text.length,
  });
});

// Speech-to-Text
voiceRoutes.post('/stt', async (c) => {
  const formData = await c.req.formData();
  const audioFile = formData.get('audio');

  if (!audioFile) {
    throw new ApiError('Audio file is required', 400, 'AUDIO_REQUIRED');
  }

  const audioBuffer = await audioFile.arrayBuffer();

  // Use Cloudflare AI for transcription
  let transcription = '';

  try {
    if (c.env.AI) {
      const result = await c.env.AI.run('@cf/openai/whisper', {
        audio: [...new Uint8Array(audioBuffer)],
      });
      transcription = result.text;
    } else {
      // Fallback to OpenAI Whisper API
      const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${c.env.OPENAI_API_KEY}`,
        },
        body: (() => {
          const form = new FormData();
          form.append('file', new Blob([audioBuffer]), 'audio.webm');
          form.append('model', 'whisper-1');
          return form;
        })(),
      });

      const result = await response.json();
      transcription = result.text;
    }
  } catch (error) {
    throw new ApiError('Transcription failed', 500, 'STT_ERROR');
  }

  return c.json({ transcription });
});

// Initiate outbound call
voiceRoutes.post('/calls', async (c) => {
  const user = c.get('user');
  const { toNumber, agentId, contactId, metadata = {} } = await c.req.json();

  if (!toNumber) {
    throw new ApiError('Phone number is required', 400, 'PHONE_REQUIRED');
  }

  const callId = crypto.randomUUID();

  // Create call record
  await c.env.DB.prepare(`
    INSERT INTO voice_calls (
      id, user_id, contact_id, agent_id, direction,
      from_number, to_number, status, metadata
    ) VALUES (?, ?, ?, ?, 'outbound', ?, ?, 'initiated', ?)
  `).bind(
    callId,
    user.id,
    contactId || null,
    agentId || 'nova',
    c.env.TWILIO_PHONE_NUMBER,
    toNumber,
    JSON.stringify(metadata)
  ).run();

  // Initialize Durable Object for call state
  const doId = c.env.VOICE_CALL_DO.idFromName(callId);
  const stub = c.env.VOICE_CALL_DO.get(doId);

  await stub.fetch(new Request('http://internal/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      callId,
      userId: user.id,
      agentId: agentId || 'nova',
      direction: 'outbound',
      fromNumber: c.env.TWILIO_PHONE_NUMBER,
      toNumber,
    }),
  }));

  // Initiate call via Twilio
  const twilioResponse = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${c.env.TWILIO_ACCOUNT_SID}/Calls.json`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${c.env.TWILIO_ACCOUNT_SID}:${c.env.TWILIO_AUTH_TOKEN}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: toNumber,
        From: c.env.TWILIO_PHONE_NUMBER,
        Url: `${c.env.APP_URL}/api/v1/voice/webhooks/twiml/${callId}`,
        StatusCallback: `${c.env.APP_URL}/api/v1/voice/webhooks/status/${callId}`,
      }),
    }
  );

  const twilioData = await twilioResponse.json();

  if (twilioData.sid) {
    await c.env.DB.prepare(`
      UPDATE voice_calls SET provider_call_id = ? WHERE id = ?
    `).bind(twilioData.sid, callId).run();
  }

  return c.json({
    callId,
    status: 'initiated',
    providerCallId: twilioData.sid,
  }, 201);
});

// Get call status
voiceRoutes.get('/calls/:id', async (c) => {
  const user = c.get('user');
  const callId = c.req.param('id');

  const call = await c.env.DB.prepare(`
    SELECT * FROM voice_calls WHERE id = ? AND user_id = ?
  `).bind(callId, user.id).first();

  if (!call) throw new NotFoundError('Call');

  // Get real-time status from DO
  const doId = c.env.VOICE_CALL_DO.idFromName(callId);
  const stub = c.env.VOICE_CALL_DO.get(doId);

  const statusResponse = await stub.fetch(new Request('http://internal/status'));
  const status = await statusResponse.json();

  return c.json({
    call: {
      ...call,
      realtimeStatus: status,
    },
  });
});

// Get call transcription
voiceRoutes.get('/calls/:id/transcription', async (c) => {
  const user = c.get('user');
  const callId = c.req.param('id');

  const call = await c.env.DB.prepare(`
    SELECT id, user_id, transcription FROM voice_calls WHERE id = ? AND user_id = ?
  `).bind(callId, user.id).first();

  if (!call) throw new NotFoundError('Call');

  // Get live transcription from DO if call is active
  const doId = c.env.VOICE_CALL_DO.idFromName(callId);
  const stub = c.env.VOICE_CALL_DO.get(doId);

  const transcriptResponse = await stub.fetch(new Request('http://internal/transcribe'));
  const transcript = await transcriptResponse.json();

  return c.json({
    transcription: transcript.transcription || call.transcription,
  });
});

// End call
voiceRoutes.post('/calls/:id/end', async (c) => {
  const user = c.get('user');
  const callId = c.req.param('id');

  const call = await c.env.DB.prepare(`
    SELECT * FROM voice_calls WHERE id = ? AND user_id = ?
  `).bind(callId, user.id).first();

  if (!call) throw new NotFoundError('Call');

  // End call via Twilio
  if (call.provider_call_id) {
    await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${c.env.TWILIO_ACCOUNT_SID}/Calls/${call.provider_call_id}.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${btoa(`${c.env.TWILIO_ACCOUNT_SID}:${c.env.TWILIO_AUTH_TOKEN}`)}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ Status: 'completed' }),
      }
    );
  }

  // Update DO
  const doId = c.env.VOICE_CALL_DO.idFromName(callId);
  const stub = c.env.VOICE_CALL_DO.get(doId);
  await stub.fetch(new Request('http://internal/end', {
    method: 'POST',
    body: JSON.stringify({ hangupCause: 'user_requested' }),
  }));

  // Update database
  await c.env.DB.prepare(`
    UPDATE voice_calls SET status = 'completed', ended_at = datetime('now')
    WHERE id = ?
  `).bind(callId).run();

  return c.json({ message: 'Call ended' });
});

// List voice commands
voiceRoutes.get('/commands', async (c) => {
  const user = c.get('user');

  // Get org-specific and global commands
  const commands = await c.env.DB.prepare(`
    SELECT * FROM voice_commands
    WHERE organization_id IS NULL OR organization_id IN (
      SELECT organization_id FROM organization_members WHERE user_id = ?
    )
    ORDER BY priority DESC, name
  `).bind(user.id).all();

  return c.json({ commands: commands.results });
});

// Create voice command
voiceRoutes.post('/commands', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const commandId = crypto.randomUUID();
  const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  await c.env.DB.prepare(`
    INSERT INTO voice_commands (
      id, organization_id, name, slug, description,
      trigger_phrases, action_type, action_config, response_template
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    commandId,
    body.organizationId || null,
    body.name,
    slug,
    body.description || null,
    JSON.stringify(body.triggerPhrases || []),
    body.actionType,
    JSON.stringify(body.actionConfig || {}),
    body.responseTemplate || null
  ).run();

  const command = await c.env.DB.prepare(
    'SELECT * FROM voice_commands WHERE id = ?'
  ).bind(commandId).first();

  return c.json({ command }, 201);
});

// Call history
voiceRoutes.get('/history', async (c) => {
  const user = c.get('user');
  const { page = 1, limit = 20 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const calls = await c.env.DB.prepare(`
    SELECT * FROM voice_calls WHERE user_id = ?
    ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).bind(user.id, parseInt(limit), offset).all();

  return c.json({
    calls: calls.results,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});

// Recordings
voiceRoutes.get('/recordings', async (c) => {
  const user = c.get('user');
  const { page = 1, limit = 20 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const recordings = await c.env.DB.prepare(`
    SELECT * FROM voice_recordings WHERE user_id = ?
    ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).bind(user.id, parseInt(limit), offset).all();

  return c.json({
    recordings: recordings.results,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});
