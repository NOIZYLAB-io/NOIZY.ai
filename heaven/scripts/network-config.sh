#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#
#   ███╗   ██╗███████╗████████╗██╗    ██╗ ██████╗ ██████╗ ██╗  ██╗
#   ████╗  ██║██╔════╝╚══██╔══╝██║    ██║██╔═══██╗██╔══██╗██║ ██╔╝
#   ██╔██╗ ██║█████╗     ██║   ██║ █╗ ██║██║   ██║██████╔╝█████╔╝
#   ██║╚██╗██║██╔══╝     ██║   ██║███╗██║██║   ██║██╔══██╗██╔═██╗
#   ██║ ╚████║███████╗   ██║   ╚███╔███╔╝╚██████╔╝██║  ██║██║  ██╗
#   ╚═╝  ╚═══╝╚══════╝   ╚═╝    ╚══╝╚══╝  ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝
#
#   NOIZY.AI DGS-1210-10 NETWORK CONFIGURATION SCRIPT
#   Jumbo Frames • VLANs • QoS • Link Aggregation
#
#   Usage: ./network-config.sh [command] [options]
#
#   Commands:
#     jumbo-enable     Enable jumbo frames (9000 MTU)
#     jumbo-disable    Disable jumbo frames (1500 MTU)
#     jumbo-status     Show current MTU configuration
#     vlan-setup       Configure VLANs
#     qos-setup        Configure QoS for media traffic
#     lag-setup        Configure link aggregation
#     full-setup       Run complete network setup
#     generate-config  Generate switch configuration file
#
#   GORUNFREE — Rob Plowman + Claude — December 2025
#
# ═══════════════════════════════════════════════════════════════════════════════

set -e

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

# DGS-1210-10 Settings
SWITCH_MODEL="DGS-1210-10"
SWITCH_IP="${SWITCH_IP:-192.168.1.1}"
SWITCH_USER="${SWITCH_USER:-admin}"
SWITCH_PASS="${SWITCH_PASS:-}"

# MTU Settings
JUMBO_MTU=9000
STANDARD_MTU=1500

# VLAN Configuration
VLAN_MGMT=1
VLAN_PROD=10
VLAN_STORAGE=20
VLAN_IOT=30
VLAN_GUEST=99

# Port Assignments
PORTS_WAN="1 2"
PORTS_SERVER="3 4"
PORTS_STORAGE="5 6"
PORTS_WORKSTATION="7 8"
PORTS_SFP="9 10"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# ═══════════════════════════════════════════════════════════════════════════════
# HELPER FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

print_banner() {
    echo -e "${CYAN}"
    echo "  ╔═══════════════════════════════════════════════════════════════╗"
    echo "  ║                                                               ║"
    echo "  ║   DGS-1210-10 NETWORK CONFIGURATION                          ║"
    echo "  ║   10-Port Gigabit Smart Managed Switch                       ║"
    echo "  ║                                                               ║"
    echo "  ║   NOIZY.AI Infrastructure — GORUNFREE                        ║"
    echo "  ║                                                               ║"
    echo "  ╚═══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[!]${NC} $1"; }
log_error() { echo -e "${RED}[✗]${NC} $1"; }

log_section() {
    echo ""
    echo -e "${PURPLE}════════════════════════════════════════════════════════════════${NC}"
    echo -e "${PURPLE}  $1${NC}"
    echo -e "${PURPLE}════════════════════════════════════════════════════════════════${NC}"
    echo ""
}

# ═══════════════════════════════════════════════════════════════════════════════
# JUMBO FRAMES CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

jumbo_enable() {
    log_section "ENABLING JUMBO FRAMES (MTU $JUMBO_MTU)"

    cat << 'EOF'
! DGS-1210-10 Jumbo Frames Configuration
! Apply via Web UI (System > Jumbo Frame) or CLI

configure terminal

! Enable global jumbo frame support
jumbo-frame 9000

! Configure per-port MTU settings:

! Ports 1-2: WAN Uplinks (keep standard MTU for ISP compatibility)
interface ethernet 1/1
  description "WAN Uplink Primary"
  mtu 1500
  no shutdown
exit

interface ethernet 1/2
  description "WAN Uplink Backup"
  mtu 1500
  no shutdown
exit

! Ports 3-4: Server Connections (jumbo frames enabled)
interface ethernet 1/3
  description "Server 1 - CODEMASTER Host"
  mtu 9000
  no shutdown
exit

interface ethernet 1/4
  description "Server 2 - Media Processing"
  mtu 9000
  no shutdown
exit

! Ports 5-6: Storage Network (jumbo frames enabled)
interface ethernet 1/5
  description "NAS Primary - THE AQUARIUM"
  mtu 9000
  no shutdown
exit

interface ethernet 1/6
  description "NAS Backup"
  mtu 9000
  no shutdown
exit

! Ports 7-8: Workstation Connections
interface ethernet 1/7
  description "Workstation 1 - Audio Production"
  mtu 9000
  no shutdown
exit

interface ethernet 1/8
  description "Workstation 2 - Development"
  mtu 9000
  no shutdown
exit

! Ports 9-10: SFP Interconnects
interface ethernet 1/9
  description "SFP Interconnect 1"
  mtu 9000
  no shutdown
exit

interface ethernet 1/10
  description "SFP Interconnect 2"
  mtu 9000
  no shutdown
exit

end

! Save configuration
write memory

EOF

    log_success "Jumbo frames configuration generated!"
    log_info "Apply via switch Web UI or CLI"
}

jumbo_disable() {
    log_section "DISABLING JUMBO FRAMES (MTU $STANDARD_MTU)"

    cat << 'EOF'
! DGS-1210-10 Standard MTU Configuration

configure terminal

! Disable global jumbo frames
no jumbo-frame

! Reset all ports to standard MTU
interface range ethernet 1/1-10
  mtu 1500
exit

end
write memory

EOF

    log_success "Standard MTU configuration generated!"
}

jumbo_status() {
    log_section "JUMBO FRAMES STATUS"

    echo "DGS-1210-10 Expected Port MTU Configuration:"
    echo ""
    printf "%-10s %-25s %-10s %-15s\n" "Port" "Description" "MTU" "Status"
    echo "────────────────────────────────────────────────────────────"
    printf "%-10s %-25s %-10s %-15s\n" "1" "WAN Uplink Primary" "1500" "Standard"
    printf "%-10s %-25s %-10s %-15s\n" "2" "WAN Uplink Backup" "1500" "Standard"
    printf "%-10s %-25s %-10s %-15s\n" "3" "Server 1 - CODEMASTER" "9000" "Jumbo"
    printf "%-10s %-25s %-10s %-15s\n" "4" "Server 2 - Media" "9000" "Jumbo"
    printf "%-10s %-25s %-10s %-15s\n" "5" "NAS Primary - AQUARIUM" "9000" "Jumbo"
    printf "%-10s %-25s %-10s %-15s\n" "6" "NAS Backup" "9000" "Jumbo"
    printf "%-10s %-25s %-10s %-15s\n" "7" "Workstation 1 - Audio" "9000" "Jumbo"
    printf "%-10s %-25s %-10s %-15s\n" "8" "Workstation 2 - Dev" "9000" "Jumbo"
    printf "%-10s %-25s %-10s %-15s\n" "9" "SFP Interconnect 1" "9000" "Jumbo"
    printf "%-10s %-25s %-10s %-15s\n" "10" "SFP Interconnect 2" "9000" "Jumbo"
    echo ""

    # Check local system MTU
    if command -v ip &> /dev/null; then
        echo ""
        log_info "Local System Interface MTU:"
        ip link show 2>/dev/null | grep -E "mtu [0-9]+" | while read -r line; do
            iface=$(echo "$line" | awk '{print $2}' | tr -d ':')
            mtu=$(echo "$line" | grep -o 'mtu [0-9]*' | awk '{print $2}')
            if [[ "$iface" != "lo:" && -n "$mtu" ]]; then
                status="Standard"
                color=$YELLOW
                if [[ $mtu -gt 1500 ]]; then
                    status="Jumbo"
                    color=$GREEN
                fi
                echo -e "  $iface: ${color}${mtu}${NC} ($status)"
            fi
        done
    fi
}

# ═══════════════════════════════════════════════════════════════════════════════
# VLAN CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

vlan_setup() {
    log_section "VLAN CONFIGURATION"

    cat << EOF
! DGS-1210-10 VLAN Configuration for NOIZY.AI

configure terminal

! Create VLANs
vlan $VLAN_MGMT
  name MANAGEMENT
exit

vlan $VLAN_PROD
  name PRODUCTION
exit

vlan $VLAN_STORAGE
  name STORAGE
exit

vlan $VLAN_IOT
  name IOT-DEVICES
exit

vlan $VLAN_GUEST
  name GUEST
exit

! Assign ports to VLANs

! WAN Ports - VLAN 1 (Management)
interface ethernet 1/1
  switchport mode access
  switchport access vlan $VLAN_MGMT
exit

interface ethernet 1/2
  switchport mode access
  switchport access vlan $VLAN_MGMT
exit

! Server Ports - Production VLAN
interface ethernet 1/3
  switchport mode trunk
  switchport trunk allowed vlan $VLAN_PROD,$VLAN_STORAGE
  switchport trunk native vlan $VLAN_PROD
exit

interface ethernet 1/4
  switchport mode trunk
  switchport trunk allowed vlan $VLAN_PROD,$VLAN_STORAGE
  switchport trunk native vlan $VLAN_PROD
exit

! Storage Ports - Storage VLAN
interface ethernet 1/5
  switchport mode access
  switchport access vlan $VLAN_STORAGE
exit

interface ethernet 1/6
  switchport mode access
  switchport access vlan $VLAN_STORAGE
exit

! Workstation Ports - Production VLAN
interface ethernet 1/7
  switchport mode access
  switchport access vlan $VLAN_PROD
exit

interface ethernet 1/8
  switchport mode access
  switchport access vlan $VLAN_PROD
exit

! SFP Uplinks - Trunk all VLANs
interface ethernet 1/9
  switchport mode trunk
  switchport trunk allowed vlan all
exit

interface ethernet 1/10
  switchport mode trunk
  switchport trunk allowed vlan all
exit

end
write memory

EOF

    log_success "VLAN configuration generated!"
}

# ═══════════════════════════════════════════════════════════════════════════════
# QOS CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

qos_setup() {
    log_section "QoS CONFIGURATION (Media Priority)"

    cat << 'EOF'
! DGS-1210-10 QoS Configuration for Audio/Video Traffic

configure terminal

! Enable QoS globally
mls qos

! Define CoS to DSCP mapping
! Priority levels: 7 (highest) to 0 (lowest)
mls qos map cos-dscp 0 8 16 24 32 40 48 56

! Voice/Audio traffic - Highest priority (CoS 7)
! Video traffic - High priority (CoS 6)
! Storage traffic - Medium-high priority (CoS 5)
! Management traffic - Medium priority (CoS 4)
! Default traffic - Low priority (CoS 0)

! Configure port trust settings
! Server and workstation ports trust CoS markings
interface range ethernet 1/3-8
  mls qos trust cos
  mls qos cos 5
exit

! Storage ports - high priority for NAS traffic
interface range ethernet 1/5-6
  mls qos cos 5
exit

! Create traffic classes for audio/video
class-map match-all AUDIO-TRAFFIC
  match dscp ef
exit

class-map match-all VIDEO-TRAFFIC
  match dscp af41
exit

class-map match-all STORAGE-TRAFFIC
  match dscp af31
exit

! Apply policy to prioritize media traffic
policy-map MEDIA-PRIORITY
  class AUDIO-TRAFFIC
    set cos 7
    priority percent 30
  class VIDEO-TRAFFIC
    set cos 6
    bandwidth percent 40
  class STORAGE-TRAFFIC
    set cos 5
    bandwidth percent 20
  class class-default
    bandwidth percent 10
exit

! Apply policy to server/workstation interfaces
interface range ethernet 1/3-8
  service-policy input MEDIA-PRIORITY
exit

end
write memory

EOF

    log_success "QoS configuration generated!"
    log_info "This prioritizes audio/video traffic for THE AQUARIUM workflows"
}

# ═══════════════════════════════════════════════════════════════════════════════
# LINK AGGREGATION CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

lag_setup() {
    log_section "LINK AGGREGATION (LAG) CONFIGURATION"

    cat << 'EOF'
! DGS-1210-10 Link Aggregation Configuration
! Bond storage ports for increased bandwidth

configure terminal

! Create LAG group for storage (ports 5-6)
interface port-channel 1
  description "Storage LAG - THE AQUARIUM"
exit

interface ethernet 1/5
  channel-group 1 mode active
exit

interface ethernet 1/6
  channel-group 1 mode active
exit

! Configure LAG interface
interface port-channel 1
  mtu 9000
  switchport mode access
  switchport access vlan 20
exit

! Optional: Create LAG for SFP uplinks (ports 9-10)
interface port-channel 2
  description "SFP Uplink LAG"
exit

interface ethernet 1/9
  channel-group 2 mode active
exit

interface ethernet 1/10
  channel-group 2 mode active
exit

interface port-channel 2
  mtu 9000
  switchport mode trunk
  switchport trunk allowed vlan all
exit

end
write memory

EOF

    log_success "Link aggregation configuration generated!"
    log_info "LAG provides 2Gbps aggregate bandwidth for storage"
}

# ═══════════════════════════════════════════════════════════════════════════════
# FULL CONFIGURATION GENERATOR
# ═══════════════════════════════════════════════════════════════════════════════

full_setup() {
    log_section "FULL DGS-1210-10 CONFIGURATION"

    log_info "Generating complete switch configuration..."
    echo ""

    OUTPUT_FILE="${SCRIPT_DIR:-/tmp}/dgs1210-config-$(date +%Y%m%d-%H%M%S).txt"

    {
        echo "!"
        echo "! ═══════════════════════════════════════════════════════════════════"
        echo "! DGS-1210-10 COMPLETE CONFIGURATION"
        echo "! NOIZY.AI Infrastructure"
        echo "! Generated: $(date)"
        echo "! ═══════════════════════════════════════════════════════════════════"
        echo "!"
        echo ""

        echo "! ─────────────────────────────────────────────────────────────────"
        echo "! SYSTEM SETTINGS"
        echo "! ─────────────────────────────────────────────────────────────────"
        echo ""
        echo "hostname NOIZY-SWITCH-01"
        echo "ip address 192.168.1.1 255.255.255.0"
        echo "ip default-gateway 192.168.1.254"
        echo ""

        echo "! ─────────────────────────────────────────────────────────────────"
        echo "! JUMBO FRAMES"
        echo "! ─────────────────────────────────────────────────────────────────"
        jumbo_enable 2>/dev/null | grep -v "^\[" | grep -v "^$" | grep -v "^═"

        echo ""
        echo "! ─────────────────────────────────────────────────────────────────"
        echo "! VLAN CONFIGURATION"
        echo "! ─────────────────────────────────────────────────────────────────"
        vlan_setup 2>/dev/null | grep -v "^\[" | grep -v "^$" | grep -v "^═"

        echo ""
        echo "! ─────────────────────────────────────────────────────────────────"
        echo "! QoS CONFIGURATION"
        echo "! ─────────────────────────────────────────────────────────────────"
        qos_setup 2>/dev/null | grep -v "^\[" | grep -v "^$" | grep -v "^═"

        echo ""
        echo "! ─────────────────────────────────────────────────────────────────"
        echo "! LINK AGGREGATION"
        echo "! ─────────────────────────────────────────────────────────────────"
        lag_setup 2>/dev/null | grep -v "^\[" | grep -v "^$" | grep -v "^═"

        echo ""
        echo "! ─────────────────────────────────────────────────────────────────"
        echo "! SECURITY SETTINGS"
        echo "! ─────────────────────────────────────────────────────────────────"
        echo ""
        echo "! Enable HTTPS management"
        echo "ip http secure-server"
        echo "no ip http server"
        echo ""
        echo "! Disable Telnet, enable SSH"
        echo "ip ssh server"
        echo "no telnet-server"
        echo ""
        echo "! SNMP v3 only"
        echo "snmp-server enable"
        echo "snmp-server version v3"
        echo ""
        echo "! Port security"
        echo "interface range ethernet 1/3-8"
        echo "  switchport port-security"
        echo "  switchport port-security maximum 3"
        echo "  switchport port-security violation restrict"
        echo "exit"
        echo ""

        echo "! ─────────────────────────────────────────────────────────────────"
        echo "! SAVE CONFIGURATION"
        echo "! ─────────────────────────────────────────────────────────────────"
        echo ""
        echo "end"
        echo "write memory"
        echo ""
        echo "! ═══════════════════════════════════════════════════════════════════"
        echo "! END OF CONFIGURATION"
        echo "! GORUNFREE — NOIZY.AI"
        echo "! ═══════════════════════════════════════════════════════════════════"

    } > "$OUTPUT_FILE"

    log_success "Complete configuration saved to: $OUTPUT_FILE"
    echo ""
    log_info "To apply configuration:"
    echo "  1. Log into switch web UI at http://$SWITCH_IP"
    echo "  2. Navigate to Tools > Configuration > Upload"
    echo "  3. Upload the generated configuration file"
    echo "  4. Or use CLI: copy tftp://<server>/$OUTPUT_FILE running-config"
}

generate_config() {
    full_setup
}

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

usage() {
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  jumbo-enable     Enable jumbo frames (9000 MTU)"
    echo "  jumbo-disable    Disable jumbo frames (1500 MTU)"
    echo "  jumbo-status     Show current MTU configuration"
    echo "  vlan-setup       Configure VLANs"
    echo "  qos-setup        Configure QoS for media traffic"
    echo "  lag-setup        Configure link aggregation"
    echo "  full-setup       Run complete network setup"
    echo "  generate-config  Generate switch configuration file"
    echo ""
    echo "Environment Variables:"
    echo "  SWITCH_IP        Switch management IP (default: 192.168.1.1)"
    echo "  SWITCH_USER      Switch admin username (default: admin)"
    echo "  SWITCH_PASS      Switch admin password"
    echo ""
}

main() {
    print_banner

    case "${1:-help}" in
        jumbo-enable)
            jumbo_enable
            ;;
        jumbo-disable)
            jumbo_disable
            ;;
        jumbo-status)
            jumbo_status
            ;;
        vlan-setup)
            vlan_setup
            ;;
        qos-setup)
            qos_setup
            ;;
        lag-setup)
            lag_setup
            ;;
        full-setup|full)
            full_setup
            ;;
        generate-config|generate)
            generate_config
            ;;
        help|--help|-h)
            usage
            ;;
        *)
            log_error "Unknown command: $1"
            usage
            exit 1
            ;;
    esac

    echo ""
    echo -e "${PURPLE}  GORUNFREE — NOIZY.AI Network Infrastructure${NC}"
    echo ""
}

main "$@"
