/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗   ██╗ █████╗ ██╗     ██╗██████╗  █████╗ ████████╗ ██████╗ ██████╗
 *   ██║   ██║██╔══██╗██║     ██║██╔══██╗██╔══██╗╚══██╔══╝██╔═══██╗██╔══██╗
 *   ██║   ██║███████║██║     ██║██║  ██║███████║   ██║   ██║   ██║██████╔╝
 *   ╚██╗ ██╔╝██╔══██║██║     ██║██║  ██║██╔══██║   ██║   ██║   ██║██╔══██╗
 *    ╚████╔╝ ██║  ██║███████╗██║██████╔╝██║  ██║   ██║   ╚██████╔╝██║  ██║
 *     ╚═══╝  ╚═╝  ╚═╝╚══════╝╚═╝╚═════╝ ╚═╝  ╚═╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝
 *
 *   VALIDATOR V2 ULTIMATE — CODE QUALITY GUARDIAN
 *
 *   Supported Languages (10):
 *     - JavaScript / TypeScript
 *     - Python
 *     - HTML / CSS
 *     - SQL
 *     - JSON / YAML
 *     - Markdown
 *     - Shell/Bash
 *
 *   Features:
 *     - Syntax validation for all languages
 *     - Security vulnerability scanning (OWASP Top 10)
 *     - Accessibility checks (WCAG 2.1)
 *     - Code metrics (complexity, LOC, etc.)
 *     - Auto-blocks bad code in CONDUCTOR
 *
 *   "Quality Code is Happy Code"
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export default {
  async fetch(request, env, ctx) {
    return handleValidator(request, env, ctx);
  }
};

export async function handleValidator(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Main validation endpoint
    if (path === '/api/validate' && method === 'POST') {
      const body = await request.json();
      const result = await validateCode(body);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Batch validation
    if (path === '/api/validate/batch' && method === 'POST') {
      const body = await request.json();
      const results = await validateBatch(body.files);
      return new Response(JSON.stringify({ success: true, results }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Security scan only
    if (path === '/api/security' && method === 'POST') {
      const body = await request.json();
      const result = await securityScan(body.code, body.language);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Accessibility check (HTML only)
    if (path === '/api/accessibility' && method === 'POST') {
      const body = await request.json();
      const result = await accessibilityCheck(body.code);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Code metrics
    if (path === '/api/metrics' && method === 'POST') {
      const body = await request.json();
      const result = await calculateMetrics(body.code, body.language);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Supported languages
    if (path === '/api/languages' && method === 'GET') {
      return new Response(JSON.stringify({
        languages: SUPPORTED_LANGUAGES,
        version: 'V2 Ultimate'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // UI Dashboard
    if (path === '/' || path === '/dashboard') {
      return renderDashboard(corsHeaders);
    }

    // 404
    return new Response(JSON.stringify({ error: 'Not Found' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({
      error: 'Validator Error',
      message: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// SUPPORTED LANGUAGES
// ═══════════════════════════════════════════════════════════════════════════════

const SUPPORTED_LANGUAGES = [
  { id: 'javascript', name: 'JavaScript', extensions: ['.js', '.mjs', '.cjs'] },
  { id: 'typescript', name: 'TypeScript', extensions: ['.ts', '.tsx'] },
  { id: 'python', name: 'Python', extensions: ['.py', '.pyw'] },
  { id: 'html', name: 'HTML', extensions: ['.html', '.htm'] },
  { id: 'css', name: 'CSS', extensions: ['.css', '.scss', '.sass'] },
  { id: 'sql', name: 'SQL', extensions: ['.sql'] },
  { id: 'json', name: 'JSON', extensions: ['.json'] },
  { id: 'yaml', name: 'YAML', extensions: ['.yaml', '.yml'] },
  { id: 'markdown', name: 'Markdown', extensions: ['.md', '.markdown'] },
  { id: 'shell', name: 'Shell/Bash', extensions: ['.sh', '.bash'] }
];

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN VALIDATION
// ═══════════════════════════════════════════════════════════════════════════════

async function validateCode({ code, language, options = {} }) {
  const lang = language?.toLowerCase() || detectLanguage(code);

  const result = {
    success: true,
    language: lang,
    valid: true,
    issues: [],
    warnings: [],
    security: { passed: true, vulnerabilities: [] },
    accessibility: { passed: true, issues: [] },
    metrics: {},
    timestamp: new Date().toISOString(),
    shouldBlock: false
  };

  // Syntax validation
  const syntaxResult = validateSyntax(code, lang);
  if (!syntaxResult.valid) {
    result.valid = false;
    result.issues.push(...syntaxResult.errors);
  }
  result.warnings.push(...(syntaxResult.warnings || []));

  // Security scan
  if (options.security !== false) {
    const security = await securityScan(code, lang);
    result.security = security;
    if (!security.passed) {
      result.shouldBlock = security.vulnerabilities.some(v => v.severity === 'critical' || v.severity === 'high');
    }
  }

  // Accessibility (HTML only)
  if (lang === 'html' && options.accessibility !== false) {
    const a11y = await accessibilityCheck(code);
    result.accessibility = a11y;
  }

  // Code metrics
  if (options.metrics !== false) {
    result.metrics = calculateMetrics(code, lang);
  }

  // Determine if code should be blocked
  if (result.issues.length > 0 || result.shouldBlock) {
    result.success = false;
  }

  return result;
}

async function validateBatch(files) {
  const results = [];
  for (const file of files) {
    const result = await validateCode({
      code: file.content,
      language: file.language || detectLanguage(file.content, file.name)
    });
    results.push({
      filename: file.name,
      ...result
    });
  }
  return results;
}

// ═══════════════════════════════════════════════════════════════════════════════
// LANGUAGE DETECTION
// ═══════════════════════════════════════════════════════════════════════════════

function detectLanguage(code, filename = '') {
  // Check filename extension first
  if (filename) {
    const ext = '.' + filename.split('.').pop().toLowerCase();
    for (const lang of SUPPORTED_LANGUAGES) {
      if (lang.extensions.includes(ext)) {
        return lang.id;
      }
    }
  }

  // Pattern-based detection
  if (code.includes('<!DOCTYPE html') || code.match(/<html[\s>]/i)) {
    return 'html';
  }
  if (code.match(/^---\s*$/m) || code.match(/^\w+:\s+/m)) {
    return 'yaml';
  }
  if (code.trim().startsWith('{') || code.trim().startsWith('[')) {
    try {
      JSON.parse(code);
      return 'json';
    } catch (e) {}
  }
  if (code.match(/^#!\/.*\b(bash|sh)\b/)) {
    return 'shell';
  }
  if (code.match(/\bdef\s+\w+\s*\(/) || code.match(/\bimport\s+\w+/)) {
    return 'python';
  }
  if (code.match(/\bSELECT\b.*\bFROM\b/i) || code.match(/\bINSERT\s+INTO\b/i)) {
    return 'sql';
  }
  if (code.match(/^#+\s+/m) || code.match(/\[.+\]\(.+\)/)) {
    return 'markdown';
  }
  if (code.match(/\{[\s\S]*\}/)) {
    if (code.match(/:\s*function\s*\(/) || code.match(/=>\s*\{/) || code.match(/\bconst\b|\blet\b|\bvar\b/)) {
      if (code.match(/:\s*(string|number|boolean|any)\b/) || code.match(/<\w+>/)) {
        return 'typescript';
      }
      return 'javascript';
    }
    if (code.match(/^[\.\#]?\w+\s*\{/m)) {
      return 'css';
    }
  }

  return 'javascript'; // Default
}

// ═══════════════════════════════════════════════════════════════════════════════
// SYNTAX VALIDATION
// ═══════════════════════════════════════════════════════════════════════════════

function validateSyntax(code, language) {
  const result = { valid: true, errors: [], warnings: [] };

  switch (language) {
    case 'javascript':
    case 'typescript':
      return validateJavaScript(code, language === 'typescript');

    case 'python':
      return validatePython(code);

    case 'html':
      return validateHTML(code);

    case 'css':
      return validateCSS(code);

    case 'sql':
      return validateSQL(code);

    case 'json':
      return validateJSON(code);

    case 'yaml':
      return validateYAML(code);

    case 'markdown':
      return validateMarkdown(code);

    case 'shell':
      return validateShell(code);

    default:
      return result;
  }
}

function validateJavaScript(code, isTypeScript = false) {
  const result = { valid: true, errors: [], warnings: [] };

  // Check balanced braces
  let braces = 0, brackets = 0, parens = 0;
  let inString = false;
  let stringChar = '';

  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const prev = code[i - 1];

    if (!inString) {
      if ((char === '"' || char === "'" || char === '`') && prev !== '\\') {
        inString = true;
        stringChar = char;
      } else {
        if (char === '{') braces++;
        else if (char === '}') braces--;
        else if (char === '[') brackets++;
        else if (char === ']') brackets--;
        else if (char === '(') parens++;
        else if (char === ')') parens--;
      }
    } else if (char === stringChar && prev !== '\\') {
      inString = false;
    }
  }

  if (braces !== 0) {
    result.valid = false;
    result.errors.push({ line: 0, message: `Unbalanced braces: ${braces > 0 ? 'missing }' : 'extra }'}`, severity: 'error' });
  }
  if (brackets !== 0) {
    result.valid = false;
    result.errors.push({ line: 0, message: `Unbalanced brackets: ${brackets > 0 ? 'missing ]' : 'extra ]'}`, severity: 'error' });
  }
  if (parens !== 0) {
    result.valid = false;
    result.errors.push({ line: 0, message: `Unbalanced parentheses: ${parens > 0 ? 'missing )' : 'extra )'}`, severity: 'error' });
  }

  // Check for common issues
  const lines = code.split('\n');
  lines.forEach((line, idx) => {
    // console.log left in code
    if (line.match(/console\.log\(/)) {
      result.warnings.push({ line: idx + 1, message: 'console.log statement found', severity: 'warning' });
    }

    // debugger statement
    if (line.match(/^\s*debugger\s*;?\s*$/)) {
      result.warnings.push({ line: idx + 1, message: 'debugger statement found', severity: 'warning' });
    }

    // var usage
    if (line.match(/\bvar\s+/)) {
      result.warnings.push({ line: idx + 1, message: 'Consider using let/const instead of var', severity: 'info' });
    }

    // == instead of ===
    if (line.match(/[^=!]==[^=]/)) {
      result.warnings.push({ line: idx + 1, message: 'Consider using === instead of ==', severity: 'info' });
    }
  });

  return result;
}

function validatePython(code) {
  const result = { valid: true, errors: [], warnings: [] };
  const lines = code.split('\n');
  let indentStack = [0];
  let inMultilineString = false;

  lines.forEach((line, idx) => {
    // Skip empty lines and comments
    if (line.trim() === '' || line.trim().startsWith('#')) return;

    // Check for multiline strings
    const tripleQuotes = (line.match(/"""|'''/g) || []).length;
    if (tripleQuotes % 2 !== 0) {
      inMultilineString = !inMultilineString;
    }
    if (inMultilineString) return;

    // Check indentation consistency
    const indent = line.match(/^(\s*)/)[1].length;
    const expectedIndent = indentStack[indentStack.length - 1];

    if (indent > expectedIndent) {
      if ((indent - expectedIndent) % 4 !== 0 && (indent - expectedIndent) % 2 !== 0) {
        result.warnings.push({ line: idx + 1, message: 'Inconsistent indentation', severity: 'warning' });
      }
      indentStack.push(indent);
    } else if (indent < expectedIndent) {
      while (indentStack.length > 1 && indentStack[indentStack.length - 1] > indent) {
        indentStack.pop();
      }
    }

    // Check for missing colons after control structures
    if (line.match(/^\s*(if|elif|else|for|while|def|class|try|except|finally|with)\b/) && !line.trim().endsWith(':')) {
      if (!line.includes(':')) {
        result.errors.push({ line: idx + 1, message: 'Missing colon after control structure', severity: 'error' });
        result.valid = false;
      }
    }

    // Print function without parentheses (Python 2 style)
    if (line.match(/\bprint\s+[^(]/)) {
      result.errors.push({ line: idx + 1, message: 'print requires parentheses in Python 3', severity: 'error' });
      result.valid = false;
    }
  });

  return result;
}

function validateHTML(code) {
  const result = { valid: true, errors: [], warnings: [] };

  // Check for unclosed tags
  const tagStack = [];
  const selfClosing = ['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'param', 'source', 'track', 'wbr'];

  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*\/?>/g;
  let match;

  while ((match = tagRegex.exec(code)) !== null) {
    const fullTag = match[0];
    const tagName = match[1].toLowerCase();

    if (fullTag.startsWith('</')) {
      // Closing tag
      if (tagStack.length === 0 || tagStack[tagStack.length - 1].name !== tagName) {
        result.errors.push({ message: `Unexpected closing tag </${tagName}>`, severity: 'error' });
        result.valid = false;
      } else {
        tagStack.pop();
      }
    } else if (!fullTag.endsWith('/>') && !selfClosing.includes(tagName)) {
      // Opening tag
      tagStack.push({ name: tagName, pos: match.index });
    }
  }

  if (tagStack.length > 0) {
    tagStack.forEach(tag => {
      result.errors.push({ message: `Unclosed tag <${tag.name}>`, severity: 'error' });
    });
    result.valid = false;
  }

  // Check for common issues
  if (!code.includes('<!DOCTYPE')) {
    result.warnings.push({ message: 'Missing DOCTYPE declaration', severity: 'warning' });
  }

  if (code.includes('<html') && !code.match(/<html[^>]*lang=/i)) {
    result.warnings.push({ message: 'HTML element missing lang attribute', severity: 'warning' });
  }

  return result;
}

function validateCSS(code) {
  const result = { valid: true, errors: [], warnings: [] };

  // Check balanced braces
  let braces = 0;
  let inComment = false;
  let inString = false;

  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const next = code[i + 1];

    if (!inString && char === '/' && next === '*') {
      inComment = true;
      i++;
    } else if (inComment && char === '*' && next === '/') {
      inComment = false;
      i++;
    } else if (!inComment) {
      if ((char === '"' || char === "'") && code[i - 1] !== '\\') {
        inString = !inString;
      } else if (!inString) {
        if (char === '{') braces++;
        else if (char === '}') braces--;
      }
    }
  }

  if (braces !== 0) {
    result.valid = false;
    result.errors.push({ message: 'Unbalanced braces in CSS', severity: 'error' });
  }

  // Check for common issues
  const lines = code.split('\n');
  lines.forEach((line, idx) => {
    // !important overuse
    if (line.includes('!important')) {
      result.warnings.push({ line: idx + 1, message: 'Use of !important may cause specificity issues', severity: 'info' });
    }

    // ID selectors
    if (line.match(/^#\w+\s*\{/)) {
      result.warnings.push({ line: idx + 1, message: 'ID selectors have high specificity - consider using classes', severity: 'info' });
    }
  });

  return result;
}

function validateSQL(code) {
  const result = { valid: true, errors: [], warnings: [] };

  // Check for basic syntax
  const upperCode = code.toUpperCase();

  // SELECT without FROM
  if (upperCode.match(/\bSELECT\b/) && !upperCode.match(/\bFROM\b/) && !upperCode.match(/SELECT\s+\d+/)) {
    result.errors.push({ message: 'SELECT statement missing FROM clause', severity: 'error' });
    result.valid = false;
  }

  // Unclosed quotes
  const singleQuotes = (code.match(/'/g) || []).length;
  if (singleQuotes % 2 !== 0) {
    result.errors.push({ message: 'Unclosed string literal (single quote)', severity: 'error' });
    result.valid = false;
  }

  // Common security warnings
  if (code.match(/\*\s+FROM/i)) {
    result.warnings.push({ message: 'SELECT * may return unnecessary data', severity: 'info' });
  }

  return result;
}

function validateJSON(code) {
  const result = { valid: true, errors: [], warnings: [] };

  try {
    JSON.parse(code);
  } catch (e) {
    result.valid = false;
    result.errors.push({ message: `JSON parse error: ${e.message}`, severity: 'error' });
  }

  return result;
}

function validateYAML(code) {
  const result = { valid: true, errors: [], warnings: [] };
  const lines = code.split('\n');

  let currentIndent = 0;
  lines.forEach((line, idx) => {
    if (line.trim() === '' || line.trim().startsWith('#')) return;

    const leadingSpaces = line.match(/^(\s*)/)[1].length;

    // Check for tabs
    if (line.includes('\t')) {
      result.errors.push({ line: idx + 1, message: 'YAML should use spaces, not tabs', severity: 'error' });
      result.valid = false;
    }

    // Check indentation is consistent (usually 2 spaces)
    if (leadingSpaces > 0 && leadingSpaces % 2 !== 0) {
      result.warnings.push({ line: idx + 1, message: 'YAML indentation should be even (typically 2 spaces)', severity: 'warning' });
    }
  });

  return result;
}

function validateMarkdown(code) {
  const result = { valid: true, errors: [], warnings: [] };
  const lines = code.split('\n');

  lines.forEach((line, idx) => {
    // Check for broken links
    const linkMatches = line.matchAll(/\[([^\]]*)\]\(([^)]*)\)/g);
    for (const match of linkMatches) {
      if (!match[2] || match[2].trim() === '') {
        result.warnings.push({ line: idx + 1, message: 'Empty link URL', severity: 'warning' });
      }
    }

    // Check for images without alt text
    const imgMatches = line.matchAll(/!\[([^\]]*)\]\(([^)]*)\)/g);
    for (const match of imgMatches) {
      if (!match[1] || match[1].trim() === '') {
        result.warnings.push({ line: idx + 1, message: 'Image missing alt text', severity: 'warning' });
      }
    }
  });

  return result;
}

function validateShell(code) {
  const result = { valid: true, errors: [], warnings: [] };
  const lines = code.split('\n');

  let inHeredoc = false;
  let heredocEnd = '';

  lines.forEach((line, idx) => {
    // Track heredocs
    const heredocMatch = line.match(/<<-?\s*['"]?(\w+)['"]?/);
    if (heredocMatch) {
      inHeredoc = true;
      heredocEnd = heredocMatch[1];
    }
    if (inHeredoc && line.trim() === heredocEnd) {
      inHeredoc = false;
    }
    if (inHeredoc) return;

    // Check for common issues
    if (line.match(/\bsudo\b/)) {
      result.warnings.push({ line: idx + 1, message: 'sudo usage detected - ensure this is intentional', severity: 'warning' });
    }

    if (line.match(/rm\s+-rf?\s+[\/\*]/)) {
      result.warnings.push({ line: idx + 1, message: 'Potentially dangerous rm command', severity: 'warning' });
    }

    // Unquoted variables
    if (line.match(/\$\w+[^"]/) && !line.match(/\$\{\w+\}/) && !line.includes('"$')) {
      result.warnings.push({ line: idx + 1, message: 'Consider quoting variable expansions', severity: 'info' });
    }
  });

  return result;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECURITY SCANNING
// ═══════════════════════════════════════════════════════════════════════════════

async function securityScan(code, language) {
  const result = {
    passed: true,
    vulnerabilities: [],
    score: 100
  };

  const vulnerabilities = [];

  // Universal security checks
  const universalChecks = [
    { pattern: /password\s*=\s*['"][^'"]+['"]/, message: 'Hardcoded password detected', severity: 'critical', id: 'A07:2021' },
    { pattern: /api[_-]?key\s*=\s*['"][^'"]+['"]/, message: 'Hardcoded API key detected', severity: 'critical', id: 'A07:2021' },
    { pattern: /secret\s*=\s*['"][^'"]+['"]/, message: 'Hardcoded secret detected', severity: 'critical', id: 'A07:2021' },
    { pattern: /Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/, message: 'Hardcoded JWT token detected', severity: 'high', id: 'A07:2021' },
    { pattern: /-----BEGIN\s+(RSA\s+)?PRIVATE\s+KEY-----/, message: 'Private key in source code', severity: 'critical', id: 'A07:2021' },
  ];

  // Language-specific checks
  const jsChecks = [
    { pattern: /eval\s*\(/, message: 'eval() is dangerous - can execute arbitrary code', severity: 'high', id: 'A03:2021' },
    { pattern: /innerHTML\s*=/, message: 'innerHTML can lead to XSS vulnerabilities', severity: 'medium', id: 'A03:2021' },
    { pattern: /document\.write\s*\(/, message: 'document.write can lead to XSS', severity: 'medium', id: 'A03:2021' },
    { pattern: /new\s+Function\s*\(/, message: 'Function constructor can execute arbitrary code', severity: 'high', id: 'A03:2021' },
    { pattern: /\$\{.*\}.*sql|query.*\$\{/, message: 'Potential SQL injection via template literal', severity: 'high', id: 'A03:2021' },
    { pattern: /localStorage\.setItem.*password|sessionStorage\.setItem.*password/, message: 'Storing sensitive data in browser storage', severity: 'medium', id: 'A02:2021' },
    { pattern: /dangerouslySetInnerHTML/, message: 'React dangerouslySetInnerHTML can cause XSS', severity: 'medium', id: 'A03:2021' },
  ];

  const pythonChecks = [
    { pattern: /exec\s*\(/, message: 'exec() can execute arbitrary code', severity: 'high', id: 'A03:2021' },
    { pattern: /eval\s*\(/, message: 'eval() can execute arbitrary code', severity: 'high', id: 'A03:2021' },
    { pattern: /pickle\.loads?\s*\(/, message: 'pickle can execute arbitrary code during deserialization', severity: 'high', id: 'A08:2021' },
    { pattern: /subprocess\..*shell\s*=\s*True/, message: 'Shell=True in subprocess can lead to command injection', severity: 'high', id: 'A03:2021' },
    { pattern: /os\.system\s*\(/, message: 'os.system can lead to command injection', severity: 'medium', id: 'A03:2021' },
    { pattern: /yaml\.load\s*\([^)]*Loader\s*=\s*None/, message: 'Unsafe YAML loading', severity: 'high', id: 'A08:2021' },
  ];

  const sqlChecks = [
    { pattern: /'\s*\+\s*\w+\s*\+\s*'|"\s*\+\s*\w+\s*\+\s*"/, message: 'String concatenation in SQL - potential SQL injection', severity: 'high', id: 'A03:2021' },
    { pattern: /GRANT\s+ALL/, message: 'Granting all privileges may be overly permissive', severity: 'medium', id: 'A01:2021' },
    { pattern: /DROP\s+(TABLE|DATABASE)/i, message: 'Destructive SQL command detected', severity: 'warning', id: 'A05:2021' },
  ];

  const htmlChecks = [
    { pattern: /javascript:/i, message: 'javascript: URL can lead to XSS', severity: 'high', id: 'A03:2021' },
    { pattern: /on\w+\s*=\s*["']/, message: 'Inline event handlers can be security risk', severity: 'low', id: 'A03:2021' },
    { pattern: /<iframe[^>]*src\s*=\s*["'][^"']*["']/, message: 'iframe should have sandbox attribute', severity: 'low', id: 'A05:2021' },
    { pattern: /<form[^>]*action\s*=\s*["']http:/, message: 'Form submits to insecure HTTP', severity: 'medium', id: 'A02:2021' },
  ];

  const shellChecks = [
    { pattern: /curl.*\|\s*(sudo\s+)?bash/, message: 'Piping curl to bash is dangerous', severity: 'high', id: 'A03:2021' },
    { pattern: /chmod\s+777/, message: 'chmod 777 gives excessive permissions', severity: 'medium', id: 'A01:2021' },
    { pattern: />\s*\/dev\/null\s+2>&1/, message: 'Silencing all output may hide errors', severity: 'low', id: 'A09:2021' },
  ];

  // Apply universal checks
  universalChecks.forEach(check => {
    if (check.pattern.test(code)) {
      vulnerabilities.push({
        ...check,
        language: 'all'
      });
    }
  });

  // Apply language-specific checks
  const langChecks = {
    javascript: jsChecks,
    typescript: jsChecks,
    python: pythonChecks,
    sql: sqlChecks,
    html: htmlChecks,
    shell: shellChecks
  };

  const checks = langChecks[language] || [];
  checks.forEach(check => {
    if (check.pattern.test(code)) {
      vulnerabilities.push({
        ...check,
        language
      });
    }
  });

  // Calculate score
  let score = 100;
  vulnerabilities.forEach(v => {
    if (v.severity === 'critical') score -= 25;
    else if (v.severity === 'high') score -= 15;
    else if (v.severity === 'medium') score -= 10;
    else if (v.severity === 'low') score -= 5;
  });

  result.vulnerabilities = vulnerabilities;
  result.score = Math.max(0, score);
  result.passed = vulnerabilities.filter(v => v.severity === 'critical' || v.severity === 'high').length === 0;

  return result;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACCESSIBILITY CHECKING (HTML)
// ═══════════════════════════════════════════════════════════════════════════════

async function accessibilityCheck(code) {
  const result = {
    passed: true,
    issues: [],
    score: 100,
    wcagLevel: 'AA'
  };

  const issues = [];

  // WCAG 2.1 checks
  const checks = [
    // Level A
    { pattern: /<img(?![^>]*alt=)/i, message: 'Image missing alt attribute', severity: 'error', wcag: '1.1.1', level: 'A' },
    { pattern: /<html(?![^>]*lang=)/i, message: 'HTML element missing lang attribute', severity: 'error', wcag: '3.1.1', level: 'A' },
    { pattern: /<form(?![^>]*(?:aria-label|aria-labelledby|title))/i, message: 'Form missing accessible name', severity: 'warning', wcag: '1.3.1', level: 'A' },
    { pattern: /<input(?![^>]*(?:id|aria-label|aria-labelledby))/i, message: 'Input missing label association', severity: 'warning', wcag: '1.3.1', level: 'A' },
    { pattern: /<button(?![^>]*(?:aria-label|aria-labelledby))[^>]*>\s*<\/button>/i, message: 'Empty button without accessible name', severity: 'error', wcag: '4.1.2', level: 'A' },
    { pattern: /<a(?![^>]*(?:href|role))[^>]*>/i, message: 'Anchor missing href or role', severity: 'warning', wcag: '2.1.1', level: 'A' },
    { pattern: /<a[^>]*>\s*<\/a>/i, message: 'Empty link', severity: 'error', wcag: '2.4.4', level: 'A' },

    // Level AA
    { pattern: /<h[1-6][^>]*>\s*<\/h[1-6]>/i, message: 'Empty heading', severity: 'error', wcag: '2.4.6', level: 'AA' },
    { pattern: /<table(?![^>]*(?:summary|aria-label|aria-labelledby))/i, message: 'Table missing accessible name', severity: 'warning', wcag: '1.3.1', level: 'AA' },

    // Color and contrast (pattern-based approximation)
    { pattern: /color:\s*#(?:[0-9a-f]{3}){1,2}\s*;[^}]*background-color:\s*#(?:[0-9a-f]{3}){1,2}/i, message: 'Review color contrast ratio', severity: 'info', wcag: '1.4.3', level: 'AA' },

    // Focus indicators
    { pattern: /:focus\s*\{\s*outline:\s*none/i, message: 'Removing focus outline reduces accessibility', severity: 'warning', wcag: '2.4.7', level: 'AA' },

    // Auto-playing content
    { pattern: /<(?:audio|video)[^>]*autoplay/i, message: 'Auto-playing media can be disorienting', severity: 'warning', wcag: '1.4.2', level: 'A' },
  ];

  checks.forEach(check => {
    if (check.pattern.test(code)) {
      issues.push({
        message: check.message,
        severity: check.severity,
        wcag: check.wcag,
        level: check.level
      });
    }
  });

  // Check heading hierarchy
  const headings = code.match(/<h([1-6])/gi) || [];
  let lastLevel = 0;
  headings.forEach((h, idx) => {
    const level = parseInt(h.match(/\d/)[0]);
    if (idx > 0 && level > lastLevel + 1) {
      issues.push({
        message: `Heading level skipped from h${lastLevel} to h${level}`,
        severity: 'warning',
        wcag: '1.3.1',
        level: 'A'
      });
    }
    lastLevel = level;
  });

  // Calculate score
  let score = 100;
  issues.forEach(i => {
    if (i.severity === 'error') score -= 15;
    else if (i.severity === 'warning') score -= 10;
    else if (i.severity === 'info') score -= 5;
  });

  result.issues = issues;
  result.score = Math.max(0, score);
  result.passed = issues.filter(i => i.severity === 'error').length === 0;

  return result;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CODE METRICS
// ═══════════════════════════════════════════════════════════════════════════════

function calculateMetrics(code, language) {
  const lines = code.split('\n');

  const metrics = {
    loc: lines.length,
    sloc: 0,
    comments: 0,
    blankLines: 0,
    complexity: 0,
    functions: 0,
    classes: 0,
    imports: 0,
    avgLineLength: 0,
    maxLineLength: 0,
    maintainabilityIndex: 0
  };

  let totalLineLength = 0;

  lines.forEach(line => {
    const trimmed = line.trim();

    if (trimmed === '') {
      metrics.blankLines++;
    } else if (isComment(trimmed, language)) {
      metrics.comments++;
    } else {
      metrics.sloc++;
    }

    totalLineLength += line.length;
    metrics.maxLineLength = Math.max(metrics.maxLineLength, line.length);
  });

  metrics.avgLineLength = Math.round(totalLineLength / lines.length);

  // Language-specific metrics
  switch (language) {
    case 'javascript':
    case 'typescript':
      metrics.functions = (code.match(/function\s+\w+|=>\s*{|\bconst\s+\w+\s*=\s*(?:async\s*)?\(/g) || []).length;
      metrics.classes = (code.match(/class\s+\w+/g) || []).length;
      metrics.imports = (code.match(/import\s+/g) || []).length;
      metrics.complexity = calculateCyclomaticComplexity(code, 'js');
      break;

    case 'python':
      metrics.functions = (code.match(/def\s+\w+/g) || []).length;
      metrics.classes = (code.match(/class\s+\w+/g) || []).length;
      metrics.imports = (code.match(/(?:import|from)\s+\w+/g) || []).length;
      metrics.complexity = calculateCyclomaticComplexity(code, 'python');
      break;

    case 'html':
      metrics.elements = (code.match(/<[a-z][a-z0-9]*(?:\s|>)/gi) || []).length;
      metrics.depth = calculateHTMLDepth(code);
      break;

    case 'css':
      metrics.rules = (code.match(/\{[^}]+\}/g) || []).length;
      metrics.selectors = (code.match(/[.#]?\w+[^{]*\{/g) || []).length;
      break;
  }

  // Calculate Maintainability Index (simplified)
  // MI = 171 - 5.2 * ln(HV) - 0.23 * CC - 16.2 * ln(LOC)
  const hvApprox = metrics.sloc * Math.log2(metrics.sloc + 1);
  metrics.maintainabilityIndex = Math.max(0, Math.min(100,
    171 - 5.2 * Math.log(hvApprox + 1) - 0.23 * metrics.complexity - 16.2 * Math.log(metrics.sloc + 1)
  ));
  metrics.maintainabilityIndex = Math.round(metrics.maintainabilityIndex);

  return metrics;
}

function isComment(line, language) {
  switch (language) {
    case 'javascript':
    case 'typescript':
    case 'css':
      return line.startsWith('//') || line.startsWith('/*') || line.startsWith('*');
    case 'python':
    case 'shell':
    case 'yaml':
      return line.startsWith('#');
    case 'html':
      return line.startsWith('<!--');
    case 'sql':
      return line.startsWith('--');
    default:
      return line.startsWith('//') || line.startsWith('#');
  }
}

function calculateCyclomaticComplexity(code, langType) {
  let complexity = 1;

  const patterns = langType === 'python'
    ? [/\bif\b/, /\belif\b/, /\bfor\b/, /\bwhile\b/, /\band\b/, /\bor\b/, /\bexcept\b/]
    : [/\bif\b/, /\belse\s+if\b/, /\bfor\b/, /\bwhile\b/, /\bcase\b/, /\bcatch\b/, /\?\s*[^:]+:/, /&&/, /\|\|/];

  patterns.forEach(pattern => {
    const matches = code.match(new RegExp(pattern, 'g'));
    if (matches) complexity += matches.length;
  });

  return complexity;
}

function calculateHTMLDepth(code) {
  let maxDepth = 0;
  let currentDepth = 0;
  const selfClosing = ['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col'];

  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*\/?>/g;
  let match;

  while ((match = tagRegex.exec(code)) !== null) {
    const fullTag = match[0];
    const tagName = match[1].toLowerCase();

    if (!selfClosing.includes(tagName) && !fullTag.endsWith('/>')) {
      if (fullTag.startsWith('</')) {
        currentDepth--;
      } else {
        currentDepth++;
        maxDepth = Math.max(maxDepth, currentDepth);
      }
    }
  }

  return maxDepth;
}

// ═══════════════════════════════════════════════════════════════════════════════
// UI DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════

function renderDashboard(corsHeaders) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VALIDATOR V2 ULTIMATE | NOIZY.AI</title>
  <style>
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
    .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
    .header {
      text-align: center;
      padding: 40px 0;
      border-bottom: 1px solid var(--border-color);
      margin-bottom: 40px;
    }
    .logo {
      font-size: 36px;
      font-weight: 800;
      background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 10px;
    }
    .subtitle { color: var(--text-secondary); font-size: 16px; }
    .editor-container {
      display: grid;
      grid-template-columns: 1fr 400px;
      gap: 20px;
      margin-bottom: 30px;
    }
    @media (max-width: 900px) {
      .editor-container { grid-template-columns: 1fr; }
    }
    .card {
      background: var(--bg-card);
      border-radius: 16px;
      padding: 24px;
      border: 1px solid var(--border-color);
    }
    .card-title {
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: var(--text-secondary);
      margin-bottom: 16px;
    }
    .editor-wrapper { position: relative; }
    .code-editor {
      width: 100%;
      height: 400px;
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 16px;
      font-family: 'SF Mono', 'Fira Code', monospace;
      font-size: 14px;
      color: var(--text-primary);
      resize: vertical;
      outline: none;
      line-height: 1.6;
    }
    .code-editor:focus { border-color: var(--accent-primary); }
    .language-select {
      padding: 10px 16px;
      border-radius: 8px;
      border: 1px solid var(--border-color);
      background: var(--bg-secondary);
      color: var(--text-primary);
      font-size: 14px;
      margin-bottom: 12px;
      width: 100%;
    }
    .btn {
      padding: 12px 24px;
      border-radius: 8px;
      border: none;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      width: 100%;
    }
    .btn-primary {
      background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
      color: var(--bg-primary);
    }
    .btn-primary:hover { transform: translateY(-2px); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .results-panel {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .score-circle {
      width: 120px;
      height: 120px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
      background: conic-gradient(var(--accent-primary) calc(var(--score) * 1%), var(--bg-secondary) 0);
    }
    .score-inner {
      width: 90px;
      height: 90px;
      border-radius: 50%;
      background: var(--bg-card);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .score-value { font-size: 28px; font-weight: 700; }
    .score-label { font-size: 11px; color: var(--text-secondary); }
    .issue-item {
      padding: 12px;
      background: var(--bg-secondary);
      border-radius: 8px;
      margin-bottom: 8px;
      border-left: 3px solid var(--border-color);
    }
    .issue-item.error { border-left-color: var(--accent-danger); }
    .issue-item.warning { border-left-color: var(--accent-warning); }
    .issue-item.info { border-left-color: var(--accent-secondary); }
    .issue-message { font-size: 13px; }
    .issue-meta { font-size: 11px; color: var(--text-secondary); margin-top: 4px; }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      margin-right: 6px;
    }
    .badge-success { background: rgba(0, 255, 136, 0.2); color: var(--accent-primary); }
    .badge-error { background: rgba(255, 68, 102, 0.2); color: var(--accent-danger); }
    .badge-warning { background: rgba(255, 170, 0, 0.2); color: var(--accent-warning); }
    .languages-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 10px;
      margin-top: 30px;
    }
    .language-badge {
      text-align: center;
      padding: 12px 8px;
      background: var(--bg-card);
      border-radius: 8px;
      border: 1px solid var(--border-color);
      font-size: 12px;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    .metric-item {
      text-align: center;
      padding: 12px;
      background: var(--bg-secondary);
      border-radius: 8px;
    }
    .metric-value { font-size: 20px; font-weight: 700; color: var(--accent-secondary); }
    .metric-label { font-size: 11px; color: var(--text-secondary); margin-top: 4px; }
    .footer {
      text-align: center;
      padding: 40px 0;
      color: var(--text-secondary);
      border-top: 1px solid var(--border-color);
      margin-top: 40px;
    }
    .status-indicator {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 20px;
    }
    .status-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      animation: pulse 2s infinite;
    }
    .status-dot.ready { background: var(--accent-primary); }
    .status-dot.error { background: var(--accent-danger); }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 16px;
    }
    .tab {
      padding: 8px 16px;
      border-radius: 8px;
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      color: var(--text-secondary);
      cursor: pointer;
      font-size: 13px;
      transition: all 0.2s;
    }
    .tab.active {
      background: var(--accent-primary);
      color: var(--bg-primary);
      border-color: var(--accent-primary);
    }
    .tab-content { display: none; }
    .tab-content.active { display: block; }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="logo">VALIDATOR V2 ULTIMATE</div>
      <div class="subtitle">Code Quality Guardian | 10 Languages | Security + Accessibility</div>
    </header>

    <div class="editor-container">
      <div class="card">
        <div class="card-title">Code Input</div>
        <select class="language-select" id="language">
          <option value="javascript">JavaScript</option>
          <option value="typescript">TypeScript</option>
          <option value="python">Python</option>
          <option value="html">HTML</option>
          <option value="css">CSS</option>
          <option value="sql">SQL</option>
          <option value="json">JSON</option>
          <option value="yaml">YAML</option>
          <option value="markdown">Markdown</option>
          <option value="shell">Shell/Bash</option>
        </select>
        <div class="editor-wrapper">
          <textarea class="code-editor" id="codeInput" placeholder="Paste your code here...">// Example JavaScript code
function fetchUserData(userId) {
  const query = "SELECT * FROM users WHERE id = " + userId;
  const apiKey = "sk-12345-secret-key";

  eval(userId);
  document.innerHTML = userData;

  console.log("Debug:", query);
  return fetch('/api/users/' + userId);
}</textarea>
        </div>
        <button class="btn btn-primary" id="validateBtn" style="margin-top: 16px;">
          Validate Code
        </button>
      </div>

      <div class="results-panel">
        <div class="card">
          <div class="status-indicator">
            <div class="status-dot ready" id="statusDot"></div>
            <span id="statusText">Ready to validate</span>
          </div>
          <div class="score-circle" id="scoreCircle" style="--score: 0;">
            <div class="score-inner">
              <div class="score-value" id="scoreValue">--</div>
              <div class="score-label">SCORE</div>
            </div>
          </div>
          <div style="display: flex; gap: 8px; justify-content: center;">
            <span class="badge badge-success" id="syntaxBadge">Syntax: --</span>
            <span class="badge badge-success" id="securityBadge">Security: --</span>
          </div>
        </div>

        <div class="card">
          <div class="tabs">
            <div class="tab active" data-tab="issues">Issues</div>
            <div class="tab" data-tab="metrics">Metrics</div>
            <div class="tab" data-tab="security">Security</div>
          </div>

          <div class="tab-content active" id="issuesTab">
            <div id="issuesList">
              <div style="color: var(--text-secondary); text-align: center; padding: 20px;">
                Click "Validate Code" to see results
              </div>
            </div>
          </div>

          <div class="tab-content" id="metricsTab">
            <div class="metrics-grid" id="metricsGrid">
              <div class="metric-item">
                <div class="metric-value" id="metricLoc">--</div>
                <div class="metric-label">Lines</div>
              </div>
              <div class="metric-item">
                <div class="metric-value" id="metricSloc">--</div>
                <div class="metric-label">Code Lines</div>
              </div>
              <div class="metric-item">
                <div class="metric-value" id="metricComplexity">--</div>
                <div class="metric-label">Complexity</div>
              </div>
              <div class="metric-item">
                <div class="metric-value" id="metricFunctions">--</div>
                <div class="metric-label">Functions</div>
              </div>
              <div class="metric-item">
                <div class="metric-value" id="metricMI">--</div>
                <div class="metric-label">Maintainability</div>
              </div>
              <div class="metric-item">
                <div class="metric-value" id="metricComments">--</div>
                <div class="metric-label">Comments</div>
              </div>
            </div>
          </div>

          <div class="tab-content" id="securityTab">
            <div id="securityList">
              <div style="color: var(--text-secondary); text-align: center; padding: 20px;">
                Security scan results will appear here
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Supported Languages</div>
      <div class="languages-grid">
        <div class="language-badge">JavaScript</div>
        <div class="language-badge">TypeScript</div>
        <div class="language-badge">Python</div>
        <div class="language-badge">HTML</div>
        <div class="language-badge">CSS</div>
        <div class="language-badge">SQL</div>
        <div class="language-badge">JSON</div>
        <div class="language-badge">YAML</div>
        <div class="language-badge">Markdown</div>
        <div class="language-badge">Shell</div>
      </div>
    </div>

    <footer class="footer">
      <p>VALIDATOR V2 ULTIMATE | NOIZY.AI GALAXY</p>
      <p style="margin-top: 8px; font-size: 12px;">GORUNFREE - "Quality Code is Happy Code"</p>
    </footer>
  </div>

  <script>
    // Tab switching
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab + 'Tab').classList.add('active');
      });
    });

    // Validation
    document.getElementById('validateBtn').addEventListener('click', async () => {
      const code = document.getElementById('codeInput').value;
      const language = document.getElementById('language').value;
      const btn = document.getElementById('validateBtn');

      btn.disabled = true;
      btn.textContent = 'Validating...';
      document.getElementById('statusDot').className = 'status-dot';
      document.getElementById('statusText').textContent = 'Validating...';

      try {
        const response = await fetch('/api/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, language })
        });

        const result = await response.json();
        displayResults(result);
      } catch (error) {
        document.getElementById('statusDot').className = 'status-dot error';
        document.getElementById('statusText').textContent = 'Error: ' + error.message;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Validate Code';
      }
    });

    function displayResults(result) {
      // Update status
      const statusDot = document.getElementById('statusDot');
      const statusText = document.getElementById('statusText');
      statusDot.className = result.valid ? 'status-dot ready' : 'status-dot error';
      statusText.textContent = result.valid ? 'Validation passed' : 'Issues found';

      // Update score
      const overallScore = Math.round((
        (result.valid ? 40 : 0) +
        (result.security.score * 0.4) +
        (result.metrics.maintainabilityIndex * 0.2)
      ));
      document.getElementById('scoreCircle').style.setProperty('--score', overallScore);
      document.getElementById('scoreValue').textContent = overallScore;

      // Update badges
      const syntaxBadge = document.getElementById('syntaxBadge');
      syntaxBadge.textContent = 'Syntax: ' + (result.valid ? 'OK' : 'Error');
      syntaxBadge.className = 'badge ' + (result.valid ? 'badge-success' : 'badge-error');

      const securityBadge = document.getElementById('securityBadge');
      securityBadge.textContent = 'Security: ' + result.security.score;
      securityBadge.className = 'badge ' + (result.security.passed ? 'badge-success' : 'badge-error');

      // Display issues
      const issuesList = document.getElementById('issuesList');
      const allIssues = [...result.issues, ...result.warnings];
      if (allIssues.length === 0) {
        issuesList.innerHTML = '<div style="color: var(--accent-primary); text-align: center; padding: 20px;">No syntax issues found!</div>';
      } else {
        issuesList.innerHTML = allIssues.map(issue => \`
          <div class="issue-item \${issue.severity}">
            <div class="issue-message">\${issue.message}</div>
            \${issue.line ? '<div class="issue-meta">Line ' + issue.line + '</div>' : ''}
          </div>
        \`).join('');
      }

      // Display metrics
      document.getElementById('metricLoc').textContent = result.metrics.loc || '--';
      document.getElementById('metricSloc').textContent = result.metrics.sloc || '--';
      document.getElementById('metricComplexity').textContent = result.metrics.complexity || '--';
      document.getElementById('metricFunctions').textContent = result.metrics.functions || '--';
      document.getElementById('metricMI').textContent = result.metrics.maintainabilityIndex || '--';
      document.getElementById('metricComments').textContent = result.metrics.comments || '--';

      // Display security
      const securityList = document.getElementById('securityList');
      if (result.security.vulnerabilities.length === 0) {
        securityList.innerHTML = '<div style="color: var(--accent-primary); text-align: center; padding: 20px;">No security vulnerabilities detected!</div>';
      } else {
        securityList.innerHTML = result.security.vulnerabilities.map(vuln => \`
          <div class="issue-item \${vuln.severity === 'critical' || vuln.severity === 'high' ? 'error' : vuln.severity === 'medium' ? 'warning' : 'info'}">
            <div class="issue-message">\${vuln.message}</div>
            <div class="issue-meta">Severity: \${vuln.severity.toUpperCase()} | OWASP: \${vuln.id}</div>
          </div>
        \`).join('');
      }
    }
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { ...corsHeaders, 'Content-Type': 'text/html' }
  });
}
