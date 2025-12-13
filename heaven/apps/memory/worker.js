// ═══════════════════════════════════════════════════════════════════════════════
//
//   ███╗   ███╗███████╗███╗   ███╗ ██████╗ ██████╗ ██╗   ██╗
//   ████╗ ████║██╔════╝████╗ ████║██╔═══██╗██╔══██╗╚██╗ ██╔╝
//   ██╔████╔██║█████╗  ██╔████╔██║██║   ██║██████╔╝ ╚████╔╝
//   ██║╚██╔╝██║██╔══╝  ██║╚██╔╝██║██║   ██║██╔══██╗  ╚██╔╝
//   ██║ ╚═╝ ██║███████╗██║ ╚═╝ ██║╚██████╔╝██║  ██║   ██║
//   ╚═╝     ╚═╝╚══════╝╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝
//
//   NOIZY.AI GALAXY — MEMORY API
//   Projects, Discussions, Code Blocks, Decisions & Todos
//
//   GORUNFREE - Rob Plowman + Claude - December 2025
//
// ═══════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Get the D1 database binding (supports both DB_MEMORY and DB for flexibility)
function getDB(env) {
  return env.DB_MEMORY || env.DB;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors },
  });
}

function error(message, status = 400) {
  return json({ error: message }, status);
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTER
// ═══════════════════════════════════════════════════════════════════════════════

class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, handler) {
    const regex = new RegExp(
      '^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'
    );
    this.routes.push({ method, regex, handler });
  }

  get(pattern, handler) { this.add('GET', pattern, handler); }
  post(pattern, handler) { this.add('POST', pattern, handler); }
  put(pattern, handler) { this.add('PUT', pattern, handler); }
  delete(pattern, handler) { this.add('DELETE', pattern, handler); }

  match(method, path) {
    for (const route of this.routes) {
      if (route.method !== method) continue;
      const match = path.match(route.regex);
      if (match) {
        return { handler: route.handler, params: match.groups || {} };
      }
    }
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// HANDLERS — HEALTH & STATS
// ═══════════════════════════════════════════════════════════════════════════════

async function handleHealth(request, env, params, query) {
  const db = getDB(env);
  const stats = await getStats(db);
  return json({
    status: 'healthy',
    service: 'memory',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    stats,
  });
}

async function handleStats(request, env, params, query) {
  const projectSlug = query.get('project');

  if (projectSlug) {
    const project = await getDB(env).prepare(
      'SELECT id FROM projects WHERE slug = ?'
    ).bind(projectSlug).first();

    if (!project) return error('Project not found', 404);

    const stats = await getDB(env).prepare(`
      SELECT
        (SELECT COUNT(*) FROM discussions WHERE project_id = ?) as discussions,
        (SELECT COUNT(*) FROM code_blocks WHERE project_id = ?) as code_blocks,
        (SELECT COUNT(*) FROM decisions WHERE project_id = ?) as decisions,
        (SELECT COUNT(*) FROM todos WHERE project_id = ? AND completed = 0) as pending_todos,
        (SELECT COUNT(*) FROM todos WHERE project_id = ? AND completed = 1) as completed_todos
    `).bind(project.id, project.id, project.id, project.id, project.id).first();

    return json({ project: projectSlug, ...stats });
  }

  return json(await getStats(env.DB));
}

async function getStats(db) {
  const result = await db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM projects) as projects,
      (SELECT COUNT(*) FROM discussions) as discussions,
      (SELECT COUNT(*) FROM discussions WHERE archived = 0) as active_discussions,
      (SELECT COUNT(*) FROM code_blocks) as code_blocks,
      (SELECT COUNT(*) FROM decisions) as decisions,
      (SELECT COUNT(*) FROM todos WHERE completed = 0) as pending_todos,
      (SELECT COUNT(*) FROM todos WHERE completed = 1) as completed_todos
  `).first();
  return result;
}

// ═══════════════════════════════════════════════════════════════════════════════
// HANDLERS — PROJECTS
// ═══════════════════════════════════════════════════════════════════════════════

async function handleListProjects(request, env, params, query) {
  const projects = await getDB(env).prepare(`
    SELECT
      p.*,
      (SELECT COUNT(*) FROM discussions WHERE project_id = p.id) as discussion_count,
      (SELECT COUNT(*) FROM todos WHERE project_id = p.id AND completed = 0) as pending_todos
    FROM projects p
    ORDER BY p.updated_at DESC
  `).all();

  return json({ projects: projects.results });
}

async function handleCreateProject(request, env, params, query) {
  try {
    const body = await request.json();
    const { name, description, color } = body;

    if (!name) return error('Name is required');

    const slug = slugify(name);

    const result = await getDB(env).prepare(`
      INSERT INTO projects (slug, name, description, color)
      VALUES (?, ?, ?, ?)
    `).bind(slug, name, description || null, color || '#6366f1').run();

    const project = await getDB(env).prepare(
      'SELECT * FROM projects WHERE id = ?'
    ).bind(result.meta.last_row_id).first();

    return json({ project }, 201);
  } catch (err) {
    if (err.message?.includes('UNIQUE constraint')) {
      return error('Project with this name already exists', 409);
    }
    throw err;
  }
}

async function handleGetProject(request, env, params, query) {
  const { slug } = params;

  const project = await getDB(env).prepare(
    'SELECT * FROM projects WHERE slug = ?'
  ).bind(slug).first();

  if (!project) return error('Project not found', 404);

  // Get recent discussions
  const discussions = await getDB(env).prepare(`
    SELECT id, title, type, summary, archived, created_at, updated_at
    FROM discussions
    WHERE project_id = ?
    ORDER BY updated_at DESC
    LIMIT 20
  `).bind(project.id).all();

  // Get stats
  const stats = await getDB(env).prepare(`
    SELECT
      (SELECT COUNT(*) FROM discussions WHERE project_id = ?) as discussions,
      (SELECT COUNT(*) FROM code_blocks WHERE project_id = ?) as code_blocks,
      (SELECT COUNT(*) FROM decisions WHERE project_id = ?) as decisions,
      (SELECT COUNT(*) FROM todos WHERE project_id = ? AND completed = 0) as pending_todos
  `).bind(project.id, project.id, project.id, project.id).first();

  return json({
    project,
    discussions: discussions.results,
    stats,
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// HANDLERS — DISCUSSIONS
// ═══════════════════════════════════════════════════════════════════════════════

async function handleListDiscussions(request, env, params, query) {
  const projectSlug = query.get('project');
  const type = query.get('type');
  const archived = query.get('archived');
  const q = query.get('q');
  const limit = Math.min(parseInt(query.get('limit') || '50'), 100);
  const offset = parseInt(query.get('offset') || '0');

  let sql = `
    SELECT d.*, p.slug as project_slug, p.name as project_name
    FROM discussions d
    JOIN projects p ON d.project_id = p.id
    WHERE 1=1
  `;
  const bindings = [];

  if (projectSlug) {
    sql += ' AND p.slug = ?';
    bindings.push(projectSlug);
  }

  if (type) {
    sql += ' AND d.type = ?';
    bindings.push(type);
  }

  if (archived !== null && archived !== undefined) {
    sql += ' AND d.archived = ?';
    bindings.push(archived === 'true' || archived === '1' ? 1 : 0);
  }

  if (q) {
    sql += ' AND d.id IN (SELECT rowid FROM discussions_fts WHERE discussions_fts MATCH ?)';
    bindings.push(q);
  }

  sql += ' ORDER BY d.updated_at DESC LIMIT ? OFFSET ?';
  bindings.push(limit, offset);

  const discussions = await getDB(env).prepare(sql).bind(...bindings).all();

  return json({ discussions: discussions.results });
}

async function handleCreateDiscussion(request, env, params, query) {
  const body = await request.json();
  const { project_id, project_slug, title, type, content, summary, source } = body;

  if (!title) return error('Title is required');

  let pid = project_id;
  if (!pid && project_slug) {
    const project = await getDB(env).prepare(
      'SELECT id FROM projects WHERE slug = ?'
    ).bind(project_slug).first();
    if (project) pid = project.id;
  }

  if (!pid) return error('Project ID or slug is required');

  const result = await getDB(env).prepare(`
    INSERT INTO discussions (project_id, title, type, content, summary, source)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    pid,
    title,
    type || 'conversation',
    content || null,
    summary || null,
    source || null
  ).run();

  // Update project's updated_at
  await getDB(env).prepare(
    'UPDATE projects SET updated_at = datetime("now") WHERE id = ?'
  ).bind(pid).run();

  const discussion = await getDB(env).prepare(
    'SELECT * FROM discussions WHERE id = ?'
  ).bind(result.meta.last_row_id).first();

  return json({ discussion }, 201);
}

async function handleGetDiscussion(request, env, params, query) {
  const { id } = params;

  const discussion = await getDB(env).prepare(`
    SELECT d.*, p.slug as project_slug, p.name as project_name
    FROM discussions d
    JOIN projects p ON d.project_id = p.id
    WHERE d.id = ?
  `).bind(id).first();

  if (!discussion) return error('Discussion not found', 404);

  // Get code blocks
  const codeBlocks = await getDB(env).prepare(`
    SELECT * FROM code_blocks WHERE discussion_id = ?
    ORDER BY created_at ASC
  `).bind(id).all();

  // Get decisions
  const decisions = await getDB(env).prepare(`
    SELECT * FROM decisions WHERE discussion_id = ?
    ORDER BY created_at ASC
  `).bind(id).all();

  // Get todos
  const todos = await getDB(env).prepare(`
    SELECT * FROM todos WHERE discussion_id = ?
    ORDER BY created_at ASC
  `).bind(id).all();

  return json({
    discussion,
    code_blocks: codeBlocks.results,
    decisions: decisions.results,
    todos: todos.results,
  });
}

async function handleUpdateDiscussion(request, env, params, query) {
  const { id } = params;
  const body = await request.json();
  const { title, type, content, summary } = body;

  const existing = await getDB(env).prepare(
    'SELECT * FROM discussions WHERE id = ?'
  ).bind(id).first();

  if (!existing) return error('Discussion not found', 404);

  await getDB(env).prepare(`
    UPDATE discussions
    SET title = ?, type = ?, content = ?, summary = ?, updated_at = datetime('now')
    WHERE id = ?
  `).bind(
    title || existing.title,
    type || existing.type,
    content !== undefined ? content : existing.content,
    summary !== undefined ? summary : existing.summary,
    id
  ).run();

  // Update project's updated_at
  await getDB(env).prepare(
    'UPDATE projects SET updated_at = datetime("now") WHERE id = ?'
  ).bind(existing.project_id).run();

  const discussion = await getDB(env).prepare(
    'SELECT * FROM discussions WHERE id = ?'
  ).bind(id).first();

  return json({ discussion });
}

async function handleArchiveDiscussion(request, env, params, query) {
  const { id } = params;

  const existing = await getDB(env).prepare(
    'SELECT * FROM discussions WHERE id = ?'
  ).bind(id).first();

  if (!existing) return error('Discussion not found', 404);

  await getDB(env).prepare(`
    UPDATE discussions SET archived = 1, updated_at = datetime('now')
    WHERE id = ?
  `).bind(id).run();

  return json({ success: true, archived: true });
}

// ═══════════════════════════════════════════════════════════════════════════════
// HANDLERS — CODE BLOCKS
// ═══════════════════════════════════════════════════════════════════════════════

async function handleListCodeBlocks(request, env, params, query) {
  const projectSlug = query.get('project');
  const language = query.get('language');
  const q = query.get('q');
  const limit = Math.min(parseInt(query.get('limit') || '50'), 100);
  const offset = parseInt(query.get('offset') || '0');

  let sql = `
    SELECT cb.*, p.slug as project_slug, p.name as project_name,
           d.title as discussion_title
    FROM code_blocks cb
    JOIN projects p ON cb.project_id = p.id
    LEFT JOIN discussions d ON cb.discussion_id = d.id
    WHERE 1=1
  `;
  const bindings = [];

  if (projectSlug) {
    sql += ' AND p.slug = ?';
    bindings.push(projectSlug);
  }

  if (language) {
    sql += ' AND cb.language = ?';
    bindings.push(language);
  }

  if (q) {
    sql += ' AND cb.id IN (SELECT rowid FROM code_blocks_fts WHERE code_blocks_fts MATCH ?)';
    bindings.push(q);
  }

  sql += ' ORDER BY cb.created_at DESC LIMIT ? OFFSET ?';
  bindings.push(limit, offset);

  const codeBlocks = await getDB(env).prepare(sql).bind(...bindings).all();

  return json({ code_blocks: codeBlocks.results });
}

async function handleCreateCodeBlock(request, env, params, query) {
  const body = await request.json();
  const { discussion_id, project_id, project_slug, language, filename, code, description, line_start, line_end } = body;

  if (!code) return error('Code is required');

  let pid = project_id;
  if (!pid && project_slug) {
    const project = await getDB(env).prepare(
      'SELECT id FROM projects WHERE slug = ?'
    ).bind(project_slug).first();
    if (project) pid = project.id;
  }

  // If discussion_id provided, get project from it
  if (!pid && discussion_id) {
    const discussion = await getDB(env).prepare(
      'SELECT project_id FROM discussions WHERE id = ?'
    ).bind(discussion_id).first();
    if (discussion) pid = discussion.project_id;
  }

  if (!pid) return error('Project ID, slug, or discussion_id is required');

  const result = await getDB(env).prepare(`
    INSERT INTO code_blocks (discussion_id, project_id, language, filename, code, description, line_start, line_end)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    discussion_id || null,
    pid,
    language || null,
    filename || null,
    code,
    description || null,
    line_start || null,
    line_end || null
  ).run();

  const codeBlock = await getDB(env).prepare(
    'SELECT * FROM code_blocks WHERE id = ?'
  ).bind(result.meta.last_row_id).first();

  return json({ code_block: codeBlock }, 201);
}

// ═══════════════════════════════════════════════════════════════════════════════
// HANDLERS — DECISIONS
// ═══════════════════════════════════════════════════════════════════════════════

async function handleListDecisions(request, env, params, query) {
  const projectSlug = query.get('project');
  const status = query.get('status');
  const limit = Math.min(parseInt(query.get('limit') || '50'), 100);
  const offset = parseInt(query.get('offset') || '0');

  let sql = `
    SELECT dec.*, p.slug as project_slug, p.name as project_name,
           d.title as discussion_title
    FROM decisions dec
    JOIN projects p ON dec.project_id = p.id
    LEFT JOIN discussions d ON dec.discussion_id = d.id
    WHERE 1=1
  `;
  const bindings = [];

  if (projectSlug) {
    sql += ' AND p.slug = ?';
    bindings.push(projectSlug);
  }

  if (status) {
    sql += ' AND dec.status = ?';
    bindings.push(status);
  }

  sql += ' ORDER BY dec.created_at DESC LIMIT ? OFFSET ?';
  bindings.push(limit, offset);

  const decisions = await getDB(env).prepare(sql).bind(...bindings).all();

  return json({ decisions: decisions.results });
}

async function handleCreateDecision(request, env, params, query) {
  const body = await request.json();
  const { discussion_id, project_id, project_slug, title, description, rationale, status } = body;

  if (!title) return error('Title is required');

  let pid = project_id;
  if (!pid && project_slug) {
    const project = await getDB(env).prepare(
      'SELECT id FROM projects WHERE slug = ?'
    ).bind(project_slug).first();
    if (project) pid = project.id;
  }

  if (!pid && discussion_id) {
    const discussion = await getDB(env).prepare(
      'SELECT project_id FROM discussions WHERE id = ?'
    ).bind(discussion_id).first();
    if (discussion) pid = discussion.project_id;
  }

  if (!pid) return error('Project ID, slug, or discussion_id is required');

  const result = await getDB(env).prepare(`
    INSERT INTO decisions (discussion_id, project_id, title, description, rationale, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    discussion_id || null,
    pid,
    title,
    description || null,
    rationale || null,
    status || 'accepted'
  ).run();

  const decision = await getDB(env).prepare(
    'SELECT * FROM decisions WHERE id = ?'
  ).bind(result.meta.last_row_id).first();

  return json({ decision }, 201);
}

// ═══════════════════════════════════════════════════════════════════════════════
// HANDLERS — TODOS
// ═══════════════════════════════════════════════════════════════════════════════

async function handleListTodos(request, env, params, query) {
  const projectSlug = query.get('project');
  const completed = query.get('completed');
  const priority = query.get('priority');
  const limit = Math.min(parseInt(query.get('limit') || '50'), 100);
  const offset = parseInt(query.get('offset') || '0');

  let sql = `
    SELECT t.*, p.slug as project_slug, p.name as project_name,
           d.title as discussion_title
    FROM todos t
    JOIN projects p ON t.project_id = p.id
    LEFT JOIN discussions d ON t.discussion_id = d.id
    WHERE 1=1
  `;
  const bindings = [];

  if (projectSlug) {
    sql += ' AND p.slug = ?';
    bindings.push(projectSlug);
  }

  // Default to pending todos
  if (completed === undefined || completed === null) {
    sql += ' AND t.completed = 0';
  } else if (completed !== 'all') {
    sql += ' AND t.completed = ?';
    bindings.push(completed === 'true' || completed === '1' ? 1 : 0);
  }

  if (priority) {
    sql += ' AND t.priority = ?';
    bindings.push(priority);
  }

  sql += ` ORDER BY
    CASE t.priority
      WHEN 'critical' THEN 1
      WHEN 'high' THEN 2
      WHEN 'medium' THEN 3
      WHEN 'low' THEN 4
    END,
    t.created_at DESC
    LIMIT ? OFFSET ?`;
  bindings.push(limit, offset);

  const todos = await getDB(env).prepare(sql).bind(...bindings).all();

  return json({ todos: todos.results });
}

async function handleCreateTodo(request, env, params, query) {
  const body = await request.json();
  const { discussion_id, project_id, project_slug, content, priority } = body;

  if (!content) return error('Content is required');

  let pid = project_id;
  if (!pid && project_slug) {
    const project = await getDB(env).prepare(
      'SELECT id FROM projects WHERE slug = ?'
    ).bind(project_slug).first();
    if (project) pid = project.id;
  }

  if (!pid && discussion_id) {
    const discussion = await getDB(env).prepare(
      'SELECT project_id FROM discussions WHERE id = ?'
    ).bind(discussion_id).first();
    if (discussion) pid = discussion.project_id;
  }

  if (!pid) return error('Project ID, slug, or discussion_id is required');

  const result = await getDB(env).prepare(`
    INSERT INTO todos (discussion_id, project_id, content, priority)
    VALUES (?, ?, ?, ?)
  `).bind(
    discussion_id || null,
    pid,
    content,
    priority || 'medium'
  ).run();

  const todo = await getDB(env).prepare(
    'SELECT * FROM todos WHERE id = ?'
  ).bind(result.meta.last_row_id).first();

  return json({ todo }, 201);
}

async function handleCompleteTodo(request, env, params, query) {
  const { id } = params;

  const existing = await getDB(env).prepare(
    'SELECT * FROM todos WHERE id = ?'
  ).bind(id).first();

  if (!existing) return error('Todo not found', 404);

  await getDB(env).prepare(`
    UPDATE todos SET completed = 1, completed_at = datetime('now')
    WHERE id = ?
  `).bind(id).run();

  const todo = await getDB(env).prepare(
    'SELECT * FROM todos WHERE id = ?'
  ).bind(id).first();

  return json({ todo });
}

async function handleDeleteTodo(request, env, params, query) {
  const { id } = params;

  const existing = await getDB(env).prepare(
    'SELECT * FROM todos WHERE id = ?'
  ).bind(id).first();

  if (!existing) return error('Todo not found', 404);

  await getDB(env).prepare('DELETE FROM todos WHERE id = ?').bind(id).run();

  return json({ success: true, deleted: true });
}

// ═══════════════════════════════════════════════════════════════════════════════
// HANDLERS — SEARCH & TIMELINE
// ═══════════════════════════════════════════════════════════════════════════════

async function handleSearch(request, env, params, query) {
  const q = query.get('q');
  const limit = Math.min(parseInt(query.get('limit') || '20'), 50);

  if (!q) return error('Query parameter "q" is required');

  // Search discussions
  const discussions = await getDB(env).prepare(`
    SELECT d.id, d.title, d.type, d.summary, d.created_at,
           p.slug as project_slug, p.name as project_name,
           'discussion' as result_type
    FROM discussions d
    JOIN projects p ON d.project_id = p.id
    WHERE d.id IN (SELECT rowid FROM discussions_fts WHERE discussions_fts MATCH ?)
    LIMIT ?
  `).bind(q, limit).all();

  // Search code blocks
  const codeBlocks = await getDB(env).prepare(`
    SELECT cb.id, cb.filename, cb.language, cb.description, cb.created_at,
           p.slug as project_slug, p.name as project_name,
           'code_block' as result_type
    FROM code_blocks cb
    JOIN projects p ON cb.project_id = p.id
    WHERE cb.id IN (SELECT rowid FROM code_blocks_fts WHERE code_blocks_fts MATCH ?)
    LIMIT ?
  `).bind(q, limit).all();

  return json({
    query: q,
    results: {
      discussions: discussions.results,
      code_blocks: codeBlocks.results,
    },
    total: discussions.results.length + codeBlocks.results.length,
  });
}

async function handleTimeline(request, env, params, query) {
  const days = Math.min(parseInt(query.get('days') || '30'), 90);
  const projectSlug = query.get('project');

  let projectFilter = '';
  const bindings = [days];

  if (projectSlug) {
    projectFilter = 'AND p.slug = ?';
    bindings.push(projectSlug);
  }

  const discussions = await getDB(env).prepare(`
    SELECT d.id, d.title, d.type, d.created_at,
           p.slug as project_slug, p.name as project_name,
           'discussion' as event_type
    FROM discussions d
    JOIN projects p ON d.project_id = p.id
    WHERE d.created_at >= datetime('now', '-' || ? || ' days')
    ${projectFilter}
  `).bind(...bindings).all();

  const decisions = await getDB(env).prepare(`
    SELECT dec.id, dec.title, dec.status, dec.created_at,
           p.slug as project_slug, p.name as project_name,
           'decision' as event_type
    FROM decisions dec
    JOIN projects p ON dec.project_id = p.id
    WHERE dec.created_at >= datetime('now', '-' || ? || ' days')
    ${projectFilter}
  `).bind(...bindings).all();

  const completedTodos = await getDB(env).prepare(`
    SELECT t.id, t.content, t.completed_at as created_at,
           p.slug as project_slug, p.name as project_name,
           'todo_completed' as event_type
    FROM todos t
    JOIN projects p ON t.project_id = p.id
    WHERE t.completed = 1
    AND t.completed_at >= datetime('now', '-' || ? || ' days')
    ${projectFilter}
  `).bind(...bindings).all();

  // Combine and sort by date
  const events = [
    ...discussions.results,
    ...decisions.results,
    ...completedTodos.results,
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return json({
    days,
    events,
    total: events.length,
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// HANDLERS — BULK INGEST
// ═══════════════════════════════════════════════════════════════════════════════

async function handleIngest(request, env, params, query) {
  const body = await request.json();
  const { project_slug, project_id, title, content, source, extract_code, extract_todos, extract_decisions } = body;

  if (!content) return error('Content is required');
  if (!title) return error('Title is required');

  let pid = project_id;
  if (!pid && project_slug) {
    const project = await getDB(env).prepare(
      'SELECT id FROM projects WHERE slug = ?'
    ).bind(project_slug).first();
    if (project) pid = project.id;
  }

  if (!pid) return error('Project ID or slug is required');

  // Create discussion
  const discussionResult = await getDB(env).prepare(`
    INSERT INTO discussions (project_id, title, type, content, source)
    VALUES (?, ?, 'conversation', ?, ?)
  `).bind(pid, title, content, source || 'import').run();

  const discussionId = discussionResult.meta.last_row_id;

  const extracted = {
    code_blocks: [],
    todos: [],
    decisions: [],
  };

  // Extract code blocks
  if (extract_code !== false) {
    const codeRegex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;
    while ((match = codeRegex.exec(content)) !== null) {
      const language = match[1] || null;
      const code = match[2].trim();

      if (code.length > 10) {
        const cbResult = await getDB(env).prepare(`
          INSERT INTO code_blocks (discussion_id, project_id, language, code)
          VALUES (?, ?, ?, ?)
        `).bind(discussionId, pid, language, code).run();

        extracted.code_blocks.push({
          id: cbResult.meta.last_row_id,
          language,
          length: code.length,
        });
      }
    }
  }

  // Extract todos (look for TODO:, - [ ], etc.)
  if (extract_todos !== false) {
    const todoPatterns = [
      /TODO:\s*(.+)/gi,
      /- \[ \]\s*(.+)/g,
      /\* \[ \]\s*(.+)/g,
      /FIXME:\s*(.+)/gi,
    ];

    for (const pattern of todoPatterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const todoContent = match[1].trim();
        if (todoContent.length > 3) {
          const todoResult = await getDB(env).prepare(`
            INSERT INTO todos (discussion_id, project_id, content)
            VALUES (?, ?, ?)
          `).bind(discussionId, pid, todoContent).run();

          extracted.todos.push({
            id: todoResult.meta.last_row_id,
            content: todoContent,
          });
        }
      }
    }
  }

  // Extract decisions (look for DECISION:, decided:, etc.)
  if (extract_decisions !== false) {
    const decisionPatterns = [
      /DECISION:\s*(.+)/gi,
      /DECIDED:\s*(.+)/gi,
      /We decided to\s+(.+)/gi,
    ];

    for (const pattern of decisionPatterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const decisionTitle = match[1].trim();
        if (decisionTitle.length > 5) {
          const decResult = await getDB(env).prepare(`
            INSERT INTO decisions (discussion_id, project_id, title)
            VALUES (?, ?, ?)
          `).bind(discussionId, pid, decisionTitle).run();

          extracted.decisions.push({
            id: decResult.meta.last_row_id,
            title: decisionTitle,
          });
        }
      }
    }
  }

  // Update project's updated_at
  await getDB(env).prepare(
    'UPDATE projects SET updated_at = datetime("now") WHERE id = ?'
  ).bind(pid).run();

  return json({
    discussion_id: discussionId,
    extracted,
  }, 201);
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════════════════════

const router = new Router();

// Health & Stats
router.get('/api/health', handleHealth);
router.get('/api/stats', handleStats);

// Projects
router.get('/api/projects', handleListProjects);
router.post('/api/projects', handleCreateProject);
router.get('/api/projects/:slug', handleGetProject);

// Discussions
router.get('/api/discussions', handleListDiscussions);
router.post('/api/discussions', handleCreateDiscussion);
router.get('/api/discussions/:id', handleGetDiscussion);
router.put('/api/discussions/:id', handleUpdateDiscussion);
router.post('/api/discussions/:id/archive', handleArchiveDiscussion);

// Code Blocks
router.get('/api/code', handleListCodeBlocks);
router.post('/api/code', handleCreateCodeBlock);

// Decisions
router.get('/api/decisions', handleListDecisions);
router.post('/api/decisions', handleCreateDecision);

// Todos
router.get('/api/todos', handleListTodos);
router.post('/api/todos', handleCreateTodo);
router.post('/api/todos/:id/complete', handleCompleteTodo);
router.delete('/api/todos/:id', handleDeleteTodo);

// Search & Timeline
router.get('/api/search', handleSearch);
router.get('/api/timeline', handleTimeline);

// Bulk Ingest
router.post('/api/ingest', handleIngest);

export default {
  async fetch(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: cors });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const query = url.searchParams;

    // Match route
    const match = router.match(request.method, path);

    if (match) {
      try {
        return await match.handler(request, env, match.params, query);
      } catch (err) {
        console.error('Handler error:', err);
        return error(`Internal error: ${err.message}`, 500);
      }
    }

    // 404 for unmatched API routes
    if (path.startsWith('/api/')) {
      return error('Not found', 404);
    }

    // Return simple info page for root
    return new Response(`
<!DOCTYPE html>
<html>
<head>
  <title>NOIZY.AI Memory API</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; background: #0a0a0f; color: #e0e0e0; }
    h1 { color: #6366f1; }
    code { background: #1a1a2e; padding: 2px 6px; border-radius: 4px; }
    pre { background: #1a1a2e; padding: 15px; border-radius: 8px; overflow-x: auto; }
    a { color: #818cf8; }
  </style>
</head>
<body>
  <h1>NOIZY.AI Memory API</h1>
  <p>Projects, Discussions, Code Blocks, Decisions & Todos</p>

  <h2>Endpoints</h2>
  <pre>
GET  /api/health                    - Health check & stats
GET  /api/stats                     - Detailed statistics

GET  /api/projects                  - List all projects
POST /api/projects                  - Create project
GET  /api/projects/:slug            - Project detail + discussions

GET  /api/discussions               - List discussions
POST /api/discussions               - Create discussion
GET  /api/discussions/:id           - Get with code blocks & decisions
PUT  /api/discussions/:id           - Update discussion
POST /api/discussions/:id/archive   - Archive discussion

POST /api/ingest                    - Bulk import conversation text

GET  /api/code                      - List code blocks
POST /api/code                      - Add code block

GET  /api/decisions                 - List decisions
POST /api/decisions                 - Add decision

GET  /api/todos                     - List pending todos
POST /api/todos                     - Add todo
POST /api/todos/:id/complete        - Mark done
DELETE /api/todos/:id               - Delete todo

GET  /api/search?q=...              - Full-text search
GET  /api/timeline?days=30          - Activity timeline
  </pre>

  <p>GORUNFREE - <a href="https://noizy.ai">noizy.ai</a></p>
</body>
</html>
    `, {
      headers: { 'Content-Type': 'text/html' },
    });
  },
};
