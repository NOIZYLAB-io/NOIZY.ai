/**
 * NOIZY.ai - Analytics Queue Handler
 */

export async function handleAnalyticsQueue(batch, env, ctx) {
  const events = [];
  const aggregations = new Map();

  for (const message of batch.messages) {
    try {
      const data = message.body;

      switch (data.type) {
        case 'event':
          events.push(data);
          break;

        case 'conversation_message':
        case 'agent_chat':
          // Aggregate token usage
          const key = `tokens:${data.userId}:${new Date().toISOString().split('T')[0]}`;
          const current = aggregations.get(key) || { count: 0, tokens: 0 };
          current.count++;
          current.tokens += data.tokenCount || 0;
          aggregations.set(key, current);
          break;

        case 'generate_report':
          await generateReport(data, env);
          break;

        case 'calendar_sync':
          await syncCalendar(data, env);
          break;

        default:
          console.log('Unknown analytics event:', data.type);
      }

      message.ack();
    } catch (error) {
      console.error('Analytics queue error:', error);
      message.ack(); // Don't retry analytics events
    }
  }

  // Write aggregated data
  for (const [key, data] of aggregations) {
    try {
      await env.ANALYTICS.writeDataPoint({
        blobs: [key],
        doubles: [data.count, data.tokens],
        indexes: [key.split(':')[1]], // userId
      });
    } catch (error) {
      console.error('Analytics write error:', error);
    }
  }

  // Batch insert events
  if (events.length > 0) {
    await batchInsertEvents(events, env);
  }
}

async function batchInsertEvents(events, env) {
  for (const event of events) {
    try {
      await env.DB.prepare(`
        INSERT INTO events (
          id, organization_id, user_id, session_id, event_name,
          event_category, event_action, event_label, event_value, properties
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        event.eventId || crypto.randomUUID(),
        event.organizationId || null,
        event.userId || null,
        event.sessionId || null,
        event.eventName,
        event.category || null,
        event.action || null,
        event.label || null,
        event.value || null,
        JSON.stringify(event.properties || {})
      ).run();
    } catch (error) {
      console.error('Event insert error:', error);
    }
  }
}

async function generateReport(data, env) {
  const { reportId, userId, query, format } = data;

  try {
    // Execute query based on report type
    const results = await executeReportQuery(query, env);

    // Generate report file
    let content;
    let contentType;
    let filename;

    switch (format) {
      case 'csv':
        content = convertToCsv(results);
        contentType = 'text/csv';
        filename = `report-${reportId}.csv`;
        break;

      case 'json':
        content = JSON.stringify(results, null, 2);
        contentType = 'application/json';
        filename = `report-${reportId}.json`;
        break;

      default: // pdf/html
        content = generateHtmlReport(results, query);
        contentType = 'text/html';
        filename = `report-${reportId}.html`;
    }

    // Store in R2
    await env.EXPORTS.put(filename, content, {
      httpMetadata: { contentType },
      customMetadata: { reportId, userId, generatedAt: new Date().toISOString() },
    });

    // Update report record
    await env.DB.prepare(`
      UPDATE reports SET last_run_at = datetime('now') WHERE id = ?
    `).bind(reportId).run();

    // Notify user
    await env.PUSH_QUEUE.send({
      userId,
      title: 'Report Ready',
      body: 'Your report has been generated and is ready to download.',
      actionUrl: `https://noizy.ai/exports/${filename}`,
    });
  } catch (error) {
    console.error('Report generation error:', error);
  }
}

async function executeReportQuery(query, env) {
  // Execute based on query type
  const { type, filters = {}, metrics = [], dimensions = [] } = query;

  switch (type) {
    case 'conversations':
      return env.DB.prepare(`
        SELECT DATE(created_at) as date, agent_id,
               COUNT(*) as count, SUM(total_messages) as messages
        FROM conversations
        WHERE created_at >= datetime('now', '-30 days')
        GROUP BY DATE(created_at), agent_id
        ORDER BY date
      `).all().then(r => r.results);

    case 'bookings':
      return env.DB.prepare(`
        SELECT DATE(created_at) as date, status, COUNT(*) as count
        FROM bookings
        WHERE created_at >= datetime('now', '-30 days')
        GROUP BY DATE(created_at), status
        ORDER BY date
      `).all().then(r => r.results);

    case 'deals':
      return env.DB.prepare(`
        SELECT stage, COUNT(*) as count, SUM(amount) as value
        FROM deals
        GROUP BY stage
      `).all().then(r => r.results);

    default:
      return [];
  }
}

function convertToCsv(data) {
  if (!data || data.length === 0) return '';

  const headers = Object.keys(data[0]);
  const rows = data.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(','));

  return [headers.join(','), ...rows].join('\n');
}

function generateHtmlReport(data, query) {
  return `
<!DOCTYPE html>
<html>
<head>
  <title>NOIZY.ai Report</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; }
    h1 { color: #6366f1; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
    th { background: #6366f1; color: white; }
    tr:nth-child(even) { background: #f9fafb; }
  </style>
</head>
<body>
  <h1>NOIZY.ai Report</h1>
  <p>Generated: ${new Date().toISOString()}</p>
  <p>Type: ${query.type}</p>
  <table>
    <thead>
      <tr>
        ${data.length > 0 ? Object.keys(data[0]).map(k => `<th>${k}</th>`).join('') : ''}
      </tr>
    </thead>
    <tbody>
      ${data.map(row => `<tr>${Object.values(row).map(v => `<td>${v ?? ''}</td>`).join('')}</tr>`).join('')}
    </tbody>
  </table>
</body>
</html>
  `;
}

async function syncCalendar(data, env) {
  // Handle calendar sync from Google/Outlook
  const { channelId, resourceId } = data;

  // Find calendar by sync info
  const calendar = await env.DB.prepare(`
    SELECT * FROM calendars WHERE external_id = ?
  `).bind(resourceId).first();

  if (!calendar) return;

  // Would fetch and sync events from external calendar
  console.log('Calendar sync requested:', calendar.id);
}
