/**
 * NOIZY.ai - Conversation Routes
 */

import { Hono } from 'hono';
import { createConversationSchema, sendMessageSchema, paginationSchema } from '../utils/validation.js';
import { NotFoundError } from '../middleware/errorHandler.js';

export const conversationRoutes = new Hono();

// List conversations
conversationRoutes.get('/', async (c) => {
  const user = c.get('user');
  const query = c.req.query();
  const { page, limit } = paginationSchema.parse(query);
  const offset = (page - 1) * limit;

  const { status, agentId, channel } = query;

  let sql = 'SELECT * FROM conversations WHERE user_id = ?';
  const params = [user.id];

  if (status && status !== 'all') { sql += ' AND status = ?'; params.push(status); }
  if (agentId) { sql += ' AND agent_id = ?'; params.push(agentId); }
  if (channel) { sql += ' AND channel = ?'; params.push(channel); }

  sql += ' ORDER BY updated_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const convos = await c.env.DB.prepare(sql).bind(...params).all();

  const countSql = 'SELECT COUNT(*) as count FROM conversations WHERE user_id = ?';
  const { count } = await c.env.DB.prepare(countSql).bind(user.id).first();

  return c.json({
    conversations: convos.results,
    pagination: { page, limit, total: count, pages: Math.ceil(count / limit) },
  });
});

// Create conversation
conversationRoutes.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = createConversationSchema.parse(body);

  const convoId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO conversations (id, user_id, agent_id, title, channel)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    convoId,
    user.id,
    data.agentId || user.preferred_agent || 'nova',
    data.title || null,
    data.channel || 'web'
  ).run();

  const convo = await c.env.DB.prepare(
    'SELECT * FROM conversations WHERE id = ?'
  ).bind(convoId).first();

  return c.json({ conversation: convo }, 201);
});

// Get conversation with messages
conversationRoutes.get('/:id', async (c) => {
  const user = c.get('user');
  const convoId = c.req.param('id');
  const { messagesLimit = 50 } = c.req.query();

  const convo = await c.env.DB.prepare(`
    SELECT * FROM conversations WHERE id = ? AND user_id = ?
  `).bind(convoId, user.id).first();

  if (!convo) throw new NotFoundError('Conversation');

  const messages = await c.env.DB.prepare(`
    SELECT * FROM messages WHERE conversation_id = ?
    ORDER BY created_at DESC LIMIT ?
  `).bind(convoId, parseInt(messagesLimit)).all();

  return c.json({
    conversation: convo,
    messages: messages.results.reverse(),
  });
});

// Send message to conversation
conversationRoutes.post('/:id/messages', async (c) => {
  const user = c.get('user');
  const convoId = c.req.param('id');
  const body = await c.req.json();
  const data = sendMessageSchema.parse(body);

  const convo = await c.env.DB.prepare(`
    SELECT * FROM conversations WHERE id = ? AND user_id = ?
  `).bind(convoId, user.id).first();

  if (!convo) throw new NotFoundError('Conversation');

  // Save user message
  const userMsgId = crypto.randomUUID();
  await c.env.DB.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, content_type, attachments)
    VALUES (?, ?, 'user', ?, ?, ?)
  `).bind(
    userMsgId,
    convoId,
    data.content,
    data.contentType || 'text',
    JSON.stringify(data.attachments || [])
  ).run();

  // Get conversation history for context
  const history = await c.env.DB.prepare(`
    SELECT role, content FROM messages
    WHERE conversation_id = ?
    ORDER BY created_at DESC LIMIT 20
  `).bind(convoId).all();

  // Generate AI response using Durable Object for state management
  const doId = c.env.CONVERSATION_DO.idFromName(convoId);
  const stub = c.env.CONVERSATION_DO.get(doId);

  const aiResponse = await stub.fetch(new Request('http://internal/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agentId: convo.agent_id,
      message: data.content,
      history: history.results.reverse(),
      userId: user.id,
      env: {
        AI: 'binding',
        ANTHROPIC_API_KEY: c.env.ANTHROPIC_API_KEY,
      },
    }),
  }));

  const aiResult = await aiResponse.json();

  // Save AI response
  const aiMsgId = crypto.randomUUID();
  await c.env.DB.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, token_count, model)
    VALUES (?, ?, 'assistant', ?, ?, ?)
  `).bind(
    aiMsgId,
    convoId,
    aiResult.content,
    aiResult.tokenCount || 0,
    aiResult.model || 'claude-3-sonnet'
  ).run();

  // Update conversation
  await c.env.DB.prepare(`
    UPDATE conversations SET
      total_messages = total_messages + 2,
      total_tokens = total_tokens + ?,
      last_message_at = datetime('now'),
      updated_at = datetime('now')
    WHERE id = ?
  `).bind(aiResult.tokenCount || 0, convoId).run();

  // Track analytics
  await c.env.ANALYTICS_QUEUE.send({
    type: 'conversation_message',
    userId: user.id,
    conversationId: convoId,
    agentId: convo.agent_id,
    tokenCount: aiResult.tokenCount,
    timestamp: Date.now(),
  });

  return c.json({
    userMessage: {
      id: userMsgId,
      role: 'user',
      content: data.content,
      createdAt: new Date().toISOString(),
    },
    assistantMessage: {
      id: aiMsgId,
      role: 'assistant',
      content: aiResult.content,
      model: aiResult.model,
      createdAt: new Date().toISOString(),
    },
  });
});

// Stream message (SSE)
conversationRoutes.post('/:id/messages/stream', async (c) => {
  const user = c.get('user');
  const convoId = c.req.param('id');
  const body = await c.req.json();
  const data = sendMessageSchema.parse(body);

  const convo = await c.env.DB.prepare(`
    SELECT * FROM conversations WHERE id = ? AND user_id = ?
  `).bind(convoId, user.id).first();

  if (!convo) throw new NotFoundError('Conversation');

  // Save user message
  const userMsgId = crypto.randomUUID();
  await c.env.DB.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, content_type)
    VALUES (?, ?, 'user', ?, ?)
  `).bind(userMsgId, convoId, data.content, data.contentType || 'text').run();

  // Stream response
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();

  c.executionCtx.waitUntil((async () => {
    try {
      const doId = c.env.CONVERSATION_DO.idFromName(convoId);
      const stub = c.env.CONVERSATION_DO.get(doId);

      const response = await stub.fetch(new Request('http://internal/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: convo.agent_id,
          message: data.content,
          userId: user.id,
        }),
      }));

      const reader = response.body.getReader();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = new TextDecoder().decode(value);
        fullContent += chunk;
        await writer.write(encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`));
      }

      // Save complete AI response
      const aiMsgId = crypto.randomUUID();
      await c.env.DB.prepare(`
        INSERT INTO messages (id, conversation_id, role, content)
        VALUES (?, ?, 'assistant', ?)
      `).bind(aiMsgId, convoId, fullContent).run();

      await writer.write(encoder.encode(`data: ${JSON.stringify({ done: true, messageId: aiMsgId })}\n\n`));
    } catch (error) {
      await writer.write(encoder.encode(`data: ${JSON.stringify({ error: error.message })}\n\n`));
    } finally {
      await writer.close();
    }
  })());

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
});

// Update conversation
conversationRoutes.patch('/:id', async (c) => {
  const user = c.get('user');
  const convoId = c.req.param('id');
  const body = await c.req.json();

  const convo = await c.env.DB.prepare(`
    SELECT * FROM conversations WHERE id = ? AND user_id = ?
  `).bind(convoId, user.id).first();

  if (!convo) throw new NotFoundError('Conversation');

  const { title, status, agentId } = body;
  const updates = [];
  const values = [];

  if (title !== undefined) { updates.push('title = ?'); values.push(title); }
  if (status) { updates.push('status = ?'); values.push(status); }
  if (agentId) { updates.push('agent_id = ?'); values.push(agentId); }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(convoId);

    await c.env.DB.prepare(`
      UPDATE conversations SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  const updated = await c.env.DB.prepare(
    'SELECT * FROM conversations WHERE id = ?'
  ).bind(convoId).first();

  return c.json({ conversation: updated });
});

// Delete conversation
conversationRoutes.delete('/:id', async (c) => {
  const user = c.get('user');
  const convoId = c.req.param('id');

  const result = await c.env.DB.prepare(`
    UPDATE conversations SET status = 'deleted', updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).bind(convoId, user.id).run();

  if (result.changes === 0) throw new NotFoundError('Conversation');

  return c.json({ message: 'Conversation deleted' });
});

// Add feedback to message
conversationRoutes.post('/:id/messages/:messageId/feedback', async (c) => {
  const user = c.get('user');
  const { id: convoId, messageId } = c.req.param();
  const { rating, feedbackType, comment } = await c.req.json();

  // Verify ownership
  const convo = await c.env.DB.prepare(`
    SELECT id FROM conversations WHERE id = ? AND user_id = ?
  `).bind(convoId, user.id).first();

  if (!convo) throw new NotFoundError('Conversation');

  await c.env.DB.prepare(`
    INSERT INTO message_feedback (id, message_id, user_id, rating, feedback_type, comment)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    messageId,
    user.id,
    rating || null,
    feedbackType || null,
    comment || null
  ).run();

  return c.json({ message: 'Feedback recorded' });
});

// Search conversations
conversationRoutes.get('/search', async (c) => {
  const user = c.get('user');
  const { q, page = 1, limit = 20 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  if (!q || q.length < 2) {
    return c.json({ results: [], pagination: { page: 1, limit: 20, total: 0 } });
  }

  const results = await c.env.DB.prepare(`
    SELECT DISTINCT c.* FROM conversations c
    JOIN messages m ON c.id = m.conversation_id
    WHERE c.user_id = ? AND c.status != 'deleted'
    AND (c.title LIKE ? OR m.content LIKE ?)
    ORDER BY c.updated_at DESC
    LIMIT ? OFFSET ?
  `).bind(user.id, `%${q}%`, `%${q}%`, parseInt(limit), offset).all();

  return c.json({
    results: results.results,
    pagination: { page: parseInt(page), limit: parseInt(limit), total: results.results.length },
  });
});
