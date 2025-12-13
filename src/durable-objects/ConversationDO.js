/**
 * NOIZY.ai - Conversation Durable Object
 * Manages stateful AI conversations with context
 */

import { getAgentConfig } from '../agents/index.js';

export class ConversationDurableObject {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map();
  }

  async fetch(request) {
    const url = new URL(request.url);

    switch (url.pathname) {
      case '/chat':
        return this.handleChat(request);
      case '/chat/stream':
        return this.handleStreamChat(request);
      case '/context':
        return this.handleGetContext(request);
      case '/clear':
        return this.handleClearContext(request);
      default:
        return new Response('Not Found', { status: 404 });
    }
  }

  async handleChat(request) {
    const { agentId, message, history, userId } = await request.json();

    // Get agent configuration
    const agent = getAgentConfig(agentId);

    // Build messages array
    const messages = [
      { role: 'system', content: agent.systemPrompt },
      ...history.slice(-10).map(m => ({
        role: m.role,
        content: m.content,
      })),
      { role: 'user', content: message },
    ];

    try {
      // Use Cloudflare AI or external API
      let response;

      if (this.env.ANTHROPIC_API_KEY) {
        response = await this.callAnthropic(messages, agent);
      } else {
        response = await this.callCloudflareAI(messages, agent);
      }

      return Response.json(response);
    } catch (error) {
      console.error('Chat error:', error);
      return Response.json({
        content: "I'm having trouble processing your request. Please try again.",
        error: error.message,
      }, { status: 500 });
    }
  }

  async handleStreamChat(request) {
    const { agentId, message, userId } = await request.json();
    const agent = getAgentConfig(agentId);

    // Get conversation history from storage
    const history = await this.state.storage.get(`history:${userId}`) || [];

    const messages = [
      { role: 'system', content: agent.systemPrompt },
      ...history.slice(-10),
      { role: 'user', content: message },
    ];

    const { readable, writable } = new TransformStream();

    this.streamResponse(messages, agent, writable, userId, message);

    return new Response(readable, {
      headers: { 'Content-Type': 'text/event-stream' },
    });
  }

  async streamResponse(messages, agent, writable, userId, userMessage) {
    const writer = writable.getWriter();
    const encoder = new TextEncoder();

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
            model: agent.model || 'claude-3-sonnet-20240229',
            max_tokens: agent.maxTokens || 2048,
            stream: true,
            system: messages[0].content,
            messages: messages.slice(1),
          }),
        });

        const reader = response.body.getReader();
        let fullContent = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = new TextDecoder().decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') continue;

              try {
                const parsed = JSON.parse(data);
                if (parsed.type === 'content_block_delta') {
                  const text = parsed.delta?.text || '';
                  fullContent += text;
                  await writer.write(encoder.encode(text));
                }
              } catch (e) {
                // Skip invalid JSON
              }
            }
          }
        }

        // Save to history
        const history = await this.state.storage.get(`history:${userId}`) || [];
        history.push(
          { role: 'user', content: userMessage },
          { role: 'assistant', content: fullContent }
        );
        await this.state.storage.put(`history:${userId}`, history.slice(-20));
      }
    } catch (error) {
      await writer.write(encoder.encode(`\n\nError: ${error.message}`));
    } finally {
      await writer.close();
    }
  }

  async callAnthropic(messages, agent) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: agent.model || 'claude-3-sonnet-20240229',
        max_tokens: agent.maxTokens || 2048,
        temperature: agent.temperature || 0.7,
        system: messages[0].content,
        messages: messages.slice(1),
      }),
    });

    const data = await response.json();

    if (data.error) {
      throw new Error(data.error.message);
    }

    return {
      content: data.content[0].text,
      model: data.model,
      tokenCount: data.usage?.input_tokens + data.usage?.output_tokens,
      stopReason: data.stop_reason,
    };
  }

  async callCloudflareAI(messages, agent) {
    // Use Cloudflare Workers AI
    const result = await this.env.AI.run('@cf/meta/llama-3.1-70b-instruct', {
      messages,
      max_tokens: agent.maxTokens || 2048,
      temperature: agent.temperature || 0.7,
    });

    return {
      content: result.response,
      model: 'llama-3.1-70b-instruct',
      tokenCount: 0, // Cloudflare AI doesn't return token count
    };
  }

  async handleGetContext(request) {
    const { userId } = await request.json();
    const history = await this.state.storage.get(`history:${userId}`) || [];
    return Response.json({ history });
  }

  async handleClearContext(request) {
    const { userId } = await request.json();
    await this.state.storage.delete(`history:${userId}`);
    return Response.json({ success: true });
  }
}
