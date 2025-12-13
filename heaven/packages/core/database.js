/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI DATABASE MODULE
 *   "Where Data Finds Its Voice"
 *
 *   High-level database operations for all NOIZY.AI services.
 *   Built on top of Cloudflare D1.
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { dbQuery, dbRun, dbFirst, logError, logInfo, validateEmail } from './index.js';

// ═══════════════════════════════════════════════════════════════════════════════
// REPAIR OPERATIONS (NOIZYLAB)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Create a new repair booking
 * @param {D1Database} db - Database binding
 * @param {object} data - Repair data
 * @returns {Promise<object>}
 */
export async function createRepair(db, data) {
  const {
    customerName,
    customerEmail,
    customerPhone,
    deviceType,
    deviceBrand,
    deviceModel,
    issueDescription,
    issueCategory,
    serviceType = 'standard',
    preferredDate,
    preferredTime,
  } = data;

  // Validate email
  const emailValidation = validateEmail(customerEmail);
  if (!emailValidation.valid) {
    return { success: false, error: emailValidation.error };
  }

  // Calculate price based on service type
  const prices = {
    standard: 8900,   // $89
    remote: 4900,     // $49
    priority: 14900,  // $149
  };
  const priceCents = prices[serviceType] || 8900;

  const query = `
    INSERT INTO repairs (
      customer_name, customer_email, customer_phone,
      device_type, device_brand, device_model,
      issue_description, issue_category, service_type,
      price_cents, preferred_date, preferred_time
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const result = await dbRun(db, query, [
    customerName,
    emailValidation.email,
    customerPhone || null,
    deviceType,
    deviceBrand || null,
    deviceModel || null,
    issueDescription,
    issueCategory || null,
    serviceType,
    priceCents,
    preferredDate || null,
    preferredTime || null,
  ]);

  if (result.success) {
    logInfo('Repair booking created', { repairId: result.lastRowId, email: emailValidation.email });
  }

  return {
    ...result,
    repairId: result.lastRowId,
    price: priceCents / 100,
  };
}

/**
 * Get repair by ID
 * @param {D1Database} db - Database binding
 * @param {number} id - Repair ID
 * @returns {Promise<object>}
 */
export async function getRepair(db, id) {
  return dbFirst(db, 'SELECT * FROM repairs WHERE id = ?', [id]);
}

/**
 * Get repairs by email
 * @param {D1Database} db - Database binding
 * @param {string} email - Customer email
 * @returns {Promise<object>}
 */
export async function getRepairsByEmail(db, email) {
  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    return { success: false, error: emailValidation.error, data: [] };
  }

  return dbQuery(
    db,
    'SELECT * FROM repairs WHERE customer_email = ? ORDER BY created_at DESC',
    [emailValidation.email]
  );
}

/**
 * Update repair status
 * @param {D1Database} db - Database binding
 * @param {number} id - Repair ID
 * @param {string} status - New status
 * @param {string} notes - Optional notes
 * @returns {Promise<object>}
 */
export async function updateRepairStatus(db, id, status, notes = null) {
  const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return { success: false, error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` };
  }

  let query = 'UPDATE repairs SET status = ?';
  const params = [status];

  if (notes) {
    query += ', technician_notes = COALESCE(technician_notes || "\n", "") || ?';
    params.push(notes);
  }

  if (status === 'completed') {
    query += ', completed_at = datetime("now")';
  }

  query += ' WHERE id = ?';
  params.push(id);

  return dbRun(db, query, params);
}

/**
 * Get pending repairs
 * @param {D1Database} db - Database binding
 * @param {number} limit - Max results
 * @returns {Promise<object>}
 */
export async function getPendingRepairs(db, limit = 50) {
  return dbQuery(
    db,
    'SELECT * FROM repairs WHERE status IN ("pending", "confirmed") ORDER BY created_at ASC LIMIT ?',
    [limit]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ARTIST OPERATIONS (NOIZYVOX)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Create or update an artist
 * @param {D1Database} db - Database binding
 * @param {object} data - Artist data
 * @returns {Promise<object>}
 */
export async function upsertArtist(db, data) {
  const {
    email,
    displayName,
    legalName,
    bio,
    voiceStyle,
    voiceCategories,
    allowAiTraining = true,
    allowCommercial = true,
  } = data;

  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    return { success: false, error: emailValidation.error };
  }

  // Check if artist exists
  const existing = await dbFirst(db, 'SELECT id FROM artists WHERE email = ?', [emailValidation.email]);

  if (existing.data) {
    // Update existing artist
    const query = `
      UPDATE artists SET
        display_name = COALESCE(?, display_name),
        legal_name = COALESCE(?, legal_name),
        bio = COALESCE(?, bio),
        voice_style = COALESCE(?, voice_style),
        voice_categories = COALESCE(?, voice_categories),
        allow_ai_training = ?,
        allow_commercial = ?
      WHERE email = ?
    `;

    const result = await dbRun(db, query, [
      displayName,
      legalName,
      bio,
      voiceStyle,
      voiceCategories ? JSON.stringify(voiceCategories) : null,
      allowAiTraining ? 1 : 0,
      allowCommercial ? 1 : 0,
      emailValidation.email,
    ]);

    return { ...result, artistId: existing.data.id, isNew: false };
  }

  // Create new artist
  const query = `
    INSERT INTO artists (
      email, display_name, legal_name, bio,
      voice_style, voice_categories,
      allow_ai_training, allow_commercial
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const result = await dbRun(db, query, [
    emailValidation.email,
    displayName,
    legalName || null,
    bio || null,
    voiceStyle || null,
    voiceCategories ? JSON.stringify(voiceCategories) : null,
    allowAiTraining ? 1 : 0,
    allowCommercial ? 1 : 0,
  ]);

  if (result.success) {
    logInfo('Artist created', { artistId: result.lastRowId, email: emailValidation.email });
  }

  return { ...result, artistId: result.lastRowId, isNew: true };
}

/**
 * Get artist by email
 * @param {D1Database} db - Database binding
 * @param {string} email - Artist email
 * @returns {Promise<object>}
 */
export async function getArtistByEmail(db, email) {
  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    return { success: false, error: emailValidation.error, data: null };
  }

  const result = await dbFirst(db, 'SELECT * FROM artists WHERE email = ?', [emailValidation.email]);

  if (result.data && result.data.voice_categories) {
    try {
      result.data.voice_categories = JSON.parse(result.data.voice_categories);
    } catch (e) {
      // Keep as string if parse fails
    }
  }

  return result;
}

/**
 * Get all active artists
 * @param {D1Database} db - Database binding
 * @param {object} options - Query options
 * @returns {Promise<object>}
 */
export async function getActiveArtists(db, options = {}) {
  const { limit = 100, offset = 0, style = null } = options;

  let query = 'SELECT * FROM artists WHERE status = "active"';
  const params = [];

  if (style) {
    query += ' AND voice_style = ?';
    params.push(style);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  return dbQuery(db, query, params);
}

/**
 * Record voice usage
 * @param {D1Database} db - Database binding
 * @param {object} data - Usage data
 * @returns {Promise<object>}
 */
export async function recordVoiceUsage(db, data) {
  const {
    artistId,
    usageType,
    clientId,
    projectName,
    revenueCents,
    durationSeconds,
    characterCount,
  } = data;

  // Calculate splits (default 75/25)
  const artistShareCents = Math.floor(revenueCents * 0.75);
  const platformShareCents = revenueCents - artistShareCents;

  const query = `
    INSERT INTO voice_usage (
      artist_id, usage_type, client_id, project_name,
      revenue_cents, artist_share_cents, platform_share_cents,
      duration_seconds, character_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const result = await dbRun(db, query, [
    artistId,
    usageType,
    clientId || null,
    projectName || null,
    revenueCents,
    artistShareCents,
    platformShareCents,
    durationSeconds || null,
    characterCount || null,
  ]);

  // Update artist totals
  if (result.success) {
    await dbRun(
      db,
      'UPDATE artists SET total_earnings_cents = total_earnings_cents + ?, total_uses = total_uses + 1 WHERE id = ?',
      [artistShareCents, artistId]
    );
  }

  return result;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SIGNUP OPERATIONS (All Services)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Add a signup to the waitlist
 * @param {D1Database} db - Database binding
 * @param {object} data - Signup data
 * @returns {Promise<object>}
 */
export async function addSignup(db, data) {
  const { email, name, source, referrer, interestType, notes } = data;

  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    return { success: false, error: emailValidation.error };
  }

  // Check if already signed up
  const existing = await dbFirst(db, 'SELECT id, status FROM signups WHERE email = ?', [emailValidation.email]);

  if (existing.data) {
    if (existing.data.status === 'unsubscribed') {
      // Resubscribe
      await dbRun(db, 'UPDATE signups SET status = "subscribed" WHERE id = ?', [existing.data.id]);
      return { success: true, signupId: existing.data.id, resubscribed: true };
    }
    return { success: true, signupId: existing.data.id, alreadyExists: true };
  }

  const query = `
    INSERT INTO signups (email, name, source, referrer, interest_type, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  const result = await dbRun(db, query, [
    emailValidation.email,
    name || null,
    source,
    referrer || null,
    interestType || null,
    notes || null,
  ]);

  if (result.success) {
    logInfo('Signup added', { signupId: result.lastRowId, email: emailValidation.email, source });
  }

  return { ...result, signupId: result.lastRowId };
}

/**
 * Get signups by source
 * @param {D1Database} db - Database binding
 * @param {string} source - Source service
 * @param {number} limit - Max results
 * @returns {Promise<object>}
 */
export async function getSignupsBySource(db, source, limit = 100) {
  return dbQuery(
    db,
    'SELECT * FROM signups WHERE source = ? AND status = "subscribed" ORDER BY created_at DESC LIMIT ?',
    [source, limit]
  );
}

/**
 * Unsubscribe an email
 * @param {D1Database} db - Database binding
 * @param {string} email - Email to unsubscribe
 * @returns {Promise<object>}
 */
export async function unsubscribe(db, email) {
  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    return { success: false, error: emailValidation.error };
  }

  return dbRun(db, 'UPDATE signups SET status = "unsubscribed" WHERE email = ?', [emailValidation.email]);
}

// ═══════════════════════════════════════════════════════════════════════════════
// AUDIO ASSET OPERATIONS (AQUARIUM)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Search audio assets
 * @param {D1Database} db - Database binding
 * @param {object} options - Search options
 * @returns {Promise<object>}
 */
export async function searchAudioAssets(db, options = {}) {
  const { query, category, production, limit = 50, offset = 0 } = options;

  let sql = 'SELECT * FROM audio_assets WHERE status = "active"';
  const params = [];

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }

  if (production) {
    sql += ' AND production = ?';
    params.push(production);
  }

  if (query) {
    sql += ' AND (title LIKE ? OR description LIKE ? OR tags LIKE ?)';
    const searchTerm = `%${query}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  return dbQuery(db, sql, params);
}

/**
 * Get asset by slug
 * @param {D1Database} db - Database binding
 * @param {string} slug - Asset slug
 * @returns {Promise<object>}
 */
export async function getAssetBySlug(db, slug) {
  return dbFirst(db, 'SELECT * FROM audio_assets WHERE slug = ? AND status = "active"', [slug]);
}

/**
 * Increment play count
 * @param {D1Database} db - Database binding
 * @param {number} assetId - Asset ID
 * @returns {Promise<object>}
 */
export async function incrementPlayCount(db, assetId) {
  return dbRun(db, 'UPDATE audio_assets SET play_count = play_count + 1 WHERE id = ?', [assetId]);
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE FLAGS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Check if a feature is enabled
 * @param {D1Database} db - Database binding
 * @param {string} featureName - Feature flag name
 * @param {string} email - Optional email for beta testing
 * @returns {Promise<boolean>}
 */
export async function isFeatureEnabled(db, featureName, email = null) {
  const result = await dbFirst(db, 'SELECT * FROM feature_flags WHERE name = ?', [featureName]);

  if (!result.data) return false;

  const flag = result.data;

  // Check if feature is globally enabled
  if (!flag.enabled) return false;

  // Check percentage rollout
  if (flag.percentage < 100) {
    const hash = simpleHash(email || 'anonymous');
    if ((hash % 100) >= flag.percentage) return false;
  }

  // Check allowed emails for beta
  if (flag.allowed_emails && email) {
    try {
      const allowedEmails = JSON.parse(flag.allowed_emails);
      if (!allowedEmails.includes(email)) return false;
    } catch (e) {
      // If parse fails, allow all
    }
  }

  return true;
}

/**
 * Simple hash function for percentage rollouts
 */
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

// ═══════════════════════════════════════════════════════════════════════════════
// API LOGGING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Log an API request
 * @param {D1Database} db - Database binding
 * @param {object} data - Log data
 * @returns {Promise<object>}
 */
export async function logApiRequest(db, data) {
  const {
    service,
    method,
    path,
    clientIp,
    userAgent,
    referer,
    statusCode,
    responseTimeMs,
    errorMessage,
  } = data;

  const query = `
    INSERT INTO api_logs (
      service, method, path, client_ip, user_agent,
      referer, status_code, response_time_ms, error_message
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  return dbRun(db, query, [
    service,
    method,
    path,
    clientIp || null,
    userAgent || null,
    referer || null,
    statusCode,
    responseTimeMs || null,
    errorMessage || null,
  ]);
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export default {
  // Repairs
  createRepair,
  getRepair,
  getRepairsByEmail,
  updateRepairStatus,
  getPendingRepairs,

  // Artists
  upsertArtist,
  getArtistByEmail,
  getActiveArtists,
  recordVoiceUsage,

  // Signups
  addSignup,
  getSignupsBySource,
  unsubscribe,

  // Audio Assets
  searchAudioAssets,
  getAssetBySlug,
  incrementPlayCount,

  // Feature Flags
  isFeatureEnabled,

  // Logging
  logApiRequest,
};
