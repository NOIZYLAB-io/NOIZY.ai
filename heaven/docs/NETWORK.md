# NOIZY.AI Network Infrastructure

> **DGS-1210-10 Smart Managed Switch with Jumbo Frames**
>
> "Maximum Throughput. Zero Friction. GORUNFREE."

## Overview

The NOIZY.AI infrastructure uses a **D-Link DGS-1210-10** 10-port Gigabit Smart Managed Switch as the core network device. This document covers the complete network configuration including jumbo frames optimization for high-performance media workflows.

## Hardware Specifications

### DGS-1210-10 Switch

| Feature | Specification |
|---------|---------------|
| Model | DGS-1210-10 |
| Manufacturer | D-Link |
| Ports | 8 x 10/100/1000BASE-T + 2 x 1000BASE-X SFP |
| Switching Capacity | 20 Gbps |
| Forwarding Rate | 14.88 Mpps |
| MAC Address Table | 8K entries |
| Jumbo Frame Support | Up to 9,722 bytes |
| Management | Web UI, CLI, SNMP v1/v2c/v3 |

## Network Topology

```
                           ┌─────────────────────────────────────────┐
                           │         INTERNET / WAN                  │
                           └────────────────┬────────────────────────┘
                                            │
                    ┌───────────────────────┴───────────────────────┐
                    │               WAN ROUTER                       │
                    │            192.168.1.254                       │
                    └───────────────────────┬───────────────────────┘
                                            │
    ┌───────────────────────────────────────┴───────────────────────────────────────┐
    │                                                                                 │
    │                            DGS-1210-10 SWITCH                                  │
    │                           192.168.1.1 (MGMT)                                   │
    │                                                                                 │
    │   ┌─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┐              │
    │   │  1  │  2  │  3  │  4  │  5  │  6  │  7  │  8  │  9  │ 10  │              │
    │   │ WAN │ WAN │ SRV │ SRV │ NAS │ NAS │ WS  │ WS  │ SFP │ SFP │              │
    │   │1500 │1500 │9000 │9000 │9000 │9000 │9000 │9000 │9000 │9000 │ MTU          │
    │   └──┬──┴──┬──┴──┬──┴──┬──┴──┬──┴──┬──┴──┬──┴──┬──┴──┬──┴──┬──┘              │
    │      │     │     │     │     │     │     │     │     │     │                  │
    └──────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼──────────────────┘
           │     │     │     │     │     │     │     │     │     │
           ▼     ▼     ▼     ▼     ▼     ▼     ▼     ▼     ▼     ▼
         Router Backup CODE- Media THE    Backup Audio  Dev   Future
         GW     WAN   MASTER Proc  AQUAR- NAS   Work-  Work- Expan-
                             ium   station station sion
```

## Port Configuration

| Port | Description | IP Address | MTU | VLAN | Type |
|------|-------------|------------|-----|------|------|
| 1 | WAN Uplink Primary | 192.168.1.254 | 1500 | 1 | Copper |
| 2 | WAN Uplink Backup | 192.168.1.253 | 1500 | 1 | Copper |
| 3 | Server 1 - CODEMASTER Host | 192.168.1.10 | 9000 | 10 | Copper |
| 4 | Server 2 - Media Processing | 192.168.1.11 | 9000 | 10 | Copper |
| 5 | NAS Primary - THE AQUARIUM | 192.168.1.20 | 9000 | 20 | Copper |
| 6 | NAS Backup | 192.168.1.21 | 9000 | 20 | Copper |
| 7 | Workstation 1 - Audio Production | 192.168.1.100 | 9000 | 10 | Copper |
| 8 | Workstation 2 - Development | 192.168.1.101 | 9000 | 10 | Copper |
| 9 | SFP Interconnect 1 | - | 9000 | Trunk | SFP |
| 10 | SFP Interconnect 2 | - | 9000 | Trunk | SFP |

## Jumbo Frames Configuration

### What are Jumbo Frames?

Jumbo frames are Ethernet frames with a payload larger than the standard 1500 bytes (MTU). The DGS-1210-10 supports MTU up to 9,722 bytes.

### Benefits

- **30% reduced CPU overhead** - Fewer packets to process
- **Higher throughput** - More data per packet
- **Lower latency** - Less packet processing delay
- **Optimal for large transfers** - Audio/video files, backups

### When NOT to use Jumbo Frames

- WAN/Internet connections (ISPs use 1500 MTU)
- Connections to devices that don't support jumbo frames
- Guest networks or untrusted devices

### Configuration

**Enable Jumbo Frames (via CLI):**

```
configure terminal
jumbo-frame 9000

! Keep WAN ports at standard MTU
interface ethernet 1/1
  mtu 1500
interface ethernet 1/2
  mtu 1500

! Enable jumbo on all internal ports
interface range ethernet 1/3-10
  mtu 9000

end
write memory
```

**Disable Jumbo Frames:**

```
configure terminal
no jumbo-frame

interface range ethernet 1/1-10
  mtu 1500

end
write memory
```

### Verify Jumbo Frames on Linux

```bash
# Check interface MTU
ip link show eth0

# Set MTU
sudo ip link set eth0 mtu 9000

# Verify path MTU to destination
ping -M do -s 8972 192.168.1.20
```

## VLAN Configuration

| VLAN ID | Name | Description | Ports |
|---------|------|-------------|-------|
| 1 | MANAGEMENT | Switch management, WAN uplinks | 1, 2 |
| 10 | PRODUCTION | Servers and workstations | 3, 4, 7, 8 |
| 20 | STORAGE | NAS/SAN traffic | 5, 6 |
| 30 | IOT | IoT devices (isolated) | - |
| 99 | GUEST | Guest network (isolated) | - |

## QoS Configuration

Priority queues for media traffic:

| Queue | Priority | Traffic Type |
|-------|----------|--------------|
| 7 | Highest | Real-time audio (VoIP, monitoring) |
| 6 | High | Video streaming |
| 5 | Medium-High | Storage traffic (NAS/SAN) |
| 0 | Default | General traffic |

**CLI Configuration:**

```
configure terminal
mls qos

interface range ethernet 1/3-8
  mls qos trust cos
  mls qos cos 5
exit

end
write memory
```

## API Endpoints

### Admin Worker (/admin)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/network/status` | GET | Full network status |
| `/network/jumbo` | GET | Jumbo frames status |
| `/network/jumbo/enable` | POST | Enable jumbo frames |
| `/network/jumbo/disable` | POST | Disable jumbo frames |
| `/network/ports` | GET | All port status |
| `/network/topology` | GET | Network topology |
| `/network/config` | GET | Generate switch config |

### Network Worker (/network)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Network dashboard |
| `/health` | GET | Health check |
| `/api/status` | GET | Network status JSON |
| `/api/jumbo` | GET | Jumbo frame details |
| `/api/ports` | GET | Port information |
| `/api/diagnostics` | GET | Run diagnostics |

## Voice Commands (CODEMASTER)

| Command | Action |
|---------|--------|
| "network status" | Show switch status |
| "jumbo frames" | Check jumbo frame status |
| "enable jumbo" | Enable 9000 MTU |
| "disable jumbo" | Reset to 1500 MTU |
| "port status" | Show all ports |
| "topology" | Show network map |
| "aquarium" | Check NAS status |

## Scripts

### speed-boost.sh

Optimizes both Cloudflare and local network:

```bash
./scripts/speed-boost.sh --all      # All optimizations
./scripts/speed-boost.sh --cloudflare  # Cloudflare only
./scripts/speed-boost.sh --network   # Network only
./scripts/speed-boost.sh --status    # Show current status
```

### network-config.sh

Generates switch configurations:

```bash
./scripts/network-config.sh jumbo-enable    # Enable jumbo frames
./scripts/network-config.sh jumbo-disable   # Disable jumbo frames
./scripts/network-config.sh jumbo-status    # Show MTU config
./scripts/network-config.sh vlan-setup      # Configure VLANs
./scripts/network-config.sh qos-setup       # Configure QoS
./scripts/network-config.sh full-setup      # Complete config
```

## Troubleshooting

### Jumbo Frames Not Working

1. **Verify all devices support jumbo frames**
   - Switch, NIC, NAS all must support same MTU

2. **Check MTU on all interfaces**
   ```bash
   ip link show | grep mtu
   ```

3. **Test path MTU**
   ```bash
   # Send 8972 byte packet (9000 - 28 header)
   ping -M do -s 8972 <destination>
   ```

4. **Check switch port MTU**
   - Web UI: System > Jumbo Frame
   - CLI: `show jumbo-frame`

### Port Not Linking

1. Check cable connection
2. Verify cable type (Cat5e/Cat6 for Gigabit)
3. Check port status in switch UI
4. Try different port
5. Run cable diagnostics

### Performance Issues

1. **Check for errors**
   ```bash
   # On Linux
   ip -s link show eth0
   ```

2. **Verify QoS is enabled**
   - Check priority queues in switch UI

3. **Check for duplex mismatch**
   - Ensure auto-negotiation or matched settings

## Security Recommendations

1. **Disable unused ports**
2. **Enable port security** (MAC limiting)
3. **Use HTTPS for management** (disable HTTP)
4. **Enable SSH, disable Telnet**
5. **Use SNMPv3** (disable v1/v2c)
6. **Isolate guest/IoT VLANs**

## Maintenance

### Firmware Updates

1. Download latest firmware from D-Link
2. Backup current configuration
3. Upload via Web UI or TFTP
4. Reboot switch
5. Verify configuration

### Configuration Backup

```bash
# Via TFTP
copy running-config tftp://<server>/dgs1210-backup.cfg

# Via Web UI
Tools > Configuration > Download
```

---

## Quick Reference

### Key IP Addresses

| Device | IP Address |
|--------|------------|
| Switch (Management) | 192.168.1.1 |
| Gateway | 192.168.1.254 |
| CODEMASTER Server | 192.168.1.10 |
| Media Server | 192.168.1.11 |
| THE AQUARIUM NAS | 192.168.1.20 |
| Backup NAS | 192.168.1.21 |
| Audio Workstation | 192.168.1.100 |
| Dev Workstation | 192.168.1.101 |

### Key Settings

- **Jumbo Frame MTU**: 9000
- **Standard MTU**: 1500 (WAN only)
- **Management VLAN**: 1
- **Production VLAN**: 10
- **Storage VLAN**: 20

---

**GORUNFREE — NOIZY.AI Network Infrastructure**

Built by Rob Plowman + Claude — December 2025
