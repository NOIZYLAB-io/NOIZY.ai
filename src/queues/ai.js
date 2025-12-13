/**
 * NOIZY.ai - AI Processing Queue Handler
 */

import { getAgentConfig } from '../agents/index.js';

export async function handleAiQueue(batch, env, ctx) {
  for (const message of batch.messages) {
    try {
      await processAiTask(message.body, env);
      message.ack();
    } catch (error) {
      console.error('AI queue error:', error);
      if (message.attempts < 3) {
        message.retry({ delaySeconds: 60 });
      } else {
        message.ack();
      }
    }
  }
}

async function processAiTask(data, env) {
  switch (data.type) {
    case 'sms_response':
      return await handleSmsResponse(data, env);

    case 'call_summary':
      return await generateCallSummary(data, env);

    case 'conversation_summary':
      return await generateConversationSummary(data, env);

    case 'sentiment_analysis':
      return await analyzeSentiment(data, env);

    case 'content_generation':
      return await generateContent(data, env);

    case 'embedding':
      return await generateEmbedding(data, env);

    default:
      console.log('Unknown AI task:', data.type);
  }
}

async function handleSmsResponse(data, env) {
  const { userId, agentId, message, from, to } = data;

  const agent = getAgentConfig(agentId || 'nova');

  // Generate AI response
  const response = await callAI(env, {
    system: `${agent.systemPrompt}\n\nYou are responding via SMS. Keep responses very brief - under 160 characters when possible. Be helpful but concise.`,
    messages: [{ role: 'user', content: message }],
    maxTokens: 150,
  });

  if (response) {
    // Send SMS response
    await env.SMS_QUEUE.send({
      to: from,
      from: to,
      message: response,
      userId,
    });

    // Log the conversation
    const convoId = crypto.randomUUID();
    await env.DB.prepare(`
      INSERT INTO conversations (id, user_id, agent_id, channel, status)
      VALUES (?, ?, ?, 'sms', 'active')
    `).bind(convoId, userId, agentId || 'nova').run();

    await env.DB.prepare(`
      INSERT INTO messages (id, conversation_id, role, content)
      VALUES (?, ?, 'user', ?), (?, ?, 'assistant', ?)
    `).bind(
      crypto.randomUUID(), convoId, message,
      crypto.randomUUID(), convoId, response
    ).run();
  }
}

async function generateCallSummary(data, env) {
  const { callId, transcription, duration } = data;

  if (!transcription) return;

  const summary = await callAI(env, {
    system: 'You summarize phone call transcriptions. Provide: 1) Brief summary (2-3 sentences), 2) Key points discussed, 3) Any action items or follow-ups needed. Be concise and professional.',
    messages: [{ role: 'user', content: `Summarize this ${Math.round(duration / 60)} minute call:\n\n${transcription}` }],
    maxTokens: 500,
  });

  if (summary) {
    await env.DB.prepare(`
      UPDATE voice_calls SET summary = ?, updated_at = datetime('now')
      WHERE id = ?
    `).bind(summary, callId).run();
  }
}

async function generateConversationSummary(data, env) {
  const { conversationId, messages } = data;

  const content = messages.map(m => `${m.role}: ${m.content}`).join('\n');

  const summary = await callAI(env, {
    system: 'Summarize this conversation in 2-3 sentences. Focus on the main topic and outcome.',
    messages: [{ role: 'user', content }],
    maxTokens: 200,
  });

  if (summary) {
    await env.DB.prepare(`
      UPDATE conversations SET summary = ?, updated_at = datetime('now')
      WHERE id = ?
    `).bind(summary, conversationId).run();
  }
}

async function analyzeSentiment(data, env) {
  const { conversationId, content } = data;

  const analysis = await callAI(env, {
    system: 'Analyze the sentiment of this text. Return JSON: {"sentiment": "positive|negative|neutral", "score": 0.0-1.0, "keywords": ["word1", "word2"]}',
    messages: [{ role: 'user', content }],
    maxTokens: 100,
  });

  try {
    const result = JSON.parse(analysis);
    await env.DB.prepare(`
      UPDATE conversations SET sentiment_score = ?, updated_at = datetime('now')
      WHERE id = ?
    `).bind(result.score, conversationId).run();
  } catch (e) {
    console.error('Sentiment parse error:', e);
  }
}

async function generateContent(data, env) {
  const { type, prompt, userId, options = {} } = data;

  const systemPrompts = {
    email: 'You write professional emails. Be clear, concise, and appropriate for business communication.',
    blog: 'You write engaging blog posts. Use headers, short paragraphs, and a conversational but informative tone.',
    social: 'You write social media posts. Be engaging, use relevant hashtags, and keep within platform limits.',
    summary: 'You create concise summaries of content. Focus on key points and main ideas.',
  };

  const response = await callAI(env, {
    system: systemPrompts[type] || systemPrompts.summary,
    messages: [{ role: 'user', content: prompt }],
    maxTokens: options.maxTokens || 1000,
    temperature: options.temperature || 0.7,
  });

  // Store generated content
  await env.DB.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, metadata)
    VALUES (?, ?, 'assistant', ?, ?)
  `).bind(
    crypto.randomUUID(),
    null,
    response,
    JSON.stringify({ type, prompt, generatedAt: new Date().toISOString() })
  ).run();

  return response;
}

async function generateEmbedding(data, env) {
  const { content, documentId, type } = data;

  if (!env.VECTORIZE) {
    console.log('Vectorize not available');
    return;
  }

  try {
    // Generate embedding using Cloudflare AI
    const embedding = await env.AI.run('@cf/baai/bge-base-en-v1.5', {
      text: content,
    });

    // Store in Vectorize
    await env.VECTORIZE.upsert([{
      id: documentId,
      values: embedding.data[0],
      metadata: { type, timestamp: Date.now() },
    }]);
  } catch (error) {
    console.error('Embedding error:', error);
  }
}

// AI calling helper
async function callAI(env, options) {
  const { system, messages, maxTokens = 1000, temperature = 0.7 } = options;

  try {
    if (env.ANTHROPIC_API_KEY) {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: maxTokens,
          temperature,
          system,
          messages,
        }),
      });

      const data = await response.json();
      return data.content?.[0]?.text;
    }

    if (env.AI) {
      const result = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: system },
          ...messages,
        ],
        max_tokens: maxTokens,
        temperature,
      });
      return result.response;
    }

    return null;
  } catch (error) {
    console.error('AI call error:', error);
    return null;
  }
}
