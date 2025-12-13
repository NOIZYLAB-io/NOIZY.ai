/**
 * NOIZY.ai - Calendar & Booking Routes
 */

import { Hono } from 'hono';
import { createBookingTypeSchema, createBookingSchema } from '../utils/validation.js';
import { NotFoundError, ApiError } from '../middleware/errorHandler.js';

export const calendarRoutes = new Hono();

// ============================================
// CALENDARS
// ============================================

// Get calendars
calendarRoutes.get('/', async (c) => {
  const user = c.get('user');

  const calendars = await c.env.DB.prepare(`
    SELECT * FROM calendars WHERE user_id = ?
    ORDER BY is_primary DESC, name
  `).bind(user.id).all();

  return c.json({ calendars: calendars.results });
});

// Create calendar
calendarRoutes.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const calendarId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO calendars (id, user_id, name, description, color, timezone)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    calendarId,
    user.id,
    body.name,
    body.description || null,
    body.color || '#6366f1',
    body.timezone || user.timezone || 'UTC'
  ).run();

  const calendar = await c.env.DB.prepare(
    'SELECT * FROM calendars WHERE id = ?'
  ).bind(calendarId).first();

  return c.json({ calendar }, 201);
});

// Get events
calendarRoutes.get('/events', async (c) => {
  const user = c.get('user');
  const { startDate, endDate, calendarId } = c.req.query();

  let sql = `
    SELECT ce.*, c.name as calendar_name, c.color as calendar_color
    FROM calendar_events ce
    JOIN calendars c ON ce.calendar_id = c.id
    WHERE c.user_id = ?
  `;
  const params = [user.id];

  if (calendarId) {
    sql += ' AND ce.calendar_id = ?';
    params.push(calendarId);
  }

  if (startDate) {
    sql += ' AND ce.end_time >= ?';
    params.push(startDate);
  }

  if (endDate) {
    sql += ' AND ce.start_time <= ?';
    params.push(endDate);
  }

  sql += ' ORDER BY ce.start_time';

  const events = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({ events: events.results });
});

// Create event
calendarRoutes.post('/events', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  // Verify calendar ownership
  const calendar = await c.env.DB.prepare(`
    SELECT id FROM calendars WHERE id = ? AND user_id = ?
  `).bind(body.calendarId, user.id).first();

  if (!calendar) throw new NotFoundError('Calendar');

  const eventId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO calendar_events (
      id, calendar_id, title, description, start_time, end_time,
      all_day, location, meeting_url, recurrence_rule
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    eventId,
    body.calendarId,
    body.title,
    body.description || null,
    body.startTime,
    body.endTime,
    body.allDay ? 1 : 0,
    body.location || null,
    body.meetingUrl || null,
    body.recurrenceRule || null
  ).run();

  const event = await c.env.DB.prepare(
    'SELECT * FROM calendar_events WHERE id = ?'
  ).bind(eventId).first();

  return c.json({ event }, 201);
});

// ============================================
// AVAILABILITY
// ============================================

// Get availability
calendarRoutes.get('/availability', async (c) => {
  const user = c.get('user');

  const availability = await c.env.DB.prepare(`
    SELECT * FROM availability WHERE user_id = ?
    ORDER BY day_of_week, start_time
  `).bind(user.id).all();

  return c.json({ availability: availability.results });
});

// Set availability
calendarRoutes.put('/availability', async (c) => {
  const user = c.get('user');
  const { availability } = await c.req.json();

  // Clear existing
  await c.env.DB.prepare('DELETE FROM availability WHERE user_id = ?').bind(user.id).run();

  // Insert new
  for (const slot of availability) {
    await c.env.DB.prepare(`
      INSERT INTO availability (id, user_id, day_of_week, start_time, end_time, is_available)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(
      crypto.randomUUID(),
      user.id,
      slot.dayOfWeek,
      slot.startTime,
      slot.endTime,
      slot.isAvailable ? 1 : 0
    ).run();
  }

  return c.json({ message: 'Availability updated' });
});

// Get available slots for a date
calendarRoutes.get('/slots', async (c) => {
  const { userId, bookingTypeId, date } = c.req.query();

  if (!userId || !date) {
    throw new ApiError('userId and date are required', 400, 'MISSING_PARAMS');
  }

  // Get booking type
  const bookingType = await c.env.DB.prepare(
    'SELECT * FROM booking_types WHERE id = ? AND user_id = ? AND is_active = 1'
  ).bind(bookingTypeId, userId).first();

  if (!bookingType) throw new NotFoundError('Booking type');

  // Get day of week (0 = Sunday)
  const dateObj = new Date(date);
  const dayOfWeek = dateObj.getDay();

  // Get availability for that day
  const availability = await c.env.DB.prepare(`
    SELECT * FROM availability
    WHERE user_id = ? AND day_of_week = ? AND is_available = 1
    ORDER BY start_time
  `).bind(userId, dayOfWeek).all();

  // Get existing bookings for that day
  const dateStart = `${date}T00:00:00`;
  const dateEnd = `${date}T23:59:59`;

  const existingBookings = await c.env.DB.prepare(`
    SELECT start_time, end_time FROM bookings
    WHERE host_user_id = ? AND start_time >= ? AND start_time <= ?
    AND status NOT IN ('cancelled')
  `).bind(userId, dateStart, dateEnd).all();

  // Generate slots
  const slots = [];
  const duration = bookingType.duration;
  const buffer = (bookingType.buffer_before || 0) + (bookingType.buffer_after || 0);

  for (const avail of availability.results) {
    let current = parseTime(avail.start_time);
    const end = parseTime(avail.end_time);

    while (current + duration <= end) {
      const slotStart = formatTime(current);
      const slotEnd = formatTime(current + duration);

      // Check for conflicts
      const hasConflict = existingBookings.results.some(booking => {
        const bookingStart = new Date(booking.start_time).getHours() * 60 + new Date(booking.start_time).getMinutes();
        const bookingEnd = new Date(booking.end_time).getHours() * 60 + new Date(booking.end_time).getMinutes();

        return !(current + duration + buffer <= bookingStart || current >= bookingEnd + buffer);
      });

      if (!hasConflict) {
        slots.push({
          startTime: `${date}T${slotStart}:00`,
          endTime: `${date}T${slotEnd}:00`,
        });
      }

      current += duration;
    }
  }

  return c.json({ slots, date, duration });
});

// ============================================
// BOOKING TYPES
// ============================================

// Get booking types
calendarRoutes.get('/booking-types', async (c) => {
  const user = c.get('user');

  const types = await c.env.DB.prepare(`
    SELECT * FROM booking_types WHERE user_id = ?
    ORDER BY name
  `).bind(user.id).all();

  return c.json({ bookingTypes: types.results });
});

// Get public booking type
calendarRoutes.get('/booking-types/:slug', async (c) => {
  const slug = c.req.param('slug');
  const { userId } = c.req.query();

  const bookingType = await c.env.DB.prepare(`
    SELECT bt.*, u.first_name, u.last_name, u.email, u.avatar_url
    FROM booking_types bt
    JOIN users u ON bt.user_id = u.id
    WHERE bt.slug = ? AND bt.user_id = ? AND bt.is_active = 1
  `).bind(slug, userId).first();

  if (!bookingType) throw new NotFoundError('Booking type');

  return c.json({
    bookingType: {
      id: bookingType.id,
      name: bookingType.name,
      description: bookingType.description,
      duration: bookingType.duration,
      price: bookingType.price,
      currency: bookingType.currency,
      requiresPayment: !!bookingType.requires_payment,
      questions: JSON.parse(bookingType.questions || '[]'),
    },
    host: {
      firstName: bookingType.first_name,
      lastName: bookingType.last_name,
      avatarUrl: bookingType.avatar_url,
    },
  });
});

// Create booking type
calendarRoutes.post('/booking-types', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = createBookingTypeSchema.parse(body);

  const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const typeId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO booking_types (
      id, user_id, name, slug, description, duration,
      buffer_before, buffer_after, price, currency, requires_payment
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    typeId,
    user.id,
    data.name,
    slug,
    data.description || null,
    data.duration,
    data.bufferBefore || 0,
    data.bufferAfter || 0,
    data.price || 0,
    data.currency || 'USD',
    data.requiresPayment ? 1 : 0
  ).run();

  const bookingType = await c.env.DB.prepare(
    'SELECT * FROM booking_types WHERE id = ?'
  ).bind(typeId).first();

  return c.json({ bookingType }, 201);
});

// ============================================
// BOOKINGS
// ============================================

// Get bookings
calendarRoutes.get('/bookings', async (c) => {
  const user = c.get('user');
  const { status, startDate, endDate, page = 1, limit = 20 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let sql = `
    SELECT b.*, bt.name as booking_type_name
    FROM bookings b
    JOIN booking_types bt ON b.booking_type_id = bt.id
    WHERE b.host_user_id = ?
  `;
  const params = [user.id];

  if (status) {
    sql += ' AND b.status = ?';
    params.push(status);
  }

  if (startDate) {
    sql += ' AND b.start_time >= ?';
    params.push(startDate);
  }

  if (endDate) {
    sql += ' AND b.end_time <= ?';
    params.push(endDate);
  }

  sql += ' ORDER BY b.start_time DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const bookings = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({
    bookings: bookings.results,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});

// Create booking (public endpoint)
calendarRoutes.post('/bookings', async (c) => {
  const body = await c.req.json();
  const data = createBookingSchema.parse(body);

  const bookingType = await c.env.DB.prepare(
    'SELECT * FROM booking_types WHERE id = ? AND is_active = 1'
  ).bind(data.bookingTypeId).first();

  if (!bookingType) throw new NotFoundError('Booking type');

  // Calculate end time
  const startTime = new Date(data.startTime);
  const endTime = new Date(startTime.getTime() + bookingType.duration * 60000);

  // Check for conflicts
  const conflict = await c.env.DB.prepare(`
    SELECT id FROM bookings
    WHERE host_user_id = ? AND status NOT IN ('cancelled')
    AND ((start_time < ? AND end_time > ?) OR (start_time < ? AND end_time > ?))
  `).bind(
    bookingType.user_id,
    endTime.toISOString(),
    data.startTime,
    endTime.toISOString(),
    data.startTime
  ).first();

  if (conflict) {
    throw new ApiError('Time slot no longer available', 409, 'SLOT_TAKEN');
  }

  const bookingId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO bookings (
      id, booking_type_id, host_user_id, guest_name, guest_email,
      guest_phone, guest_timezone, start_time, end_time, notes, answers, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    bookingId,
    data.bookingTypeId,
    bookingType.user_id,
    data.guestName,
    data.guestEmail,
    data.guestPhone || null,
    data.guestTimezone || 'UTC',
    data.startTime,
    endTime.toISOString(),
    data.notes || null,
    JSON.stringify(data.answers || {}),
    bookingType.requires_payment ? 'pending' : 'confirmed'
  ).run();

  // Create calendar event
  const eventId = crypto.randomUUID();
  const primaryCalendar = await c.env.DB.prepare(`
    SELECT id FROM calendars WHERE user_id = ? AND is_primary = 1
  `).bind(bookingType.user_id).first();

  if (primaryCalendar) {
    await c.env.DB.prepare(`
      INSERT INTO calendar_events (
        id, calendar_id, booking_id, title, description,
        start_time, end_time, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed')
    `).bind(
      eventId,
      primaryCalendar.id,
      bookingId,
      `${bookingType.name} with ${data.guestName}`,
      data.notes || null,
      data.startTime,
      endTime.toISOString()
    ).run();
  }

  // Send confirmation emails
  await c.env.EMAIL_QUEUE.send({
    type: 'booking_confirmation',
    to: data.guestEmail,
    data: {
      bookingId,
      guestName: data.guestName,
      bookingType: bookingType.name,
      startTime: data.startTime,
      endTime: endTime.toISOString(),
    },
  });

  const booking = await c.env.DB.prepare(
    'SELECT * FROM bookings WHERE id = ?'
  ).bind(bookingId).first();

  return c.json({ booking }, 201);
});

// Update booking status
calendarRoutes.patch('/bookings/:id', async (c) => {
  const user = c.get('user');
  const bookingId = c.req.param('id');
  const { status, notes } = await c.req.json();

  const booking = await c.env.DB.prepare(`
    SELECT * FROM bookings WHERE id = ? AND host_user_id = ?
  `).bind(bookingId, user.id).first();

  if (!booking) throw new NotFoundError('Booking');

  const updates = ['updated_at = datetime("now")'];
  const values = [];

  if (status) {
    updates.push('status = ?');
    values.push(status);
  }

  if (notes !== undefined) {
    updates.push('notes = ?');
    values.push(notes);
  }

  values.push(bookingId);

  await c.env.DB.prepare(`
    UPDATE bookings SET ${updates.join(', ')} WHERE id = ?
  `).bind(...values).run();

  // Send notification if cancelled
  if (status === 'cancelled') {
    await c.env.EMAIL_QUEUE.send({
      type: 'booking_cancelled',
      to: booking.guest_email,
      data: {
        bookingId,
        guestName: booking.guest_name,
        startTime: booking.start_time,
      },
    });
  }

  const updated = await c.env.DB.prepare(
    'SELECT * FROM bookings WHERE id = ?'
  ).bind(bookingId).first();

  return c.json({ booking: updated });
});

// Helpers
function parseTime(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}
