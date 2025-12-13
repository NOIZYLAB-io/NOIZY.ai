/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ███╗   ███╗ ██████╗ █████╗  ██████╗     ███╗   ███╗ ██████╗ ███╗   ██╗
 *   ████╗ ████║██╔════╝██╔══██╗██╔════╝     ████╗ ████║██╔═══██╗████╗  ██║
 *   ██╔████╔██║██║     ╚██████║███████╗     ██╔████╔██║██║   ██║██╔██╗ ██║
 *   ██║╚██╔╝██║██║      ╚═══██║██╔═══██╗    ██║╚██╔╝██║██║   ██║██║╚██╗██║
 *   ██║ ╚═╝ ██║╚██████╗ █████╔╝╚██████╔╝    ██║ ╚═╝ ██║╚██████╔╝██║ ╚████║
 *   ╚═╝     ╚═╝ ╚═════╝ ╚════╝  ╚═════╝     ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═══╝
 *
 *   MC96 MONITOR — Network monitoring worker for NOIZY.AI
 *   Stores REAL discovery data from your network
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// In-memory storage (will use KV in production)
let networkData = {
    discovery: null,
    switch: null,
    ports: {},
    lastUpdated: null
};

/**
 * CORS headers for API responses
 */
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
};

/**
 * Handle incoming requests
 */
export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const path = url.pathname;
        const method = request.method;

        // Handle CORS preflight
        if (method === 'OPTIONS') {
            return new Response(null, { headers: corsHeaders });
        }

        try {
            // Load from KV if available
            if (env.KV_MC96) {
                const stored = await env.KV_MC96.get('networkData', 'json');
                if (stored) {
                    networkData = stored;
                }
            }

            // Route requests
            if (path === '/api/discovery' && method === 'POST') {
                return await handleDiscovery(request, env);
            }

            if (path === '/api/discovery' && method === 'GET') {
                return jsonResponse(networkData.discovery || { error: 'No discovery data' });
            }

            if (path === '/api/switch' && method === 'POST') {
                return await handleSwitch(request, env);
            }

            if (path === '/api/switch' && method === 'GET') {
                return jsonResponse(networkData.switch || { error: 'No switch data' });
            }

            if (path.match(/^\/api\/port\/\d+$/) && method === 'POST') {
                const portNum = path.split('/').pop();
                return await handlePort(request, env, portNum);
            }

            if (path.match(/^\/api\/port\/\d+$/) && method === 'GET') {
                const portNum = path.split('/').pop();
                return jsonResponse(networkData.ports[portNum] || { error: 'Port not mapped' });
            }

            if (path === '/api/ports/bulk' && method === 'POST') {
                return await handleBulkPorts(request, env);
            }

            if (path === '/api/ports' && method === 'GET') {
                return jsonResponse(networkData.ports || {});
            }

            if (path === '/api/diagram' && method === 'GET') {
                return await handleDiagram();
            }

            if (path === '/api/status' && method === 'GET') {
                return handleStatus();
            }

            if (path === '/' || path === '') {
                return handleIndex();
            }

            return jsonResponse({ error: 'Not found' }, 404);

        } catch (error) {
            return jsonResponse({ error: error.message }, 500);
        }
    }
};

/**
 * Store discovery data from mc96_discover.sh
 */
async function handleDiscovery(request, env) {
    const data = await request.json();

    networkData.discovery = {
        ...data,
        receivedAt: new Date().toISOString()
    };
    networkData.lastUpdated = new Date().toISOString();

    // Persist to KV
    await saveToKV(env);

    return jsonResponse({
        success: true,
        message: 'Discovery data stored',
        deviceCount: data.devices?.length || 0
    });
}

/**
 * Store switch configuration
 */
async function handleSwitch(request, env) {
    const data = await request.json();

    networkData.switch = {
        ...data,
        receivedAt: new Date().toISOString()
    };
    networkData.lastUpdated = new Date().toISOString();

    await saveToKV(env);

    return jsonResponse({
        success: true,
        message: 'Switch config stored',
        ip: data.ip
    });
}

/**
 * Map a single port
 */
async function handlePort(request, env, portNum) {
    const data = await request.json();

    networkData.ports[portNum] = {
        port: parseInt(portNum),
        device: data.device,
        description: data.description || '',
        updatedAt: new Date().toISOString()
    };
    networkData.lastUpdated = new Date().toISOString();

    await saveToKV(env);

    return jsonResponse({
        success: true,
        message: `Port ${portNum} mapped to ${data.device}`
    });
}

/**
 * Bulk port update from mc96_ports.sh
 */
async function handleBulkPorts(request, env) {
    const data = await request.json();

    if (data.ports) {
        for (const [portNum, portData] of Object.entries(data.ports)) {
            networkData.ports[portNum] = {
                ...portData,
                updatedAt: new Date().toISOString()
            };
        }
    }

    networkData.lastUpdated = new Date().toISOString();
    await saveToKV(env);

    return jsonResponse({
        success: true,
        message: 'Ports updated',
        count: Object.keys(data.ports || {}).length
    });
}

/**
 * Generate ASCII network diagram from REAL data
 */
async function handleDiagram() {
    const sw = networkData.switch || { ip: '?.?.?.?', total_ports: 8 };
    const ports = networkData.ports || {};
    const discovery = networkData.discovery || {};
    const totalPorts = sw.total_ports || 8;

    let diagram = `
╔═══════════════════════════════════════════════════════════════════════════════╗
║                          MC96 NETWORK TOPOLOGY                                 ║
║                     Generated from REAL discovery data                         ║
╚═══════════════════════════════════════════════════════════════════════════════╝

                              ╔═══════════════╗
                              ║   INTERNET    ║
                              ╚═══════╤═══════╝
                                      │
                              ╔═══════╧═══════╗
                              ║    ROUTER     ║
                              ╚═══════╤═══════╝
                                      │
     ╔════════════════════════════════╧════════════════════════════════╗
     ║                    MC96 SWITCH (${sw.ip || '?.?.?.?'})                    ║
     ╠════╦════╦════╦════╦════╦════╦════╦════╣
     ║  1 ║  2 ║  3 ║  4 ║  5 ║  6 ║  7 ║  8 ║
     ╚══╦═╩══╦═╩══╦═╩══╦═╩══╦═╩══╦═╩══╦═╩══╦═╝
`;

    // Add connected devices
    const portLines = [];
    for (let i = 1; i <= totalPorts; i++) {
        const port = ports[i.toString()];
        if (port && port.device) {
            const deviceInfo = findDeviceInfo(port.device, discovery);
            portLines.push({
                port: i,
                device: port.device,
                description: port.description || '',
                ip: deviceInfo?.ip || '',
                mac: deviceInfo?.mac || ''
            });
        }
    }

    // Draw device connections
    for (const pl of portLines) {
        const spaces = '        '.repeat(pl.port - 1);
        diagram += `${spaces}     │\n`;
        diagram += `${spaces}     └── ${pl.device}`;
        if (pl.ip) {
            diagram += ` (${pl.ip})`;
        }
        if (pl.description) {
            diagram += ` - ${pl.description}`;
        }
        diagram += '\n';
    }

    // Add discovery summary
    if (discovery.devices && discovery.devices.length > 0) {
        diagram += `
═══════════════════════════════════════════════════════════════════════════════
DISCOVERED DEVICES: ${discovery.devices.length}
Scanner: ${discovery.scanner?.hostname || 'unknown'} (${discovery.scanner?.ip || '?'})
Last scan: ${discovery.timestamp || 'never'}
═══════════════════════════════════════════════════════════════════════════════

`;
        for (const device of discovery.devices.slice(0, 15)) {
            diagram += `  ${device.ip.padEnd(16)} ${(device.mac || '').padEnd(20)} ${device.vendor || ''} ${device.hostname || ''}\n`;
        }

        if (discovery.devices.length > 15) {
            diagram += `  ... and ${discovery.devices.length - 15} more devices\n`;
        }
    }

    return new Response(diagram, {
        headers: {
            'Content-Type': 'text/plain',
            'Access-Control-Allow-Origin': '*'
        }
    });
}

/**
 * Find device info from discovery data
 */
function findDeviceInfo(deviceName, discovery) {
    if (!discovery.devices) return null;

    // Try to match by hostname
    const device = discovery.devices.find(d =>
        d.hostname?.toLowerCase().includes(deviceName.toLowerCase()) ||
        deviceName.toLowerCase().includes(d.hostname?.toLowerCase() || '')
    );

    return device;
}

/**
 * Return status info
 */
function handleStatus() {
    return jsonResponse({
        status: 'operational',
        version: '2.0.0',
        lastUpdated: networkData.lastUpdated,
        hasDiscovery: !!networkData.discovery,
        hasSwitch: !!networkData.switch,
        portCount: Object.keys(networkData.ports).length,
        deviceCount: networkData.discovery?.devices?.length || 0
    });
}

/**
 * Index page
 */
function handleIndex() {
    const html = `<!DOCTYPE html>
<html>
<head>
    <title>MC96 Monitor</title>
    <style>
        body {
            font-family: 'Monaco', 'Consolas', monospace;
            background: #0a0a0a;
            color: #00ff00;
            padding: 40px;
            max-width: 900px;
            margin: 0 auto;
        }
        h1 { color: #00ffff; }
        pre {
            background: #1a1a1a;
            padding: 20px;
            border: 1px solid #333;
            overflow-x: auto;
        }
        a { color: #ff00ff; }
        .endpoint { margin: 10px 0; }
        code {
            background: #333;
            padding: 2px 6px;
            border-radius: 3px;
        }
    </style>
</head>
<body>
    <h1>MC96 NETWORK MONITOR</h1>
    <p>Real-time network topology from your MC96 switch</p>

    <h2>API Endpoints</h2>

    <div class="endpoint">
        <code>GET</code> <a href="/api/diagram">/api/diagram</a> — ASCII network topology
    </div>
    <div class="endpoint">
        <code>GET</code> <a href="/api/status">/api/status</a> — Monitor status
    </div>
    <div class="endpoint">
        <code>GET</code> <a href="/api/discovery">/api/discovery</a> — Discovery data
    </div>
    <div class="endpoint">
        <code>GET</code> <a href="/api/switch">/api/switch</a> — Switch config
    </div>
    <div class="endpoint">
        <code>GET</code> <a href="/api/ports">/api/ports</a> — Port mappings
    </div>

    <h2>Quick Start</h2>
    <pre>
# 1. Run discovery on your network
./mc96_discover.sh

# 2. Configure your switch ports
./mc96_ports.sh switch 10.90.90.90
./mc96_ports.sh set 1 GOD "Mac Studio"
./mc96_ports.sh set 2 GABRIEL "HP Omen"
./mc96_ports.sh set 8 UPLINK "Router"

# 3. Sync to cloud
./mc96_sync.sh

# 4. View your topology
curl ${new URL(request?.url || 'https://mc96-monitor.fishmusicinc.workers.dev').origin}/api/diagram
    </pre>

    <p style="color: #666; margin-top: 40px;">
        GORUNFREE — Rob Plowman + Claude — December 2025
    </p>
</body>
</html>`;

    return new Response(html, {
        headers: {
            'Content-Type': 'text/html',
            'Access-Control-Allow-Origin': '*'
        }
    });
}

/**
 * Save data to KV storage
 */
async function saveToKV(env) {
    if (env.KV_MC96) {
        await env.KV_MC96.put('networkData', JSON.stringify(networkData));
    }
}

/**
 * JSON response helper
 */
function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data, null, 2), {
        status,
        headers: corsHeaders
    });
}
