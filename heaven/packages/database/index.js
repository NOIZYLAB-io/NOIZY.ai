/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI DATABASE UTILITIES
 *   "The Aquarium Never Forgets"
 *
 *   D1 Database layer for the entire NOIZY.AI galaxy.
 *   Schema management, queries, and data access patterns.
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════
// DATABASE SCHEMAS (Run with wrangler d1 execute)
// ═══════════════════════════════════════════════════════════════════

export const SCHEMAS = {
  // NOIZYVOX - Voice AI Guild
  vox_artists: `
    CREATE TABLE IF NOT EXISTS vox_artists (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      stage_name TEXT,
      voice_type TEXT,
      genres TEXT,
      sample_url TEXT,
      bio TEXT,
      website TEXT,
      social_links TEXT,
      split_percentage INTEGER DEFAULT 75,
      status TEXT DEFAULT 'pending',
      verified_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_vox_artists_email ON vox_artists(email);
    CREATE INDEX IF NOT EXISTS idx_vox_artists_status ON vox_artists(status);
  `,

  vox_voices: `
    CREATE TABLE IF NOT EXISTS vox_voices (
      id TEXT PRIMARY KEY,
      artist_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      language TEXT DEFAULT 'en',
      accent TEXT,
      style TEXT,
      sample_url TEXT,
      model_url TEXT,
      is_public INTEGER DEFAULT 1,
      usage_count INTEGER DEFAULT 0,
      revenue_generated REAL DEFAULT 0,
      status TEXT DEFAULT 'training',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (artist_id) REFERENCES vox_artists(id)
    );
    CREATE INDEX IF NOT EXISTS idx_vox_voices_artist ON vox_voices(artist_id);
    CREATE INDEX IF NOT EXISTS idx_vox_voices_status ON vox_voices(status);
  `,

  vox_royalties: `
    CREATE TABLE IF NOT EXISTS vox_royalties (
      id TEXT PRIMARY KEY,
      artist_id TEXT NOT NULL,
      voice_id TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      source TEXT,
      usage_type TEXT,
      payout_status TEXT DEFAULT 'pending',
      payout_date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (artist_id) REFERENCES vox_artists(id),
      FOREIGN KEY (voice_id) REFERENCES vox_voices(id)
    );
    CREATE INDEX IF NOT EXISTS idx_vox_royalties_artist ON vox_royalties(artist_id);
    CREATE INDEX IF NOT EXISTS idx_vox_royalties_status ON vox_royalties(payout_status);
  `,

  // NOIZYLAB - CPU Repairs
  lab_repairs: `
    CREATE TABLE IF NOT EXISTS lab_repairs (
      id TEXT PRIMARY KEY,
      ticket_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT,
      device_type TEXT NOT NULL,
      device_brand TEXT,
      device_model TEXT,
      issue_description TEXT NOT NULL,
      urgency TEXT DEFAULT 'normal',
      repair_type TEXT DEFAULT 'in-person',
      quoted_price REAL DEFAULT 89.00,
      final_price REAL,
      status TEXT DEFAULT 'pending',
      diagnosis TEXT,
      repair_notes TEXT,
      parts_used TEXT,
      technician_id TEXT,
      scheduled_date TEXT,
      completed_date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_lab_repairs_ticket ON lab_repairs(ticket_number);
    CREATE INDEX IF NOT EXISTS idx_lab_repairs_email ON lab_repairs(customer_email);
    CREATE INDEX IF NOT EXISTS idx_lab_repairs_status ON lab_repairs(status);
  `,

  // FISHYBOOKS - Audiobooks
  books_catalog: `
    CREATE TABLE IF NOT EXISTS books_catalog (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      author TEXT,
      narrator_voice_id TEXT,
      description TEXT,
      cover_image_url TEXT,
      audio_url TEXT,
      duration_seconds INTEGER,
      age_min INTEGER DEFAULT 0,
      age_max INTEGER DEFAULT 12,
      category TEXT,
      tags TEXT,
      is_featured INTEGER DEFAULT 0,
      is_free INTEGER DEFAULT 1,
      play_count INTEGER DEFAULT 0,
      rating REAL DEFAULT 0,
      rating_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'draft',
      published_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_books_catalog_slug ON books_catalog(slug);
    CREATE INDEX IF NOT EXISTS idx_books_catalog_age ON books_catalog(age_min, age_max);
    CREATE INDEX IF NOT EXISTS idx_books_catalog_status ON books_catalog(status);
  `,

  books_chapters: `
    CREATE TABLE IF NOT EXISTS books_chapters (
      id TEXT PRIMARY KEY,
      book_id TEXT NOT NULL,
      chapter_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      audio_url TEXT,
      duration_seconds INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books_catalog(id)
    );
    CREATE INDEX IF NOT EXISTS idx_books_chapters_book ON books_chapters(book_id);
  `,

  // THE AQUARIUM - Audio Archive
  aquarium_tracks: `
    CREATE TABLE IF NOT EXISTS aquarium_tracks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      artist TEXT DEFAULT 'Fish Music Inc.',
      album TEXT,
      genre TEXT,
      mood TEXT,
      tempo INTEGER,
      duration_seconds INTEGER,
      bpm INTEGER,
      key_signature TEXT,
      file_url TEXT,
      waveform_url TEXT,
      thumbnail_url TEXT,
      project TEXT,
      client TEXT,
      year INTEGER,
      tags TEXT,
      license_type TEXT,
      usage_rights TEXT,
      play_count INTEGER DEFAULT 0,
      download_count INTEGER DEFAULT 0,
      is_public INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_aquarium_genre ON aquarium_tracks(genre);
    CREATE INDEX IF NOT EXISTS idx_aquarium_mood ON aquarium_tracks(mood);
    CREATE INDEX IF NOT EXISTS idx_aquarium_project ON aquarium_tracks(project);
  `,

  // AGENT MEMORY - Conversation & Context
  agent_memory: `
    CREATE TABLE IF NOT EXISTS agent_memory (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      service TEXT NOT NULL,
      context_type TEXT DEFAULT 'conversation',
      content TEXT NOT NULL,
      metadata TEXT,
      importance INTEGER DEFAULT 5,
      expires_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_agent_memory_user ON agent_memory(user_id);
    CREATE INDEX IF NOT EXISTS idx_agent_memory_service ON agent_memory(service);
  `,

  // ANALYTICS - Usage tracking
  analytics_events: `
    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      service TEXT NOT NULL,
      user_id TEXT,
      session_id TEXT,
      path TEXT,
      metadata TEXT,
      ip_country TEXT,
      user_agent TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(event_type);
    CREATE INDEX IF NOT EXISTS idx_analytics_service ON analytics_events(service);
    CREATE INDEX IF NOT EXISTS idx_analytics_date ON analytics_events(created_at);
  `,
};

// ═══════════════════════════════════════════════════════════════════
// DATABASE HELPER CLASS
// ═══════════════════════════════════════════════════════════════════

export class Database {
  constructor(d1) {
    this.db = d1;
  }

  // Generate unique ID
  static generateId() {
    return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 11)}`;
  }

  // Generate ticket number (for repairs)
  static generateTicketNumber() {
    const prefix = 'NL';
    const date = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${prefix}${date}${random}`;
  }

  // Execute raw query
  async query(sql, params = []) {
    try {
      const result = await this.db.prepare(sql).bind(...params).all();
      return { success: true, data: result.results, meta: result.meta };
    } catch (error) {
      console.error('Database query error:', error);
      return { success: false, error: error.message };
    }
  }

  // Execute raw statement (INSERT, UPDATE, DELETE)
  async execute(sql, params = []) {
    try {
      const result = await this.db.prepare(sql).bind(...params).run();
      return { success: true, meta: result.meta };
    } catch (error) {
      console.error('Database execute error:', error);
      return { success: false, error: error.message };
    }
  }

  // Get single record by ID
  async getById(table, id) {
    const sql = `SELECT * FROM ${table} WHERE id = ?`;
    const result = await this.query(sql, [id]);
    return result.success ? result.data[0] || null : null;
  }

  // Get all records with optional filters
  async getAll(table, options = {}) {
    const { where = {}, orderBy = 'created_at DESC', limit = 100, offset = 0 } = options;

    let sql = `SELECT * FROM ${table}`;
    const params = [];

    if (Object.keys(where).length > 0) {
      const conditions = Object.entries(where).map(([key, value]) => {
        params.push(value);
        return `${key} = ?`;
      });
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    return this.query(sql, params);
  }

  // Insert record
  async insert(table, data) {
    const id = data.id || Database.generateId();
    const fields = Object.keys(data);
    const values = Object.values(data);

    if (!data.id) {
      fields.unshift('id');
      values.unshift(id);
    }

    const placeholders = fields.map(() => '?').join(', ');
    const sql = `INSERT INTO ${table} (${fields.join(', ')}) VALUES (${placeholders})`;

    const result = await this.execute(sql, values);
    return result.success ? { ...result, id } : result;
  }

  // Update record
  async update(table, id, data) {
    data.updated_at = new Date().toISOString();
    const fields = Object.keys(data);
    const values = Object.values(data);

    const setClause = fields.map(f => `${f} = ?`).join(', ');
    const sql = `UPDATE ${table} SET ${setClause} WHERE id = ?`;

    return this.execute(sql, [...values, id]);
  }

  // Delete record
  async delete(table, id) {
    const sql = `DELETE FROM ${table} WHERE id = ?`;
    return this.execute(sql, [id]);
  }

  // Count records
  async count(table, where = {}) {
    let sql = `SELECT COUNT(*) as count FROM ${table}`;
    const params = [];

    if (Object.keys(where).length > 0) {
      const conditions = Object.entries(where).map(([key, value]) => {
        params.push(value);
        return `${key} = ?`;
      });
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    const result = await this.query(sql, params);
    return result.success ? result.data[0]?.count || 0 : 0;
  }

  // Search with LIKE
  async search(table, field, term, options = {}) {
    const { limit = 50, orderBy = 'created_at DESC' } = options;
    const sql = `SELECT * FROM ${table} WHERE ${field} LIKE ? ORDER BY ${orderBy} LIMIT ?`;
    return this.query(sql, [`%${term}%`, limit]);
  }
}

// ═══════════════════════════════════════════════════════════════════
// SPECIFIC DATA ACCESS OBJECTS
// ═══════════════════════════════════════════════════════════════════

// NOIZYVOX Artists DAO
export class ArtistsDAO extends Database {
  constructor(d1) {
    super(d1);
  }

  async createArtist(data) {
    return this.insert('vox_artists', {
      ...data,
      status: 'pending',
      split_percentage: 75,
    });
  }

  async getArtistByEmail(email) {
    const result = await this.query('SELECT * FROM vox_artists WHERE email = ?', [email.toLowerCase()]);
    return result.success ? result.data[0] || null : null;
  }

  async getVerifiedArtists(limit = 50) {
    return this.getAll('vox_artists', { where: { status: 'verified' }, limit });
  }

  async verifyArtist(id) {
    return this.update('vox_artists', id, {
      status: 'verified',
      verified_at: new Date().toISOString(),
    });
  }

  async getArtistStats(artistId) {
    const voices = await this.query('SELECT COUNT(*) as count FROM vox_voices WHERE artist_id = ?', [artistId]);
    const earnings = await this.query('SELECT SUM(amount) as total FROM vox_royalties WHERE artist_id = ?', [artistId]);
    return {
      voiceCount: voices.data[0]?.count || 0,
      totalEarnings: earnings.data[0]?.total || 0,
    };
  }
}

// NOIZYLAB Repairs DAO
export class RepairsDAO extends Database {
  constructor(d1) {
    super(d1);
  }

  async createRepair(data) {
    return this.insert('lab_repairs', {
      ...data,
      ticket_number: Database.generateTicketNumber(),
      quoted_price: 89.00,
      status: 'pending',
    });
  }

  async getRepairByTicket(ticketNumber) {
    const result = await this.query('SELECT * FROM lab_repairs WHERE ticket_number = ?', [ticketNumber]);
    return result.success ? result.data[0] || null : null;
  }

  async getRepairsByEmail(email) {
    return this.getAll('lab_repairs', { where: { customer_email: email.toLowerCase() } });
  }

  async updateRepairStatus(id, status, notes = '') {
    const data = { status };
    if (notes) data.repair_notes = notes;
    if (status === 'completed') data.completed_date = new Date().toISOString();
    return this.update('lab_repairs', id, data);
  }

  async getPendingRepairs() {
    return this.query(
      "SELECT * FROM lab_repairs WHERE status IN ('pending', 'in_progress', 'diagnosed') ORDER BY created_at ASC"
    );
  }
}

// FISHYBOOKS Catalog DAO
export class BooksDAO extends Database {
  constructor(d1) {
    super(d1);
  }

  async createBook(data) {
    const slug = data.slug || data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return this.insert('books_catalog', { ...data, slug });
  }

  async getBookBySlug(slug) {
    const result = await this.query('SELECT * FROM books_catalog WHERE slug = ?', [slug]);
    return result.success ? result.data[0] || null : null;
  }

  async getBooksByAge(age) {
    return this.query(
      'SELECT * FROM books_catalog WHERE age_min <= ? AND age_max >= ? AND status = ? ORDER BY is_featured DESC, rating DESC',
      [age, age, 'published']
    );
  }

  async getFeaturedBooks(limit = 10) {
    return this.query(
      'SELECT * FROM books_catalog WHERE is_featured = 1 AND status = ? ORDER BY created_at DESC LIMIT ?',
      ['published', limit]
    );
  }

  async incrementPlayCount(id) {
    return this.execute('UPDATE books_catalog SET play_count = play_count + 1 WHERE id = ?', [id]);
  }

  async addRating(id, rating) {
    const book = await this.getById('books_catalog', id);
    if (!book) return { success: false, error: 'Book not found' };

    const newCount = book.rating_count + 1;
    const newRating = ((book.rating * book.rating_count) + rating) / newCount;

    return this.update('books_catalog', id, {
      rating: Math.round(newRating * 10) / 10,
      rating_count: newCount,
    });
  }
}

// Analytics DAO
export class AnalyticsDAO extends Database {
  constructor(d1) {
    super(d1);
  }

  async trackEvent(eventType, service, data = {}) {
    return this.insert('analytics_events', {
      event_type: eventType,
      service,
      user_id: data.userId || null,
      session_id: data.sessionId || null,
      path: data.path || null,
      metadata: JSON.stringify(data.metadata || {}),
      ip_country: data.country || null,
      user_agent: data.userAgent || null,
    });
  }

  async getEventCounts(service, eventType, days = 7) {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    return this.query(
      'SELECT DATE(created_at) as date, COUNT(*) as count FROM analytics_events WHERE service = ? AND event_type = ? AND created_at > ? GROUP BY DATE(created_at)',
      [service, eventType, since]
    );
  }

  async getTopPages(service, days = 7, limit = 10) {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    return this.query(
      'SELECT path, COUNT(*) as count FROM analytics_events WHERE service = ? AND event_type = ? AND created_at > ? GROUP BY path ORDER BY count DESC LIMIT ?',
      [service, 'page_view', since, limit]
    );
  }
}

// ═══════════════════════════════════════════════════════════════════
// EXPORT ALL
// ═══════════════════════════════════════════════════════════════════

export default {
  SCHEMAS,
  Database,
  ArtistsDAO,
  RepairsDAO,
  BooksDAO,
  AnalyticsDAO,
};
