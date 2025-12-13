#!/usr/bin/env node
/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   MC96 SNMP MONITOR — Real D-Link DGS1210-10 Data
 *   "Live switch monitoring via SNMP → NOIZY.AI relay"
 *
 *   Runs on Heaven Server (Port 4 on MC96)
 *   Queries real switch data and pushes to NOIZY.AI API
 *
 *   D-Link DGS1210-10 SNMP Support:
 *   - Standard IF-MIB for port status/traffic
 *   - D-Link private MIBs for advanced features
 *   - SNMPv1/v2c/v3 supported
 *
 *   SETUP:
 *     npm install snmp-native
 *     node mc96-snmp-monitor.js
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// Note: In production, use 'snmp-native' or 'net-snmp' package
// For this scaffold, we'll use net-snmp which is more common

const CONFIG = {
  // MC96 Switch Settings
  SWITCH_IP: process.env.MC96_IP || '192.168.1.96',
  SNMP_COMMUNITY: process.env.SNMP_COMMUNITY || 'public',
  SNMP_VERSION: 1, // 0 = v1, 1 = v2c, 3 = v3

  // NOIZY.AI Relay
  RELAY_URL: process.env.RELAY_URL || 'https://noizy.ai',

  // Polling interval
  POLL_INTERVAL: parseInt(process.env.POLL_INTERVAL) || 30000, // 30 seconds

  // Port configuration (MC96 = 10 ports: 8 GbE + 2 SFP)
  PORTS: {
    1: { name: 'Bell Fibe ONT', role: 'WAN Uplink' },
    2: { name: 'Rob Main PC', role: 'Workstation' },
    3: { name: 'Synology NAS', role: 'Storage' },
    4: { name: 'Heaven Server', role: 'Cloudflare Tunnel' },
    5: { name: 'NOIZYLAB Bench', role: 'Repair Station' },
    6: { name: 'Fish Music Mac', role: 'Audio Production' },
    7: { name: 'UniFi AP', role: 'WiFi' },
    8: { name: 'Available', role: 'Unused' },
    9: { name: 'SFP 1', role: 'Fiber' },
    10: { name: 'SFP 2', role: 'Fiber' }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SNMP OIDs — Standard IF-MIB + D-Link Private MIBs
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const OID = {
  // System MIB (1.3.6.1.2.1.1)
  sysDescr: '1.3.6.1.2.1.1.1.0',
  sysObjectID: '1.3.6.1.2.1.1.2.0',
  sysUpTime: '1.3.6.1.2.1.1.3.0',
  sysContact: '1.3.6.1.2.1.1.4.0',
  sysName: '1.3.6.1.2.1.1.5.0',
  sysLocation: '1.3.6.1.2.1.1.6.0',

  // Interface MIB (1.3.6.1.2.1.2.2.1) — append port number
  ifNumber: '1.3.6.1.2.1.2.1.0',
  ifDescr: '1.3.6.1.2.1.2.2.1.2',      // .{port}
  ifType: '1.3.6.1.2.1.2.2.1.3',       // .{port}
  ifMtu: '1.3.6.1.2.1.2.2.1.4',        // .{port}
  ifSpeed: '1.3.6.1.2.1.2.2.1.5',      // .{port}
  ifPhysAddress: '1.3.6.1.2.1.2.2.1.6', // .{port} - MAC address
  ifAdminStatus: '1.3.6.1.2.1.2.2.1.7', // .{port} - 1=up, 2=down, 3=testing
  ifOperStatus: '1.3.6.1.2.1.2.2.1.8',  // .{port} - 1=up, 2=down, ...
  ifLastChange: '1.3.6.1.2.1.2.2.1.9',  // .{port}

  // Interface counters
  ifInOctets: '1.3.6.1.2.1.2.2.1.10',     // .{port} - bytes received
  ifInUcastPkts: '1.3.6.1.2.1.2.2.1.11',  // .{port} - unicast packets in
  ifInNUcastPkts: '1.3.6.1.2.1.2.2.1.12', // .{port} - non-unicast packets in
  ifInDiscards: '1.3.6.1.2.1.2.2.1.13',   // .{port} - discarded packets in
  ifInErrors: '1.3.6.1.2.1.2.2.1.14',     // .{port} - error packets in
  ifOutOctets: '1.3.6.1.2.1.2.2.1.16',    // .{port} - bytes sent
  ifOutUcastPkts: '1.3.6.1.2.1.2.2.1.17', // .{port} - unicast packets out
  ifOutNUcastPkts: '1.3.6.1.2.1.2.2.1.18',// .{port} - non-unicast packets out
  ifOutDiscards: '1.3.6.1.2.1.2.2.1.19',  // .{port} - discarded packets out
  ifOutErrors: '1.3.6.1.2.1.2.2.1.20',    // .{port} - error packets out

  // D-Link Private MIB (enterprises.171.10.76 for DGS-1210)
  // 171 = D-Link, 10 = switches, 76 = DGS-1210 series
  dlink: '1.3.6.1.4.1.171',
  dlinkSwitch: '1.3.6.1.4.1.171.10',
  dlinkDGS1210: '1.3.6.1.4.1.171.10.76',

  // Common D-Link private OIDs (may vary by firmware)
  swL2PortInfoTable: '1.3.6.1.4.1.171.11.113.1.3.2.1.1',
  swL2PortInfoNwayStatus: '1.3.6.1.4.1.171.11.113.1.3.2.1.1.4', // Link speed/duplex
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// LOGGING
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const log = {
  info: (...args) => console.log('\x1b[36m[INFO]\x1b[0m', new Date().toISOString(), ...args),
  success: (...args) => console.log('\x1b[32m[OK]\x1b[0m', new Date().toISOString(), ...args),
  warn: (...args) => console.log('\x1b[33m[WARN]\x1b[0m', new Date().toISOString(), ...args),
  error: (...args) => console.log('\x1b[31m[ERROR]\x1b[0m', new Date().toISOString(), ...args),
  snmp: (...args) => console.log('\x1b[35m[SNMP]\x1b[0m', new Date().toISOString(), ...args),
  port: (num, ...args) => console.log(`\x1b[34m[PORT ${num}]\x1b[0m`, ...args)
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SNMP CLIENT — Using net-snmp package
// ═══════════════════════════════════════════════════════════════════════════════════════════════

let snmp;
try {
  snmp = require('net-snmp');
} catch (e) {
  log.warn('net-snmp not installed. Install with: npm install net-snmp');
  log.info('Running in simulation mode...');
  snmp = null;
}

class MC96Monitor {
  constructor() {
    this.session = null;
    this.lastPoll = null;
    this.portData = {};
    this.systemData = {};
  }

  connect() {
    if (!snmp) {
      log.info('SNMP library not available - using simulated data');
      return true;
    }

    try {
      this.session = snmp.createSession(CONFIG.SWITCH_IP, CONFIG.SNMP_COMMUNITY, {
        version: CONFIG.SNMP_VERSION,
        timeout: 5000,
        retries: 1
      });

      this.session.on('error', (error) => {
        log.error('SNMP session error:', error.message);
      });

      log.success(`Connected to MC96 at ${CONFIG.SWITCH_IP}`);
      return true;
    } catch (e) {
      log.error('Failed to create SNMP session:', e.message);
      return false;
    }
  }

  // Get a single OID value
  async get(oid) {
    if (!this.session) return this.simulateGet(oid);

    return new Promise((resolve, reject) => {
      this.session.get([oid], (error, varbinds) => {
        if (error) {
          reject(error);
        } else if (varbinds[0].type === snmp.ObjectType.NoSuchObject ||
                   varbinds[0].type === snmp.ObjectType.NoSuchInstance) {
          resolve(null);
        } else {
          resolve(varbinds[0].value);
        }
      });
    });
  }

  // Get multiple OIDs
  async getMultiple(oids) {
    if (!this.session) return oids.map(oid => this.simulateGet(oid));

    return new Promise((resolve, reject) => {
      this.session.get(oids, (error, varbinds) => {
        if (error) {
          reject(error);
        } else {
          resolve(varbinds.map(vb => {
            if (vb.type === snmp.ObjectType.NoSuchObject ||
                vb.type === snmp.ObjectType.NoSuchInstance) {
              return null;
            }
            return vb.value;
          }));
        }
      });
    });
  }

  // Walk a subtree
  async walk(oid) {
    if (!this.session) return this.simulateWalk(oid);

    return new Promise((resolve, reject) => {
      const results = [];
      this.session.subtree(oid, (varbinds) => {
        varbinds.forEach(vb => {
          results.push({ oid: vb.oid, value: vb.value });
        });
      }, (error) => {
        if (error) reject(error);
        else resolve(results);
      });
    });
  }

  // Simulate SNMP responses when not connected
  simulateGet(oid) {
    const simData = {
      [OID.sysDescr]: 'D-Link DGS-1210-10 Gigabit Ethernet Switch',
      [OID.sysName]: 'MC96',
      [OID.sysUpTime]: Math.floor(Date.now() / 10), // centiseconds
      [OID.sysLocation]: 'NOIZYLAB Network Rack',
      [OID.sysContact]: 'rob@noizy.ai',
      [OID.ifNumber]: 10
    };

    // Port-specific simulated data
    for (let port = 1; port <= 10; port++) {
      const connected = port <= 7;
      simData[`${OID.ifOperStatus}.${port}`] = connected ? 1 : 2;
      simData[`${OID.ifSpeed}.${port}`] = connected ? 1000000000 : 0; // 1 Gbps
      simData[`${OID.ifInOctets}.${port}`] = connected ? Math.floor(Math.random() * 1000000000) : 0;
      simData[`${OID.ifOutOctets}.${port}`] = connected ? Math.floor(Math.random() * 1000000000) : 0;
      simData[`${OID.ifInErrors}.${port}`] = Math.floor(Math.random() * 10);
      simData[`${OID.ifOutErrors}.${port}`] = Math.floor(Math.random() * 5);
    }

    return simData[oid] || null;
  }

  simulateWalk(baseOid) {
    const results = [];
    for (let port = 1; port <= 10; port++) {
      results.push({
        oid: `${baseOid}.${port}`,
        value: this.simulateGet(`${baseOid}.${port}`)
      });
    }
    return results;
  }

  // Get system information
  async getSystemInfo() {
    log.snmp('Fetching system info...');

    try {
      const [descr, name, uptime, location, contact, ifCount] = await this.getMultiple([
        OID.sysDescr,
        OID.sysName,
        OID.sysUpTime,
        OID.sysLocation,
        OID.sysContact,
        OID.ifNumber
      ]);

      this.systemData = {
        id: 'MC96',
        model: descr?.toString() || 'D-Link DGS1210-10',
        name: name?.toString() || 'MC96',
        ip: CONFIG.SWITCH_IP,
        uptime: uptime ? Math.floor(uptime / 100) : 0, // Convert centiseconds to seconds
        uptimeFormatted: this.formatUptime(uptime),
        location: location?.toString() || 'Unknown',
        contact: contact?.toString() || 'Unknown',
        portCount: ifCount || 10,
        queriedAt: new Date().toISOString()
      };

      log.success(`System: ${this.systemData.model} - Uptime: ${this.systemData.uptimeFormatted}`);
      return this.systemData;
    } catch (e) {
      log.error('Failed to get system info:', e.message);
      return null;
    }
  }

  // Get all port statistics
  async getPortStats() {
    log.snmp('Fetching port statistics...');

    const ports = [];

    for (let portNum = 1; portNum <= 10; portNum++) {
      try {
        const [operStatus, speed, inOctets, outOctets, inErrors, outErrors] = await this.getMultiple([
          `${OID.ifOperStatus}.${portNum}`,
          `${OID.ifSpeed}.${portNum}`,
          `${OID.ifInOctets}.${portNum}`,
          `${OID.ifOutOctets}.${portNum}`,
          `${OID.ifInErrors}.${portNum}`,
          `${OID.ifOutErrors}.${portNum}`
        ]);

        const portConfig = CONFIG.PORTS[portNum] || { name: `Port ${portNum}`, role: 'Unknown' };
        const isConnected = operStatus === 1;
        const speedMbps = speed ? Math.floor(speed / 1000000) : 0;

        const portData = {
          port: portNum,
          name: portConfig.name,
          role: portConfig.role,
          status: isConnected ? 'up' : 'down',
          speed: speedMbps > 0 ? `${speedMbps} Mbps` : 'N/A',
          speedRaw: speed || 0,
          traffic: {
            inBytes: inOctets || 0,
            outBytes: outOctets || 0,
            inFormatted: this.formatBytes(inOctets),
            outFormatted: this.formatBytes(outOctets)
          },
          errors: {
            in: inErrors || 0,
            out: outErrors || 0
          },
          type: portNum >= 9 ? 'SFP' : 'GbE'
        };

        ports.push(portData);
        this.portData[portNum] = portData;

        if (isConnected) {
          log.port(portNum, `${portConfig.name} - UP @ ${speedMbps}Mbps - IN: ${portData.traffic.inFormatted} OUT: ${portData.traffic.outFormatted}`);
        }
      } catch (e) {
        log.error(`Failed to get port ${portNum} stats:`, e.message);
      }
    }

    return ports;
  }

  // Format bytes to human readable
  formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  }

  // Format uptime
  formatUptime(centiseconds) {
    if (!centiseconds) return '0s';
    const seconds = Math.floor(centiseconds / 100);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (days > 0) return `${days}d ${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  }

  // Full poll - get all data
  async poll() {
    const startTime = Date.now();
    log.info('═══════════════════════════════════════════════════════');
    log.info('Starting MC96 poll...');

    const system = await this.getSystemInfo();
    const ports = await this.getPortStats();

    const connectedPorts = ports.filter(p => p.status === 'up').length;

    const result = {
      switch: {
        ...system,
        ports: {
          total: 10,
          connected: connectedPorts,
          gigabit: 8,
          sfp: 2
        }
      },
      connections: ports.filter(p => p.status === 'up').map(p => ({
        port: p.port,
        device: p.name,
        role: p.role,
        speed: p.speed,
        traffic: p.traffic
      })),
      allPorts: ports,
      timestamp: new Date().toISOString(),
      pollDuration: Date.now() - startTime
    };

    this.lastPoll = result;
    log.success(`Poll complete in ${result.pollDuration}ms - ${connectedPorts}/10 ports connected`);
    log.info('═══════════════════════════════════════════════════════\n');

    return result;
  }

  // Push data to NOIZY.AI relay
  async pushToRelay(data) {
    try {
      const response = await fetch(`${CONFIG.RELAY_URL}/api/mc96/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        log.success('Data pushed to NOIZY.AI relay');
      } else {
        log.warn('Relay push failed:', response.status);
      }
    } catch (e) {
      log.warn('Could not push to relay:', e.message);
    }
  }

  close() {
    if (this.session) {
      this.session.close();
      log.info('SNMP session closed');
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function main() {
  console.log(`
  ╔═══════════════════════════════════════════════════════════════════════════════╗
  ║                                                                               ║
  ║   ███╗   ███╗ ██████╗ █████╗  ██████╗                                        ║
  ║   ████╗ ████║██╔════╝██╔══██╗██╔════╝                                        ║
  ║   ██╔████╔██║██║     ╚██████║███████╗                                        ║
  ║   ██║╚██╔╝██║██║      ╚═══██║██╔═══██╗                                       ║
  ║   ██║ ╚═╝ ██║╚██████╗ █████╔╝╚██████╔╝                                       ║
  ║   ╚═╝     ╚═╝ ╚═════╝ ╚════╝  ╚═════╝                                        ║
  ║                                                                               ║
  ║   SNMP Monitor for D-Link DGS1210-10                                          ║
  ║   Real switch data → NOIZY.AI                                                 ║
  ║   GORUNFREE                                                                   ║
  ║                                                                               ║
  ╚═══════════════════════════════════════════════════════════════════════════════╝
  `);

  log.info('Configuration:');
  log.info(`  Switch IP: ${CONFIG.SWITCH_IP}`);
  log.info(`  SNMP Community: ${CONFIG.SNMP_COMMUNITY}`);
  log.info(`  Poll Interval: ${CONFIG.POLL_INTERVAL}ms`);
  log.info(`  Relay URL: ${CONFIG.RELAY_URL}`);
  console.log('');

  const monitor = new MC96Monitor();

  if (!monitor.connect()) {
    log.warn('Running in simulation mode');
  }

  // Initial poll
  const data = await monitor.poll();
  console.log('\nSwitch Summary:');
  console.log(JSON.stringify(data.switch, null, 2));

  // Start polling loop
  let running = true;

  const pollLoop = async () => {
    while (running) {
      await new Promise(resolve => setTimeout(resolve, CONFIG.POLL_INTERVAL));
      const pollData = await monitor.poll();
      await monitor.pushToRelay(pollData);
    }
  };

  // Handle shutdown
  process.on('SIGINT', () => {
    log.info('\nShutting down...');
    running = false;
    monitor.close();
    setTimeout(() => process.exit(0), 1000);
  });

  log.info(`Polling every ${CONFIG.POLL_INTERVAL / 1000} seconds. Press Ctrl+C to stop.\n`);
  await pollLoop();
}

main().catch(e => {
  log.error('Fatal error:', e);
  process.exit(1);
});
