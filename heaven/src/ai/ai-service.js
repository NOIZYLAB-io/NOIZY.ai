// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — AI Service
// Core AI functionality using Workers AI
// ═══════════════════════════════════════════════════════════════════════════════

import { getAgent, buildSystemPrompt } from './agents.js';

/**
 * AI Service - handles all AI operations for NOIZY.AI
 */
export class AIService {
  constructor(env) {
    this.env = env;
    this.ai = env.AI;
    this.defaultModel = '@cf/meta/llama-3.1-70b-instruct';
    this.embeddingModel = '@cf/baai/bge-large-en-v1.5';
    this.whisperModel = '@cf/openai/whisper';
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Chat / Conversation
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Send a message to an AI agent and get a response
   */
  async chat(options) {
    const {
      agentId = 'nova',
      messages = [],
      userMessage,
      context = {},
      stream = false
    } = options;

    const agent = getAgent(agentId);
    const systemPrompt = buildSystemPrompt(agentId, context);

    // Build messages array for the AI
    const aiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map(m => ({ role: m.role, content: m.content }))
    ];

    if (userMessage) {
      aiMessages.push({ role: 'user', content: userMessage });
    }

    try {
      const response = await this.ai.run(agent.settings.model || this.defaultModel, {
        messages: aiMessages,
        temperature: agent.settings.temperature || 0.7,
        max_tokens: agent.settings.maxTokens || 2048,
        stream
      });

      if (stream) {
        return response; // Return stream directly
      }

      return {
        success: true,
        response: response.response,
        agent: {
          id: agent.id,
          name: agent.name
        },
        usage: {
          model: agent.settings.model || this.defaultModel
        }
      };
    } catch (error) {
      console.error('AI chat error:', error);
      return {
        success: false,
        error: error.message,
        agent: { id: agent.id, name: agent.name }
      };
    }
  }

  /**
   * Stream a chat response
   */
  async *streamChat(options) {
    const response = await this.chat({ ...options, stream: true });

    if (response instanceof ReadableStream) {
      const reader = response.getReader();
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          yield chunk;
        }
      } finally {
        reader.releaseLock();
      }
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Speech-to-Text (Whisper)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Transcribe audio to text using Whisper
   */
  async transcribe(audioData, options = {}) {
    try {
      const result = await this.ai.run(this.whisperModel, {
        audio: audioData,
        ...options
      });

      return {
        success: true,
        text: result.text,
        vtt: result.vtt,
        words: result.words
      };
    } catch (error) {
      console.error('Transcription error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Embeddings (for semantic search)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Generate embeddings for text
   */
  async embed(text) {
    try {
      const result = await this.ai.run(this.embeddingModel, {
        text: Array.isArray(text) ? text : [text]
      });

      return {
        success: true,
        embeddings: result.data.map(d => d.values)
      };
    } catch (error) {
      console.error('Embedding error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Semantic search using Vectorize
   */
  async semanticSearch(query, options = {}) {
    const {
      index = 'VECTORIZE_CONTENT',
      topK = 10,
      filter = {}
    } = options;

    try {
      // Generate query embedding
      const embeddingResult = await this.embed(query);
      if (!embeddingResult.success) {
        return embeddingResult;
      }

      // Search Vectorize
      const vectorize = this.env[index];
      if (!vectorize) {
        return { success: false, error: 'Vectorize index not found' };
      }

      const results = await vectorize.query(embeddingResult.embeddings[0], {
        topK,
        filter
      });

      return {
        success: true,
        results: results.matches.map(m => ({
          id: m.id,
          score: m.score,
          metadata: m.metadata
        }))
      };
    } catch (error) {
      console.error('Semantic search error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Memory / Context Management
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Store a memory/fact about a user
   */
  async storeMemory(userId, memory, options = {}) {
    const {
      category = 'fact',
      confidence = 1.0
    } = options;

    try {
      // Generate embedding for semantic retrieval
      const embeddingResult = await this.embed(memory.value);

      const memcell = {
        id: crypto.randomUUID(),
        userId,
        category,
        key: memory.key,
        value: memory.value,
        confidence,
        createdAt: new Date().toISOString()
      };

      // Store in KV for quick access
      await this.env.KV_MEMCELLS.put(
        `${userId}:${category}:${memory.key}`,
        JSON.stringify(memcell),
        { expirationTtl: memory.expiresIn || undefined }
      );

      // Store embedding in Vectorize for semantic search
      if (embeddingResult.success && this.env.VECTORIZE_MEMORY) {
        await this.env.VECTORIZE_MEMORY.upsert([{
          id: memcell.id,
          values: embeddingResult.embeddings[0],
          metadata: {
            userId,
            category,
            key: memory.key
          }
        }]);
      }

      return { success: true, memcell };
    } catch (error) {
      console.error('Store memory error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Retrieve relevant memories for a user
   */
  async retrieveMemories(userId, query, options = {}) {
    const { topK = 5 } = options;

    try {
      // Semantic search for relevant memories
      const searchResult = await this.semanticSearch(query, {
        index: 'VECTORIZE_MEMORY',
        topK,
        filter: { userId }
      });

      if (!searchResult.success) {
        return searchResult;
      }

      // Fetch full memory data
      const memories = await Promise.all(
        searchResult.results.map(async (result) => {
          const key = `${userId}:${result.metadata.category}:${result.metadata.key}`;
          const data = await this.env.KV_MEMCELLS.get(key, 'json');
          return data ? { ...data, relevance: result.score } : null;
        })
      );

      return {
        success: true,
        memories: memories.filter(Boolean)
      };
    } catch (error) {
      console.error('Retrieve memories error:', error);
      return { success: false, error: error.message };
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Summarization
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Summarize text or conversation
   */
  async summarize(text, options = {}) {
    const {
      style = 'concise', // concise, detailed, bullet
      maxLength = 200
    } = options;

    const prompts = {
      concise: `Summarize the following in 1-2 sentences:\n\n${text}`,
      detailed: `Provide a detailed summary of the following:\n\n${text}`,
      bullet: `Summarize the following as bullet points:\n\n${text}`
    };

    try {
      const result = await this.ai.run(this.defaultModel, {
        messages: [
          { role: 'system', content: 'You are a helpful assistant that creates clear, accurate summaries.' },
          { role: 'user', content: prompts[style] }
        ],
        max_tokens: maxLength
      });

      return {
        success: true,
        summary: result.response
      };
    } catch (error) {
      console.error('Summarization error:', error);
      return { success: false, error: error.message };
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Content Generation
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Generate content based on a prompt
   */
  async generate(prompt, options = {}) {
    const {
      type = 'text', // text, email, story, code
      tone = 'professional',
      maxTokens = 1024
    } = options;

    const systemPrompts = {
      text: `You are a helpful writer. Generate clear, engaging content. Tone: ${tone}`,
      email: `You are an email writer. Create professional, concise emails. Tone: ${tone}`,
      story: `You are a creative storyteller. Write engaging, age-appropriate stories.`,
      code: `You are a code generator. Write clean, well-documented code with explanations.`
    };

    try {
      const result = await this.ai.run(this.defaultModel, {
        messages: [
          { role: 'system', content: systemPrompts[type] },
          { role: 'user', content: prompt }
        ],
        max_tokens: maxTokens
      });

      return {
        success: true,
        content: result.response,
        type
      };
    } catch (error) {
      console.error('Generation error:', error);
      return { success: false, error: error.message };
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Sentiment Analysis
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Analyze sentiment of text
   */
  async analyzeSentiment(text) {
    try {
      const result = await this.ai.run(this.defaultModel, {
        messages: [
          {
            role: 'system',
            content: 'Analyze the sentiment of the text. Respond with only JSON: {"sentiment": "positive|negative|neutral", "confidence": 0.0-1.0, "emotions": ["emotion1", "emotion2"]}'
          },
          { role: 'user', content: text }
        ],
        max_tokens: 100
      });

      // Parse JSON response
      const parsed = JSON.parse(result.response);
      return {
        success: true,
        ...parsed
      };
    } catch (error) {
      console.error('Sentiment analysis error:', error);
      return {
        success: false,
        error: error.message,
        sentiment: 'neutral',
        confidence: 0
      };
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Classification
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Classify text into categories
   */
  async classify(text, categories) {
    try {
      const result = await this.ai.run(this.defaultModel, {
        messages: [
          {
            role: 'system',
            content: `Classify the text into one of these categories: ${categories.join(', ')}. Respond with only JSON: {"category": "category_name", "confidence": 0.0-1.0}`
          },
          { role: 'user', content: text }
        ],
        max_tokens: 50
      });

      const parsed = JSON.parse(result.response);
      return {
        success: true,
        ...parsed
      };
    } catch (error) {
      console.error('Classification error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

/**
 * Create an AI service instance
 */
export function createAIService(env) {
  return new AIService(env);
}
