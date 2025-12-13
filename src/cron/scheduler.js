/**
 * NOIZY.ai - Cron Scheduler
 * Handles scheduled tasks
 */

export async function handleScheduled(event, env) {
  const { cron } = event;

  console.log(`Running scheduled task: ${cron}`);

  switch (cron) {
    case '*/15 * * * *': // Every 15 minutes
      await runFrequentTasks(env);
      break;

    case '0 * * * *': // Hourly
      await runHourlyTasks(env);
      break;

    case '0 0 * * *': // Daily at midnight
      await runDailyTasks(env);
      break;

    case '0 0 * * 0': // Weekly on Sunday
      await runWeeklyTasks(env);
      break;

    default:
      console.log('Unknown cron schedule:', cron);
  }
}

async function runFrequentTasks(env) {
  // Health checks
  await checkSystemHealth(env);

  // Send booking reminders
  await sendBookingReminders(env);

  // Process pending webhook deliveries
  await retryFailedWebhooks(env);
}

async function runHourlyTasks(env) {
  // Clean up expired sessions
  await cleanupSessions(env);

  // Aggregate analytics
  await aggregateAnalytics(env);

  // Check rate limit blocks for expiration
  await cleanupRateLimits(env);
}

async function runDailyTasks(env) {
  // Generate daily reports
  await generateDailyReports(env);

  // Clean up old data
  await cleanupOldData(env);

  // Send daily digests
  await sendDailyDigests(env);

  // Check subscription status
  await checkSubscriptions(env);
}

async function runWeeklyTasks(env) {
  // Generate weekly analytics summary
  await generateWeeklySummary(env);

  // Clean up old recordings
  await cleanupOldRecordings(env);

  // Database maintenance
  await databaseMaintenance(env);
}

// Task implementations
async function checkSystemHealth(env) {
  try {
    await env.DB.prepare('SELECT 1').first();
    await env.CACHE.get('health-check');
  } catch (error) {
    console.error('Health check failed:', error);
    // Would trigger alert
  }
}

async function sendBookingReminders(env) {
  // Find bookings starting in next 30 minutes without reminder
  const upcomingBookings = await env.DB.prepare(`
    SELECT b.*, u.email, u.first_name
    FROM bookings b
    JOIN users u ON b.host_user_id = u.id
    WHERE b.status = 'confirmed'
    AND b.reminder_sent = 0
    AND b.start_time > datetime('now')
    AND b.start_time <= datetime('now', '+30 minutes')
  `).all();

  for (const booking of upcomingBookings.results) {
    // Send reminder to guest
    await env.EMAIL_QUEUE.send({
      type: 'booking_reminder',
      to: booking.guest_email,
      data: {
        guestName: booking.guest_name,
        startTime: booking.start_time,
        meetingUrl: booking.meeting_url,
      },
    });

    // Send reminder to host
    await env.PUSH_QUEUE.send({
      userId: booking.host_user_id,
      title: 'Upcoming Meeting',
      body: `Meeting with ${booking.guest_name} starts in 30 minutes`,
      actionUrl: `/calendar`,
    });

    // Mark reminder as sent
    await env.DB.prepare(`
      UPDATE bookings SET reminder_sent = 1 WHERE id = ?
    `).bind(booking.id).run();
  }
}

async function retryFailedWebhooks(env) {
  const failedDeliveries = await env.DB.prepare(`
    SELECT wd.*, w.url, w.secret
    FROM webhook_deliveries wd
    JOIN webhooks w ON wd.webhook_id = w.id
    WHERE wd.status = 'failed'
    AND wd.attempt < 5
    AND (wd.next_retry_at IS NULL OR wd.next_retry_at <= datetime('now'))
    AND w.is_active = 1
    LIMIT 50
  `).all();

  for (const delivery of failedDeliveries.results) {
    await env.WEBHOOK_QUEUE.send({
      webhookId: delivery.webhook_id,
      url: delivery.url,
      secret: delivery.secret,
      eventType: delivery.event_type,
      payload: JSON.parse(delivery.payload),
      retryOf: delivery.id,
    });

    await env.DB.prepare(`
      UPDATE webhook_deliveries
      SET status = 'retrying', attempt = attempt + 1, next_retry_at = datetime('now', '+1 hour')
      WHERE id = ?
    `).bind(delivery.id).run();
  }
}

async function cleanupSessions(env) {
  // Delete expired sessions from database
  await env.DB.prepare(`
    DELETE FROM user_sessions WHERE expires_at < datetime('now')
  `).run();
}

async function aggregateAnalytics(env) {
  // Aggregate hourly stats
  const hour = new Date().toISOString().slice(0, 13);

  const stats = await env.DB.prepare(`
    SELECT
      COUNT(*) as conversations,
      SUM(total_messages) as messages,
      SUM(total_tokens) as tokens
    FROM conversations
    WHERE created_at >= datetime('now', '-1 hour')
  `).first();

  // Store in analytics engine
  if (env.ANALYTICS) {
    await env.ANALYTICS.writeDataPoint({
      blobs: [`hourly:${hour}`],
      doubles: [stats?.conversations || 0, stats?.messages || 0, stats?.tokens || 0],
      indexes: [hour],
    });
  }
}

async function cleanupRateLimits(env) {
  await env.DB.prepare(`
    DELETE FROM rate_limits
    WHERE blocked_until IS NOT NULL AND blocked_until < datetime('now')
  `).run();

  await env.DB.prepare(`
    DELETE FROM blocked_entities
    WHERE is_permanent = 0 AND expires_at < datetime('now')
  `).run();
}

async function generateDailyReports(env) {
  // Get all active scheduled reports
  const reports = await env.DB.prepare(`
    SELECT * FROM reports
    WHERE type = 'scheduled' AND is_active = 1
    AND (next_run_at IS NULL OR next_run_at <= datetime('now'))
  `).all();

  for (const report of reports.results) {
    await env.ANALYTICS_QUEUE.send({
      type: 'generate_report',
      reportId: report.id,
      userId: report.user_id,
      query: JSON.parse(report.query),
      format: report.format,
    });

    // Set next run time
    await env.DB.prepare(`
      UPDATE reports SET next_run_at = datetime('now', '+1 day') WHERE id = ?
    `).bind(report.id).run();
  }
}

async function cleanupOldData(env) {
  // Archive old conversations
  await env.DB.prepare(`
    UPDATE conversations SET status = 'archived'
    WHERE status = 'active' AND updated_at < datetime('now', '-90 days')
  `).run();

  // Delete old audit logs
  await env.DB.prepare(`
    DELETE FROM audit_logs WHERE created_at < datetime('now', '-365 days')
  `).run();

  // Delete old security events
  await env.DB.prepare(`
    DELETE FROM security_events WHERE created_at < datetime('now', '-180 days')
  `).run();

  // Delete old webhook deliveries
  await env.DB.prepare(`
    DELETE FROM webhook_deliveries WHERE created_at < datetime('now', '-30 days')
  `).run();
}

async function sendDailyDigests(env) {
  // Get users with digest preference
  const users = await env.DB.prepare(`
    SELECT u.* FROM users u
    JOIN user_preferences up ON u.id = up.user_id
    WHERE u.status = 'active' AND up.notification_email = 1
  `).all();

  for (const user of users.results) {
    const [convos, bookings] = await Promise.all([
      env.DB.prepare(`
        SELECT COUNT(*) as count FROM conversations
        WHERE user_id = ? AND DATE(created_at) = DATE('now', '-1 day')
      `).bind(user.id).first(),
      env.DB.prepare(`
        SELECT * FROM bookings
        WHERE host_user_id = ? AND DATE(start_time) = DATE('now')
        ORDER BY start_time
      `).bind(user.id).all(),
    ]);

    if (convos?.count > 0 || bookings.results.length > 0) {
      await env.EMAIL_QUEUE.send({
        type: 'daily_digest',
        to: user.email,
        data: {
          firstName: user.first_name,
          conversationsYesterday: convos?.count || 0,
          bookingsToday: bookings.results,
        },
      });
    }
  }
}

async function checkSubscriptions(env) {
  // Find expiring trials
  const expiringTrials = await env.DB.prepare(`
    SELECT o.*, u.email FROM organizations o
    JOIN organization_members om ON o.id = om.organization_id AND om.role = 'owner'
    JOIN users u ON om.user_id = u.id
    WHERE o.trial_ends_at IS NOT NULL
    AND o.trial_ends_at <= datetime('now', '+3 days')
    AND o.trial_ends_at > datetime('now')
  `).all();

  for (const org of expiringTrials.results) {
    await env.EMAIL_QUEUE.send({
      type: 'trial_expiring',
      to: org.email,
      data: {
        organizationName: org.name,
        expiresAt: org.trial_ends_at,
      },
    });
  }

  // Update expired subscriptions
  await env.DB.prepare(`
    UPDATE subscriptions SET status = 'past_due'
    WHERE status = 'active' AND current_period_end < datetime('now')
  `).run();
}

async function generateWeeklySummary(env) {
  // Generate and store weekly metrics
  const metrics = await env.DB.prepare(`
    SELECT
      COUNT(DISTINCT user_id) as active_users,
      COUNT(*) as total_conversations,
      SUM(total_messages) as total_messages,
      (SELECT COUNT(*) FROM bookings WHERE created_at >= datetime('now', '-7 days')) as total_bookings,
      (SELECT SUM(amount) FROM deals WHERE stage = 'won' AND actual_close_date >= datetime('now', '-7 days')) as revenue
    FROM conversations
    WHERE created_at >= datetime('now', '-7 days')
  `).first();

  console.log('Weekly metrics:', metrics);
}

async function cleanupOldRecordings(env) {
  // Get recordings older than 90 days
  const oldRecordings = await env.DB.prepare(`
    SELECT file_key FROM voice_recordings
    WHERE created_at < datetime('now', '-90 days')
  `).all();

  for (const recording of oldRecordings.results) {
    try {
      await env.RECORDINGS.delete(recording.file_key);
    } catch (error) {
      console.error('Failed to delete recording:', recording.file_key);
    }
  }

  // Delete database records
  await env.DB.prepare(`
    DELETE FROM voice_recordings WHERE created_at < datetime('now', '-90 days')
  `).run();
}

async function databaseMaintenance(env) {
  // Optimize database
  try {
    await env.DB.prepare('VACUUM').run();
    await env.DB.prepare('ANALYZE').run();
  } catch (error) {
    console.error('Database maintenance error:', error);
  }
}
