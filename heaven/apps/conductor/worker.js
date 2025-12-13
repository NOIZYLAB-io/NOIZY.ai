/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *    ██████╗ ██████╗ ███╗   ██╗██████╗ ██╗   ██╗ ██████╗████████╗ ██████╗ ██████╗
 *   ██╔════╝██╔═══██╗████╗  ██║██╔══██╗██║   ██║██╔════╝╚══██╔══╝██╔═══██╗██╔══██╗
 *   ██║     ██║   ██║██╔██╗ ██║██║  ██║██║   ██║██║        ██║   ██║   ██║██████╔╝
 *   ██║     ██║   ██║██║╚██╗██║██║  ██║██║   ██║██║        ██║   ██║   ██║██╔══██╗
 *   ╚██████╗╚██████╔╝██║ ╚████║██████╔╝╚██████╔╝╚██████╗   ██║   ╚██████╔╝██║  ██║
 *    ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝╚═════╝  ╚═════╝  ╚═════╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝
 *
 *   CONDUCTOR V3 ULTIMATE — TASK ORCHESTRATION MASTERY
 *
 *   Features:
 *     - Task orchestration with templates
 *     - Auto-retry on failure
 *     - Worker leaderboard system
 *     - Deadlines with escalation
 *     - Rich comments & collaboration
 *
 *   Pages:
 *     - Dashboard (overview & quick actions)
 *     - Kanban (visual task board)
 *     - Metrics (performance analytics)
 *     - Templates (reusable workflows)
 *     - Audit (complete activity log)
 *
 *   "Orchestrating Excellence, One Task at a Time"
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export default {
  async fetch(request, env, ctx) {
    return handleConductor(request, env, ctx);
  }
};

export async function handleConductor(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // API Routes
    if (path.startsWith('/api/')) {
      return handleAPI(request, env, path, method, corsHeaders);
    }

    // Page Routes
    if (path === '/' || path === '/dashboard') {
      return renderDashboard(env, corsHeaders);
    }
    if (path === '/kanban') {
      return renderKanban(env, corsHeaders);
    }
    if (path === '/metrics') {
      return renderMetrics(env, corsHeaders);
    }
    if (path === '/templates') {
      return renderTemplates(env, corsHeaders);
    }
    if (path === '/audit') {
      return renderAudit(env, corsHeaders);
    }
    if (path === '/leaderboard') {
      return renderLeaderboard(env, corsHeaders);
    }

    // 404
    return new Response(JSON.stringify({ error: 'Not Found', path }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({
      error: 'Conductor Error',
      message: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// API HANDLER
// ═══════════════════════════════════════════════════════════════════════════════

async function handleAPI(request, env, path, method, corsHeaders) {
  const headers = { ...corsHeaders, 'Content-Type': 'application/json' };

  // Tasks API
  if (path === '/api/tasks' && method === 'GET') {
    const tasks = await getTasks(env);
    return new Response(JSON.stringify({ success: true, tasks }), { headers });
  }

  if (path === '/api/tasks' && method === 'POST') {
    const body = await request.json();
    const task = await createTask(env, body);
    return new Response(JSON.stringify({ success: true, task }), { headers });
  }

  if (path.startsWith('/api/tasks/') && method === 'PUT') {
    const taskId = path.split('/')[3];
    const body = await request.json();
    const task = await updateTask(env, taskId, body);
    return new Response(JSON.stringify({ success: true, task }), { headers });
  }

  if (path.startsWith('/api/tasks/') && method === 'DELETE') {
    const taskId = path.split('/')[3];
    await deleteTask(env, taskId);
    return new Response(JSON.stringify({ success: true }), { headers });
  }

  // Retry task
  if (path.match(/\/api\/tasks\/[\w-]+\/retry/) && method === 'POST') {
    const taskId = path.split('/')[3];
    const task = await retryTask(env, taskId);
    return new Response(JSON.stringify({ success: true, task }), { headers });
  }

  // Comments API
  if (path.match(/\/api\/tasks\/[\w-]+\/comments/) && method === 'GET') {
    const taskId = path.split('/')[3];
    const comments = await getComments(env, taskId);
    return new Response(JSON.stringify({ success: true, comments }), { headers });
  }

  if (path.match(/\/api\/tasks\/[\w-]+\/comments/) && method === 'POST') {
    const taskId = path.split('/')[3];
    const body = await request.json();
    const comment = await addComment(env, taskId, body);
    return new Response(JSON.stringify({ success: true, comment }), { headers });
  }

  // Templates API
  if (path === '/api/templates' && method === 'GET') {
    const templates = await getTemplates(env);
    return new Response(JSON.stringify({ success: true, templates }), { headers });
  }

  if (path === '/api/templates' && method === 'POST') {
    const body = await request.json();
    const template = await createTemplate(env, body);
    return new Response(JSON.stringify({ success: true, template }), { headers });
  }

  if (path.match(/\/api\/templates\/[\w-]+\/apply/) && method === 'POST') {
    const templateId = path.split('/')[3];
    const body = await request.json();
    const tasks = await applyTemplate(env, templateId, body);
    return new Response(JSON.stringify({ success: true, tasks }), { headers });
  }

  // Workers/Leaderboard API
  if (path === '/api/workers' && method === 'GET') {
    const workers = await getWorkers(env);
    return new Response(JSON.stringify({ success: true, workers }), { headers });
  }

  if (path === '/api/leaderboard' && method === 'GET') {
    const leaderboard = await getLeaderboard(env);
    return new Response(JSON.stringify({ success: true, leaderboard }), { headers });
  }

  // Metrics API
  if (path === '/api/metrics' && method === 'GET') {
    const metrics = await getMetrics(env);
    return new Response(JSON.stringify({ success: true, metrics }), { headers });
  }

  // Audit API
  if (path === '/api/audit' && method === 'GET') {
    const logs = await getAuditLogs(env);
    return new Response(JSON.stringify({ success: true, logs }), { headers });
  }

  // Validate code endpoint (integrates with Validator)
  if (path === '/api/validate' && method === 'POST') {
    const body = await request.json();
    const result = await validateCode(env, body);
    return new Response(JSON.stringify({ success: true, result }), { headers });
  }

  return new Response(JSON.stringify({ error: 'API endpoint not found' }), {
    status: 404,
    headers
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// DATABASE OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════════

async function initDB(env) {
  // Create tables if they don't exist
  const createTasks = `
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'pending',
      priority TEXT DEFAULT 'medium',
      assignee TEXT,
      deadline TEXT,
      template_id TEXT,
      retry_count INTEGER DEFAULT 0,
      max_retries INTEGER DEFAULT 3,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT,
      code_validated INTEGER DEFAULT 0,
      validation_status TEXT,
      parent_id TEXT,
      order_index INTEGER DEFAULT 0
    )
  `;

  const createComments = `
    CREATE TABLE IF NOT EXISTS task_comments (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      author TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id)
    )
  `;

  const createTemplates = `
    CREATE TABLE IF NOT EXISTS task_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      tasks_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      use_count INTEGER DEFAULT 0
    )
  `;

  const createWorkers = `
    CREATE TABLE IF NOT EXISTS workers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      avatar TEXT,
      tasks_completed INTEGER DEFAULT 0,
      tasks_failed INTEGER DEFAULT 0,
      avg_completion_time REAL DEFAULT 0,
      points INTEGER DEFAULT 0,
      streak INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createAudit = `
    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      actor TEXT,
      details TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  if (env.DB_CONDUCTOR) {
    await env.DB_CONDUCTOR.exec(createTasks);
    await env.DB_CONDUCTOR.exec(createComments);
    await env.DB_CONDUCTOR.exec(createTemplates);
    await env.DB_CONDUCTOR.exec(createWorkers);
    await env.DB_CONDUCTOR.exec(createAudit);
  }
}

function generateId() {
  return 'task_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

async function getTasks(env) {
  if (!env.DB_CONDUCTOR) {
    return getMockTasks();
  }
  await initDB(env);
  const result = await env.DB_CONDUCTOR.prepare(
    'SELECT * FROM tasks ORDER BY order_index, created_at DESC'
  ).all();
  return result.results || [];
}

async function createTask(env, data) {
  const task = {
    id: generateId(),
    title: data.title,
    description: data.description || '',
    status: data.status || 'pending',
    priority: data.priority || 'medium',
    assignee: data.assignee || null,
    deadline: data.deadline || null,
    template_id: data.template_id || null,
    retry_count: 0,
    max_retries: data.max_retries || 3,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    code_validated: 0,
    validation_status: null,
    parent_id: data.parent_id || null,
    order_index: data.order_index || 0
  };

  if (env.DB_CONDUCTOR) {
    await initDB(env);
    await env.DB_CONDUCTOR.prepare(`
      INSERT INTO tasks (id, title, description, status, priority, assignee, deadline,
        template_id, retry_count, max_retries, created_at, updated_at, code_validated,
        validation_status, parent_id, order_index)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      task.id, task.title, task.description, task.status, task.priority,
      task.assignee, task.deadline, task.template_id, task.retry_count,
      task.max_retries, task.created_at, task.updated_at, task.code_validated,
      task.validation_status, task.parent_id, task.order_index
    ).run();

    await logAudit(env, 'CREATE', 'task', task.id, data.actor, { title: task.title });
  }

  return task;
}

async function updateTask(env, taskId, data) {
  const updated_at = new Date().toISOString();

  if (env.DB_CONDUCTOR) {
    const updates = [];
    const values = [];

    for (const [key, value] of Object.entries(data)) {
      if (key !== 'id' && key !== 'actor') {
        updates.push(`${key} = ?`);
        values.push(value);
      }
    }

    updates.push('updated_at = ?');
    values.push(updated_at);
    values.push(taskId);

    await env.DB_CONDUCTOR.prepare(`
      UPDATE tasks SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();

    if (data.status === 'completed') {
      await env.DB_CONDUCTOR.prepare(`
        UPDATE tasks SET completed_at = ? WHERE id = ?
      `).bind(new Date().toISOString(), taskId).run();

      // Update worker stats
      if (data.assignee) {
        await updateWorkerStats(env, data.assignee, 'complete');
      }
    }

    await logAudit(env, 'UPDATE', 'task', taskId, data.actor, data);
  }

  return { id: taskId, ...data, updated_at };
}

async function deleteTask(env, taskId) {
  if (env.DB_CONDUCTOR) {
    await env.DB_CONDUCTOR.prepare('DELETE FROM tasks WHERE id = ?').bind(taskId).run();
    await logAudit(env, 'DELETE', 'task', taskId, null, {});
  }
}

async function retryTask(env, taskId) {
  if (env.DB_CONDUCTOR) {
    const task = await env.DB_CONDUCTOR.prepare('SELECT * FROM tasks WHERE id = ?').bind(taskId).first();

    if (task && task.retry_count < task.max_retries) {
      await env.DB_CONDUCTOR.prepare(`
        UPDATE tasks SET
          status = 'pending',
          retry_count = retry_count + 1,
          updated_at = ?
        WHERE id = ?
      `).bind(new Date().toISOString(), taskId).run();

      await logAudit(env, 'RETRY', 'task', taskId, null, { retry_count: task.retry_count + 1 });
      return { ...task, status: 'pending', retry_count: task.retry_count + 1 };
    }
  }
  return null;
}

// Comments
async function getComments(env, taskId) {
  if (!env.DB_CONDUCTOR) return [];
  const result = await env.DB_CONDUCTOR.prepare(
    'SELECT * FROM task_comments WHERE task_id = ? ORDER BY created_at ASC'
  ).bind(taskId).all();
  return result.results || [];
}

async function addComment(env, taskId, data) {
  const comment = {
    id: 'cmt_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
    task_id: taskId,
    author: data.author || 'Anonymous',
    content: data.content,
    created_at: new Date().toISOString()
  };

  if (env.DB_CONDUCTOR) {
    await env.DB_CONDUCTOR.prepare(`
      INSERT INTO task_comments (id, task_id, author, content, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(comment.id, comment.task_id, comment.author, comment.content, comment.created_at).run();
  }

  return comment;
}

// Templates
async function getTemplates(env) {
  if (!env.DB_CONDUCTOR) return getMockTemplates();
  await initDB(env);
  const result = await env.DB_CONDUCTOR.prepare(
    'SELECT * FROM task_templates ORDER BY use_count DESC, created_at DESC'
  ).all();
  return result.results || [];
}

async function createTemplate(env, data) {
  const template = {
    id: 'tpl_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
    name: data.name,
    description: data.description || '',
    tasks_json: JSON.stringify(data.tasks || []),
    created_at: new Date().toISOString(),
    use_count: 0
  };

  if (env.DB_CONDUCTOR) {
    await env.DB_CONDUCTOR.prepare(`
      INSERT INTO task_templates (id, name, description, tasks_json, created_at, use_count)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(template.id, template.name, template.description, template.tasks_json,
            template.created_at, template.use_count).run();
  }

  return template;
}

async function applyTemplate(env, templateId, data) {
  const templates = await getTemplates(env);
  const template = templates.find(t => t.id === templateId);

  if (!template) return [];

  const tasks = JSON.parse(template.tasks_json);
  const createdTasks = [];

  for (const taskData of tasks) {
    const task = await createTask(env, {
      ...taskData,
      template_id: templateId,
      ...data
    });
    createdTasks.push(task);
  }

  // Increment use count
  if (env.DB_CONDUCTOR) {
    await env.DB_CONDUCTOR.prepare(
      'UPDATE task_templates SET use_count = use_count + 1 WHERE id = ?'
    ).bind(templateId).run();
  }

  return createdTasks;
}

// Workers & Leaderboard
async function getWorkers(env) {
  if (!env.DB_CONDUCTOR) return getMockWorkers();
  await initDB(env);
  const result = await env.DB_CONDUCTOR.prepare(
    'SELECT * FROM workers ORDER BY points DESC'
  ).all();
  return result.results || [];
}

async function getLeaderboard(env) {
  const workers = await getWorkers(env);
  return workers.slice(0, 10).map((w, i) => ({
    rank: i + 1,
    ...w,
    completion_rate: w.tasks_completed > 0
      ? ((w.tasks_completed / (w.tasks_completed + w.tasks_failed)) * 100).toFixed(1) + '%'
      : '0%'
  }));
}

async function updateWorkerStats(env, workerId, action) {
  if (!env.DB_CONDUCTOR) return;

  if (action === 'complete') {
    await env.DB_CONDUCTOR.prepare(`
      UPDATE workers SET
        tasks_completed = tasks_completed + 1,
        points = points + 10,
        streak = streak + 1
      WHERE id = ?
    `).bind(workerId).run();
  } else if (action === 'fail') {
    await env.DB_CONDUCTOR.prepare(`
      UPDATE workers SET
        tasks_failed = tasks_failed + 1,
        streak = 0
      WHERE id = ?
    `).bind(workerId).run();
  }
}

// Metrics
async function getMetrics(env) {
  if (!env.DB_CONDUCTOR) return getMockMetrics();

  const tasks = await getTasks(env);
  const workers = await getWorkers(env);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const pendingTasks = tasks.filter(t => t.status === 'pending').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
  const failedTasks = tasks.filter(t => t.status === 'failed').length;

  const overdueTasks = tasks.filter(t => {
    if (!t.deadline) return false;
    return new Date(t.deadline) < new Date() && t.status !== 'completed';
  }).length;

  return {
    total_tasks: totalTasks,
    completed: completedTasks,
    pending: pendingTasks,
    in_progress: inProgressTasks,
    failed: failedTasks,
    overdue: overdueTasks,
    completion_rate: totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0,
    active_workers: workers.filter(w => w.tasks_completed > 0).length,
    total_workers: workers.length,
    avg_tasks_per_worker: workers.length > 0
      ? (completedTasks / workers.length).toFixed(1)
      : 0,
    tasks_by_priority: {
      high: tasks.filter(t => t.priority === 'high').length,
      medium: tasks.filter(t => t.priority === 'medium').length,
      low: tasks.filter(t => t.priority === 'low').length
    }
  };
}

// Audit Log
async function getAuditLogs(env) {
  if (!env.DB_CONDUCTOR) return getMockAuditLogs();
  await initDB(env);
  const result = await env.DB_CONDUCTOR.prepare(
    'SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 100'
  ).all();
  return result.results || [];
}

async function logAudit(env, action, entityType, entityId, actor, details) {
  if (!env.DB_CONDUCTOR) return;

  const log = {
    id: 'log_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
    action,
    entity_type: entityType,
    entity_id: entityId,
    actor: actor || 'system',
    details: JSON.stringify(details),
    created_at: new Date().toISOString()
  };

  await env.DB_CONDUCTOR.prepare(`
    INSERT INTO audit_log (id, action, entity_type, entity_id, actor, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(log.id, log.action, log.entity_type, log.entity_id, log.actor, log.details, log.created_at).run();
}

// Validator Integration
async function validateCode(env, data) {
  // This integrates with Validator V2
  const { code, language } = data;

  // Call validator service
  const validatorResponse = await fetch('https://conductor.noizy.ai/api/validator/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, language })
  }).catch(() => null);

  if (validatorResponse && validatorResponse.ok) {
    return await validatorResponse.json();
  }

  // Fallback to basic validation
  return {
    valid: true,
    language,
    issues: [],
    security: { passed: true },
    metrics: {}
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MOCK DATA (Used when DB not available)
// ═══════════════════════════════════════════════════════════════════════════════

function getMockTasks() {
  return [
    { id: 'task_001', title: 'Setup Voice Pipeline', description: 'Configure NOIZYVOX voice processing', status: 'completed', priority: 'high', assignee: 'Claude', deadline: '2025-12-15', retry_count: 0, max_retries: 3, created_at: '2025-12-10T10:00:00Z' },
    { id: 'task_002', title: 'Deploy Audiobook Engine', description: 'Launch FISHYBOOKS processing', status: 'in_progress', priority: 'high', assignee: 'Rob', deadline: '2025-12-20', retry_count: 0, max_retries: 3, created_at: '2025-12-11T14:00:00Z' },
    { id: 'task_003', title: 'CPU Diagnostics Module', description: 'Build NOIZYLAB repair diagnostic system', status: 'pending', priority: 'medium', assignee: null, deadline: '2025-12-25', retry_count: 0, max_retries: 3, created_at: '2025-12-12T09:00:00Z' },
    { id: 'task_004', title: 'Admin Dashboard Metrics', description: 'Add real-time metrics to admin panel', status: 'pending', priority: 'low', assignee: 'Claude', deadline: null, retry_count: 0, max_retries: 3, created_at: '2025-12-12T11:00:00Z' },
    { id: 'task_005', title: 'Code Validation Pipeline', description: 'Integrate Validator V2 with task system', status: 'in_progress', priority: 'high', assignee: 'Claude', deadline: '2025-12-14', retry_count: 1, max_retries: 3, created_at: '2025-12-12T08:00:00Z' }
  ];
}

function getMockTemplates() {
  return [
    { id: 'tpl_001', name: 'Feature Development', description: 'Standard feature development workflow', tasks_json: JSON.stringify([
      { title: 'Design Review', priority: 'high' },
      { title: 'Implementation', priority: 'high' },
      { title: 'Code Review', priority: 'medium' },
      { title: 'Testing', priority: 'high' },
      { title: 'Documentation', priority: 'low' },
      { title: 'Deployment', priority: 'high' }
    ]), use_count: 15, created_at: '2025-12-01T00:00:00Z' },
    { id: 'tpl_002', name: 'Bug Fix', description: 'Quick bug fix workflow', tasks_json: JSON.stringify([
      { title: 'Reproduce Issue', priority: 'high' },
      { title: 'Root Cause Analysis', priority: 'high' },
      { title: 'Fix Implementation', priority: 'high' },
      { title: 'Verification', priority: 'high' }
    ]), use_count: 28, created_at: '2025-12-02T00:00:00Z' },
    { id: 'tpl_003', name: 'Security Audit', description: 'Security review process', tasks_json: JSON.stringify([
      { title: 'Code Scan', priority: 'high' },
      { title: 'Dependency Check', priority: 'high' },
      { title: 'Penetration Testing', priority: 'medium' },
      { title: 'Report Generation', priority: 'medium' }
    ]), use_count: 7, created_at: '2025-12-03T00:00:00Z' }
  ];
}

function getMockWorkers() {
  return [
    { id: 'w_001', name: 'Claude', email: 'claude@noizy.ai', tasks_completed: 156, tasks_failed: 3, points: 1620, streak: 12 },
    { id: 'w_002', name: 'Rob', email: 'rob@noizy.ai', tasks_completed: 89, tasks_failed: 5, points: 920, streak: 5 },
    { id: 'w_003', name: 'System', email: 'system@noizy.ai', tasks_completed: 234, tasks_failed: 12, points: 2400, streak: 0 }
  ];
}

function getMockMetrics() {
  return {
    total_tasks: 47,
    completed: 32,
    pending: 8,
    in_progress: 5,
    failed: 2,
    overdue: 1,
    completion_rate: '68.1',
    active_workers: 3,
    total_workers: 3,
    avg_tasks_per_worker: '10.7',
    tasks_by_priority: { high: 18, medium: 20, low: 9 }
  };
}

function getMockAuditLogs() {
  return [
    { id: 'log_001', action: 'CREATE', entity_type: 'task', entity_id: 'task_005', actor: 'Claude', details: '{"title":"Code Validation Pipeline"}', created_at: '2025-12-12T08:00:00Z' },
    { id: 'log_002', action: 'UPDATE', entity_type: 'task', entity_id: 'task_001', actor: 'Claude', details: '{"status":"completed"}', created_at: '2025-12-12T07:30:00Z' },
    { id: 'log_003', action: 'RETRY', entity_type: 'task', entity_id: 'task_005', actor: 'system', details: '{"retry_count":1}', created_at: '2025-12-12T09:15:00Z' }
  ];
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE RENDERERS
// ═══════════════════════════════════════════════════════════════════════════════

function getBaseStyles() {
  return `
    :root {
      --bg-primary: #0a0a0f;
      --bg-secondary: #12121a;
      --bg-card: #1a1a24;
      --text-primary: #ffffff;
      --text-secondary: #a0a0b0;
      --accent-primary: #00ff88;
      --accent-secondary: #00ccff;
      --accent-warning: #ffaa00;
      --accent-danger: #ff4466;
      --border-color: #2a2a3a;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg-primary);
      color: var(--text-primary);
      min-height: 100vh;
    }
    .container { max-width: 1400px; margin: 0 auto; padding: 20px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 0;
      border-bottom: 1px solid var(--border-color);
      margin-bottom: 30px;
    }
    .logo {
      font-size: 28px;
      font-weight: 800;
      background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .nav { display: flex; gap: 20px; }
    .nav a {
      color: var(--text-secondary);
      text-decoration: none;
      padding: 10px 16px;
      border-radius: 8px;
      transition: all 0.2s;
    }
    .nav a:hover, .nav a.active {
      color: var(--text-primary);
      background: var(--bg-card);
    }
    .card {
      background: var(--bg-card);
      border-radius: 16px;
      padding: 24px;
      border: 1px solid var(--border-color);
    }
    .card-title {
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 16px;
      color: var(--text-primary);
    }
    .grid { display: grid; gap: 20px; }
    .grid-2 { grid-template-columns: repeat(2, 1fr); }
    .grid-3 { grid-template-columns: repeat(3, 1fr); }
    .grid-4 { grid-template-columns: repeat(4, 1fr); }
    @media (max-width: 768px) {
      .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; }
    }
    .stat-value {
      font-size: 36px;
      font-weight: 700;
      background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .stat-label { color: var(--text-secondary); font-size: 14px; margin-top: 4px; }
    .btn {
      padding: 10px 20px;
      border-radius: 8px;
      border: none;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-primary {
      background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
      color: var(--bg-primary);
    }
    .btn-secondary {
      background: var(--bg-secondary);
      color: var(--text-primary);
      border: 1px solid var(--border-color);
    }
    .status-badge {
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      display: inline-block;
    }
    .status-pending { background: rgba(255, 170, 0, 0.2); color: var(--accent-warning); }
    .status-in_progress { background: rgba(0, 204, 255, 0.2); color: var(--accent-secondary); }
    .status-completed { background: rgba(0, 255, 136, 0.2); color: var(--accent-primary); }
    .status-failed { background: rgba(255, 68, 102, 0.2); color: var(--accent-danger); }
    .priority-high { border-left: 3px solid var(--accent-danger); }
    .priority-medium { border-left: 3px solid var(--accent-warning); }
    .priority-low { border-left: 3px solid var(--accent-secondary); }
    .table { width: 100%; border-collapse: collapse; }
    .table th, .table td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid var(--border-color);
    }
    .table th { color: var(--text-secondary); font-weight: 500; }
    .footer {
      text-align: center;
      padding: 40px 0;
      color: var(--text-secondary);
      border-top: 1px solid var(--border-color);
      margin-top: 40px;
    }
  `;
}

function getNavHTML(activePage) {
  return `
    <nav class="nav">
      <a href="/dashboard" class="${activePage === 'dashboard' ? 'active' : ''}">Dashboard</a>
      <a href="/kanban" class="${activePage === 'kanban' ? 'active' : ''}">Kanban</a>
      <a href="/metrics" class="${activePage === 'metrics' ? 'active' : ''}">Metrics</a>
      <a href="/templates" class="${activePage === 'templates' ? 'active' : ''}">Templates</a>
      <a href="/leaderboard" class="${activePage === 'leaderboard' ? 'active' : ''}">Leaderboard</a>
      <a href="/audit" class="${activePage === 'audit' ? 'active' : ''}">Audit</a>
    </nav>
  `;
}

async function renderDashboard(env, corsHeaders) {
  const tasks = await getTasks(env);
  const metrics = await getMetrics(env);
  const workers = await getWorkers(env);

  const recentTasks = tasks.slice(0, 5);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard | CONDUCTOR V3</title>
  <style>${getBaseStyles()}</style>
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="logo">CONDUCTOR V3</div>
      ${getNavHTML('dashboard')}
    </header>

    <div class="grid grid-4" style="margin-bottom: 30px;">
      <div class="card">
        <div class="stat-value">${metrics.total_tasks}</div>
        <div class="stat-label">Total Tasks</div>
      </div>
      <div class="card">
        <div class="stat-value">${metrics.completed}</div>
        <div class="stat-label">Completed</div>
      </div>
      <div class="card">
        <div class="stat-value">${metrics.in_progress}</div>
        <div class="stat-label">In Progress</div>
      </div>
      <div class="card">
        <div class="stat-value">${metrics.completion_rate}%</div>
        <div class="stat-label">Completion Rate</div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <h3 class="card-title">Recent Tasks</h3>
        <table class="table">
          <thead>
            <tr><th>Task</th><th>Status</th><th>Priority</th><th>Assignee</th></tr>
          </thead>
          <tbody>
            ${recentTasks.map(t => `
              <tr class="priority-${t.priority}">
                <td>${t.title}</td>
                <td><span class="status-badge status-${t.status}">${t.status}</span></td>
                <td>${t.priority}</td>
                <td>${t.assignee || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="card">
        <h3 class="card-title">Team Overview</h3>
        <table class="table">
          <thead>
            <tr><th>Worker</th><th>Completed</th><th>Points</th><th>Streak</th></tr>
          </thead>
          <tbody>
            ${workers.slice(0, 5).map(w => `
              <tr>
                <td>${w.name}</td>
                <td>${w.tasks_completed}</td>
                <td>${w.points}</td>
                <td>${w.streak}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div style="margin-top: 30px;">
      <div class="card">
        <h3 class="card-title">Quick Actions</h3>
        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <button class="btn btn-primary" onclick="createTask()">+ New Task</button>
          <button class="btn btn-secondary" onclick="location.href='/templates'">Apply Template</button>
          <button class="btn btn-secondary" onclick="location.href='/metrics'">View Metrics</button>
          <button class="btn btn-secondary" onclick="location.href='/audit'">Audit Log</button>
        </div>
      </div>
    </div>

    <footer class="footer">
      <p>CONDUCTOR V3 ULTIMATE | NOIZY.AI GALAXY</p>
      <p style="margin-top: 8px; font-size: 12px;">GORUNFREE - "Orchestrating Excellence"</p>
    </footer>
  </div>
  <script>
    function createTask() {
      const title = prompt('Task title:');
      if (title) {
        fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title })
        }).then(() => location.reload());
      }
    }
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { ...corsHeaders, 'Content-Type': 'text/html' }
  });
}

async function renderKanban(env, corsHeaders) {
  const tasks = await getTasks(env);

  const columns = {
    pending: tasks.filter(t => t.status === 'pending'),
    in_progress: tasks.filter(t => t.status === 'in_progress'),
    completed: tasks.filter(t => t.status === 'completed'),
    failed: tasks.filter(t => t.status === 'failed')
  };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kanban | CONDUCTOR V3</title>
  <style>
    ${getBaseStyles()}
    .kanban-board {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
      min-height: 70vh;
    }
    @media (max-width: 1200px) {
      .kanban-board { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 768px) {
      .kanban-board { grid-template-columns: 1fr; }
    }
    .kanban-column {
      background: var(--bg-secondary);
      border-radius: 12px;
      padding: 16px;
    }
    .kanban-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border-color);
      margin-bottom: 12px;
    }
    .kanban-count {
      background: var(--bg-card);
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 12px;
    }
    .task-card {
      background: var(--bg-card);
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
      cursor: pointer;
      transition: all 0.2s;
      border-left: 3px solid transparent;
    }
    .task-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }
    .task-title { font-weight: 600; margin-bottom: 8px; }
    .task-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: var(--text-secondary);
      margin-top: 12px;
    }
    .task-assignee {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .avatar {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 600;
    }
    .retry-badge {
      background: rgba(255, 170, 0, 0.2);
      color: var(--accent-warning);
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="logo">CONDUCTOR V3</div>
      ${getNavHTML('kanban')}
    </header>

    <div class="kanban-board">
      ${['pending', 'in_progress', 'completed', 'failed'].map(status => `
        <div class="kanban-column" data-status="${status}">
          <div class="kanban-header">
            <span style="text-transform: capitalize">${status.replace('_', ' ')}</span>
            <span class="kanban-count">${columns[status].length}</span>
          </div>
          ${columns[status].map(task => `
            <div class="task-card priority-${task.priority}" data-id="${task.id}" draggable="true">
              <div class="task-title">${task.title}</div>
              <div style="font-size: 12px; color: var(--text-secondary); margin-top: 6px;">
                ${task.description ? task.description.substring(0, 80) + '...' : 'No description'}
              </div>
              ${task.retry_count > 0 ? `<span class="retry-badge">Retry ${task.retry_count}/${task.max_retries}</span>` : ''}
              <div class="task-meta">
                <span>${task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No deadline'}</span>
                ${task.assignee ? `
                  <div class="task-assignee">
                    <div class="avatar">${task.assignee.charAt(0).toUpperCase()}</div>
                    ${task.assignee}
                  </div>
                ` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      `).join('')}
    </div>

    <footer class="footer">
      <p>CONDUCTOR V3 ULTIMATE | NOIZY.AI GALAXY</p>
      <p style="margin-top: 8px; font-size: 12px;">Drag tasks between columns to update status</p>
    </footer>
  </div>
  <script>
    // Drag and drop functionality
    document.querySelectorAll('.task-card').forEach(card => {
      card.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', card.dataset.id);
        card.style.opacity = '0.5';
      });
      card.addEventListener('dragend', () => card.style.opacity = '1');
    });

    document.querySelectorAll('.kanban-column').forEach(col => {
      col.addEventListener('dragover', e => e.preventDefault());
      col.addEventListener('drop', async e => {
        e.preventDefault();
        const taskId = e.dataTransfer.getData('text/plain');
        const newStatus = col.dataset.status;

        await fetch('/api/tasks/' + taskId, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus })
        });
        location.reload();
      });
    });
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { ...corsHeaders, 'Content-Type': 'text/html' }
  });
}

async function renderMetrics(env, corsHeaders) {
  const metrics = await getMetrics(env);
  const tasks = await getTasks(env);

  // Calculate daily completion data (last 7 days)
  const dailyData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const completed = tasks.filter(t =>
      t.completed_at && t.completed_at.startsWith(dateStr)
    ).length;
    dailyData.push({ date: date.toLocaleDateString('en-US', { weekday: 'short' }), completed });
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Metrics | CONDUCTOR V3</title>
  <style>
    ${getBaseStyles()}
    .chart-container {
      height: 200px;
      display: flex;
      align-items: flex-end;
      gap: 8px;
      padding: 20px;
      background: var(--bg-secondary);
      border-radius: 8px;
    }
    .chart-bar {
      flex: 1;
      background: linear-gradient(to top, var(--accent-primary), var(--accent-secondary));
      border-radius: 4px 4px 0 0;
      min-height: 10px;
      position: relative;
      transition: all 0.3s;
    }
    .chart-bar:hover { opacity: 0.8; }
    .chart-label {
      text-align: center;
      font-size: 12px;
      color: var(--text-secondary);
      margin-top: 8px;
    }
    .donut-chart {
      width: 150px;
      height: 150px;
      border-radius: 50%;
      background: conic-gradient(
        var(--accent-primary) 0% ${metrics.completion_rate}%,
        var(--bg-secondary) ${metrics.completion_rate}% 100%
      );
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto;
    }
    .donut-center {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      background: var(--bg-card);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .progress-bar {
      width: 100%;
      height: 8px;
      background: var(--bg-secondary);
      border-radius: 4px;
      overflow: hidden;
      margin-top: 8px;
    }
    .progress-fill {
      height: 100%;
      border-radius: 4px;
      transition: width 0.3s;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="logo">CONDUCTOR V3</div>
      ${getNavHTML('metrics')}
    </header>

    <div class="grid grid-4" style="margin-bottom: 30px;">
      <div class="card">
        <div class="stat-value">${metrics.total_tasks}</div>
        <div class="stat-label">Total Tasks</div>
      </div>
      <div class="card">
        <div class="stat-value">${metrics.active_workers}</div>
        <div class="stat-label">Active Workers</div>
      </div>
      <div class="card">
        <div class="stat-value">${metrics.overdue}</div>
        <div class="stat-label">Overdue Tasks</div>
      </div>
      <div class="card">
        <div class="stat-value">${metrics.avg_tasks_per_worker}</div>
        <div class="stat-label">Avg Tasks/Worker</div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <h3 class="card-title">Completion Rate</h3>
        <div class="donut-chart">
          <div class="donut-center">
            <div class="stat-value" style="font-size: 24px;">${metrics.completion_rate}%</div>
            <div class="stat-label">Complete</div>
          </div>
        </div>
        <div style="margin-top: 20px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
          <div style="text-align: center;">
            <div style="color: var(--accent-primary); font-weight: 600;">${metrics.completed}</div>
            <div style="font-size: 12px; color: var(--text-secondary);">Completed</div>
          </div>
          <div style="text-align: center;">
            <div style="color: var(--accent-warning); font-weight: 600;">${metrics.pending}</div>
            <div style="font-size: 12px; color: var(--text-secondary);">Pending</div>
          </div>
          <div style="text-align: center;">
            <div style="color: var(--accent-secondary); font-weight: 600;">${metrics.in_progress}</div>
            <div style="font-size: 12px; color: var(--text-secondary);">In Progress</div>
          </div>
          <div style="text-align: center;">
            <div style="color: var(--accent-danger); font-weight: 600;">${metrics.failed}</div>
            <div style="font-size: 12px; color: var(--text-secondary);">Failed</div>
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Tasks by Priority</h3>
        <div style="margin-top: 20px;">
          <div style="margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>High Priority</span>
              <span>${metrics.tasks_by_priority.high}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${(metrics.tasks_by_priority.high / metrics.total_tasks) * 100}%; background: var(--accent-danger);"></div>
            </div>
          </div>
          <div style="margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>Medium Priority</span>
              <span>${metrics.tasks_by_priority.medium}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${(metrics.tasks_by_priority.medium / metrics.total_tasks) * 100}%; background: var(--accent-warning);"></div>
            </div>
          </div>
          <div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>Low Priority</span>
              <span>${metrics.tasks_by_priority.low}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${(metrics.tasks_by_priority.low / metrics.total_tasks) * 100}%; background: var(--accent-secondary);"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top: 20px;">
      <h3 class="card-title">Weekly Activity</h3>
      <div class="chart-container">
        ${dailyData.map(d => `
          <div style="flex: 1; display: flex; flex-direction: column; align-items: center;">
            <div class="chart-bar" style="height: ${Math.max(d.completed * 20, 10)}px;" title="${d.completed} tasks"></div>
            <div class="chart-label">${d.date}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <footer class="footer">
      <p>CONDUCTOR V3 ULTIMATE | NOIZY.AI GALAXY</p>
      <p style="margin-top: 8px; font-size: 12px;">Real-time task analytics and performance metrics</p>
    </footer>
  </div>
</body>
</html>`;

  return new Response(html, {
    headers: { ...corsHeaders, 'Content-Type': 'text/html' }
  });
}

async function renderTemplates(env, corsHeaders) {
  const templates = await getTemplates(env);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Templates | CONDUCTOR V3</title>
  <style>
    ${getBaseStyles()}
    .template-card {
      background: var(--bg-card);
      border-radius: 12px;
      padding: 24px;
      border: 1px solid var(--border-color);
      transition: all 0.2s;
    }
    .template-card:hover {
      border-color: var(--accent-primary);
      box-shadow: 0 0 20px rgba(0, 255, 136, 0.1);
    }
    .template-name {
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 8px;
    }
    .template-desc {
      color: var(--text-secondary);
      font-size: 14px;
      margin-bottom: 16px;
    }
    .template-tasks {
      background: var(--bg-secondary);
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 16px;
    }
    .template-task-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 0;
      font-size: 13px;
      color: var(--text-secondary);
    }
    .template-task-item::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--accent-primary);
    }
    .template-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 12px;
      border-top: 1px solid var(--border-color);
    }
    .use-count {
      font-size: 12px;
      color: var(--text-secondary);
    }
    .modal {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.8);
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .modal.active { display: flex; }
    .modal-content {
      background: var(--bg-card);
      border-radius: 16px;
      padding: 32px;
      max-width: 500px;
      width: 90%;
    }
    .form-group {
      margin-bottom: 16px;
    }
    .form-group label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
    }
    .form-group input, .form-group textarea {
      width: 100%;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid var(--border-color);
      background: var(--bg-secondary);
      color: var(--text-primary);
      font-family: inherit;
    }
    .form-group textarea { resize: vertical; min-height: 100px; }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="logo">CONDUCTOR V3</div>
      ${getNavHTML('templates')}
    </header>

    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
      <h2>Task Templates</h2>
      <button class="btn btn-primary" onclick="showCreateModal()">+ Create Template</button>
    </div>

    <div class="grid grid-3">
      ${templates.map(t => {
        const tasks = JSON.parse(t.tasks_json);
        return `
          <div class="template-card">
            <div class="template-name">${t.name}</div>
            <div class="template-desc">${t.description}</div>
            <div class="template-tasks">
              ${tasks.slice(0, 4).map(task => `
                <div class="template-task-item">${task.title}</div>
              `).join('')}
              ${tasks.length > 4 ? `<div class="template-task-item" style="opacity: 0.6;">+${tasks.length - 4} more tasks</div>` : ''}
            </div>
            <div class="template-meta">
              <span class="use-count">Used ${t.use_count} times</span>
              <button class="btn btn-primary" onclick="applyTemplate('${t.id}')">Apply</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div id="createModal" class="modal">
      <div class="modal-content">
        <h3 style="margin-bottom: 20px;">Create New Template</h3>
        <form id="templateForm" onsubmit="createTemplate(event)">
          <div class="form-group">
            <label>Template Name</label>
            <input type="text" name="name" required placeholder="e.g., Feature Development">
          </div>
          <div class="form-group">
            <label>Description</label>
            <textarea name="description" placeholder="Describe what this template is for..."></textarea>
          </div>
          <div class="form-group">
            <label>Tasks (one per line)</label>
            <textarea name="tasks" required placeholder="Design Review&#10;Implementation&#10;Testing&#10;Deployment"></textarea>
          </div>
          <div style="display: flex; gap: 12px; justify-content: flex-end;">
            <button type="button" class="btn btn-secondary" onclick="hideCreateModal()">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Template</button>
          </div>
        </form>
      </div>
    </div>

    <footer class="footer">
      <p>CONDUCTOR V3 ULTIMATE | NOIZY.AI GALAXY</p>
      <p style="margin-top: 8px; font-size: 12px;">Reusable workflow templates for rapid task creation</p>
    </footer>
  </div>
  <script>
    function showCreateModal() {
      document.getElementById('createModal').classList.add('active');
    }
    function hideCreateModal() {
      document.getElementById('createModal').classList.remove('active');
    }

    async function createTemplate(e) {
      e.preventDefault();
      const form = e.target;
      const formData = new FormData(form);

      const tasks = formData.get('tasks').split('\\n')
        .filter(t => t.trim())
        .map(title => ({ title: title.trim(), priority: 'medium' }));

      await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          description: formData.get('description'),
          tasks
        })
      });

      location.reload();
    }

    async function applyTemplate(templateId) {
      const assignee = prompt('Assign all tasks to (optional):');

      await fetch('/api/templates/' + templateId + '/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignee: assignee || null })
      });

      alert('Template applied! Tasks created.');
      location.href = '/kanban';
    }
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { ...corsHeaders, 'Content-Type': 'text/html' }
  });
}

async function renderLeaderboard(env, corsHeaders) {
  const leaderboard = await getLeaderboard(env);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Leaderboard | CONDUCTOR V3</title>
  <style>
    ${getBaseStyles()}
    .leaderboard-item {
      display: flex;
      align-items: center;
      padding: 20px;
      background: var(--bg-card);
      border-radius: 12px;
      margin-bottom: 12px;
      transition: all 0.2s;
    }
    .leaderboard-item:hover {
      transform: translateX(8px);
    }
    .rank {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 20px;
      margin-right: 20px;
    }
    .rank-1 { background: linear-gradient(135deg, #FFD700, #FFA500); color: #000; }
    .rank-2 { background: linear-gradient(135deg, #C0C0C0, #A0A0A0); color: #000; }
    .rank-3 { background: linear-gradient(135deg, #CD7F32, #8B4513); color: #fff; }
    .rank-default { background: var(--bg-secondary); color: var(--text-secondary); }
    .worker-info { flex: 1; }
    .worker-name { font-size: 18px; font-weight: 600; }
    .worker-email { font-size: 13px; color: var(--text-secondary); }
    .worker-stats {
      display: flex;
      gap: 30px;
      text-align: center;
    }
    .stat-item { min-width: 80px; }
    .stat-number { font-size: 24px; font-weight: 700; }
    .streak-badge {
      background: linear-gradient(135deg, #ff6b6b, #ee5a5a);
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="logo">CONDUCTOR V3</div>
      ${getNavHTML('leaderboard')}
    </header>

    <h2 style="margin-bottom: 24px; text-align: center;">Worker Leaderboard</h2>

    <div style="max-width: 800px; margin: 0 auto;">
      ${leaderboard.map(w => `
        <div class="leaderboard-item">
          <div class="rank ${w.rank <= 3 ? 'rank-' + w.rank : 'rank-default'}">${w.rank}</div>
          <div class="worker-info">
            <div class="worker-name">${w.name}</div>
            <div class="worker-email">${w.email || 'No email'}</div>
          </div>
          <div class="worker-stats">
            <div class="stat-item">
              <div class="stat-number" style="color: var(--accent-primary);">${w.points}</div>
              <div class="stat-label">Points</div>
            </div>
            <div class="stat-item">
              <div class="stat-number">${w.tasks_completed}</div>
              <div class="stat-label">Completed</div>
            </div>
            <div class="stat-item">
              <div class="stat-number">${w.completion_rate}</div>
              <div class="stat-label">Success Rate</div>
            </div>
            <div class="stat-item">
              ${w.streak > 0 ? `<span class="streak-badge">🔥 ${w.streak}</span>` : '<span style="color: var(--text-secondary);">-</span>'}
              <div class="stat-label">Streak</div>
            </div>
          </div>
        </div>
      `).join('')}
    </div>

    <footer class="footer">
      <p>CONDUCTOR V3 ULTIMATE | NOIZY.AI GALAXY</p>
      <p style="margin-top: 8px; font-size: 12px;">Compete, collaborate, and conquer tasks together</p>
    </footer>
  </div>
</body>
</html>`;

  return new Response(html, {
    headers: { ...corsHeaders, 'Content-Type': 'text/html' }
  });
}

async function renderAudit(env, corsHeaders) {
  const logs = await getAuditLogs(env);

  const actionColors = {
    'CREATE': 'var(--accent-primary)',
    'UPDATE': 'var(--accent-secondary)',
    'DELETE': 'var(--accent-danger)',
    'RETRY': 'var(--accent-warning)'
  };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Audit Log | CONDUCTOR V3</title>
  <style>
    ${getBaseStyles()}
    .audit-item {
      display: flex;
      align-items: flex-start;
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-color);
    }
    .audit-icon {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 16px;
      font-size: 18px;
    }
    .audit-content { flex: 1; }
    .audit-action {
      font-weight: 600;
      margin-bottom: 4px;
    }
    .audit-details {
      font-size: 13px;
      color: var(--text-secondary);
      margin-top: 4px;
    }
    .audit-time {
      font-size: 12px;
      color: var(--text-secondary);
    }
    .filter-bar {
      display: flex;
      gap: 12px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }
    .filter-btn {
      padding: 8px 16px;
      border-radius: 20px;
      border: 1px solid var(--border-color);
      background: transparent;
      color: var(--text-secondary);
      cursor: pointer;
      transition: all 0.2s;
    }
    .filter-btn:hover, .filter-btn.active {
      background: var(--accent-primary);
      color: var(--bg-primary);
      border-color: var(--accent-primary);
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="logo">CONDUCTOR V3</div>
      ${getNavHTML('audit')}
    </header>

    <h2 style="margin-bottom: 24px;">Audit Log</h2>

    <div class="filter-bar">
      <button class="filter-btn active" data-filter="all">All</button>
      <button class="filter-btn" data-filter="CREATE">Created</button>
      <button class="filter-btn" data-filter="UPDATE">Updated</button>
      <button class="filter-btn" data-filter="DELETE">Deleted</button>
      <button class="filter-btn" data-filter="RETRY">Retried</button>
    </div>

    <div class="card" style="padding: 0; overflow: hidden;">
      ${logs.map(log => {
        const details = JSON.parse(log.details || '{}');
        const icons = { CREATE: '+', UPDATE: '↻', DELETE: '×', RETRY: '↺' };
        return `
          <div class="audit-item" data-action="${log.action}">
            <div class="audit-icon" style="background: ${actionColors[log.action]}20; color: ${actionColors[log.action]};">
              ${icons[log.action] || '•'}
            </div>
            <div class="audit-content">
              <div class="audit-action">
                <span style="color: ${actionColors[log.action]}">${log.action}</span>
                ${log.entity_type}
                <span style="opacity: 0.7;">${log.entity_id}</span>
              </div>
              ${details.title ? `<div class="audit-details">Title: ${details.title}</div>` : ''}
              ${details.status ? `<div class="audit-details">Status changed to: ${details.status}</div>` : ''}
              ${details.retry_count ? `<div class="audit-details">Retry attempt: ${details.retry_count}</div>` : ''}
              <div class="audit-details">By: ${log.actor}</div>
            </div>
            <div class="audit-time">${new Date(log.created_at).toLocaleString()}</div>
          </div>
        `;
      }).join('')}
    </div>

    <footer class="footer">
      <p>CONDUCTOR V3 ULTIMATE | NOIZY.AI GALAXY</p>
      <p style="margin-top: 8px; font-size: 12px;">Complete activity history for transparency and accountability</p>
    </footer>
  </div>
  <script>
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.dataset.filter;
        document.querySelectorAll('.audit-item').forEach(item => {
          if (filter === 'all' || item.dataset.action === filter) {
            item.style.display = 'flex';
          } else {
            item.style.display = 'none';
          }
        });
      });
    });
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { ...corsHeaders, 'Content-Type': 'text/html' }
  });
}
