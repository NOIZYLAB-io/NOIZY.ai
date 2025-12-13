#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#
#   ███████╗██████╗ ███████╗███████╗██████╗     ██████╗  ██████╗  ██████╗ ███████╗████████╗
#   ██╔════╝██╔══██╗██╔════╝██╔════╝██╔══██╗    ██╔══██╗██╔═══██╗██╔═══██╗██╔════╝╚══██╔══╝
#   ███████╗██████╔╝█████╗  █████╗  ██║  ██║    ██████╔╝██║   ██║██║   ██║███████╗   ██║
#   ╚════██║██╔═══╝ ██╔══╝  ██╔══╝  ██║  ██║    ██╔══██╗██║   ██║██║   ██║╚════██║   ██║
#   ███████║██║     ███████╗███████╗██████╔╝    ██████╔╝╚██████╔╝╚██████╔╝███████║   ██║
#   ╚══════╝╚═╝     ╚══════╝╚══════╝╚═════╝     ╚═════╝  ╚═════╝  ╚═════╝ ╚══════╝   ╚═╝
#
#   NOIZY.AI SPEED BOOST SCRIPT
#   Maximum Performance Optimization for Cloudflare & Network Infrastructure
#
#   Usage: ./speed-boost.sh [options]
#
#   Options:
#     --cloudflare    Optimize Cloudflare settings
#     --network       Optimize local network (jumbo frames, etc.)
#     --all           Run all optimizations (default)
#     --status        Show current optimization status
#
#   GORUNFREE — Rob Plowman + Claude — December 2025
#
# ═══════════════════════════════════════════════════════════════════════════════

set -e

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Cloudflare Configuration
ZONE_ID="${CF_ZONE_ID:-d801959518bee8d71333263a16b32afd}"
API_TOKEN="${CF_API_TOKEN:-}"
API_BASE="https://api.cloudflare.com/client/v4"

# Network Configuration - DGS-1210-10
SWITCH_IP="${SWITCH_IP:-192.168.1.1}"
SWITCH_USER="${SWITCH_USER:-admin}"
DEFAULT_MTU=9000

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# Options
DO_CLOUDFLARE=false
DO_NETWORK=false
DO_STATUS=false

# ═══════════════════════════════════════════════════════════════════════════════
# HELPER FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

print_banner() {
    echo -e "${CYAN}"
    echo "  ╔═══════════════════════════════════════════════════════════════╗"
    echo "  ║                                                               ║"
    echo "  ║   ⚡ SPEED BOOST ⚡                                          ║"
    echo "  ║                                                               ║"
    echo "  ║   NOIZY.AI Performance Optimization                          ║"
    echo "  ║   Maximum Throughput • Zero Latency • GORUNFREE              ║"
    echo "  ║                                                               ║"
    echo "  ╚═══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

log_error() {
    echo -e "${RED}[✗]${NC} $1"
}

log_section() {
    echo ""
    echo -e "${PURPLE}════════════════════════════════════════════════════════════════${NC}"
    echo -e "${PURPLE}  $1${NC}"
    echo -e "${PURPLE}════════════════════════════════════════════════════════════════${NC}"
    echo ""
}

parse_args() {
    if [[ $# -eq 0 ]]; then
        DO_CLOUDFLARE=true
        DO_NETWORK=true
    fi

    for arg in "$@"; do
        case $arg in
            --cloudflare)
                DO_CLOUDFLARE=true
                ;;
            --network)
                DO_NETWORK=true
                ;;
            --all)
                DO_CLOUDFLARE=true
                DO_NETWORK=true
                ;;
            --status)
                DO_STATUS=true
                ;;
            --help)
                echo "Usage: ./speed-boost.sh [--cloudflare] [--network] [--all] [--status]"
                exit 0
                ;;
        esac
    done
}

# ═══════════════════════════════════════════════════════════════════════════════
# CLOUDFLARE SPEED OPTIMIZATIONS
# ═══════════════════════════════════════════════════════════════════════════════

cf_api() {
    local method=$1
    local endpoint=$2
    local data=$3

    if [[ -z "$API_TOKEN" ]]; then
        log_error "CF_API_TOKEN not set. Export it or set in environment."
        return 1
    fi

    curl -s -X "$method" \
        "$API_BASE$endpoint" \
        -H "Authorization: Bearer $API_TOKEN" \
        -H "Content-Type: application/json" \
        ${data:+-d "$data"}
}

cf_set_setting() {
    local id=$1
    local value=$2
    local name=$3

    local result=$(cf_api PATCH "/zones/$ZONE_ID/settings/$id" "{\"value\":$value}")
    local success=$(echo "$result" | grep -o '"success":true' || echo "")

    if [[ -n "$success" ]]; then
        log_success "$name"
    else
        local error=$(echo "$result" | grep -o '"message":"[^"]*"' | head -1 || echo "Unknown error")
        log_warning "$name - $error"
    fi
}

optimize_cloudflare() {
    log_section "CLOUDFLARE SPEED OPTIMIZATIONS"

    if [[ -z "$API_TOKEN" ]]; then
        log_error "CF_API_TOKEN environment variable not set"
        log_info "Set it with: export CF_API_TOKEN='your-token-here'"
        return 1
    fi

    log_info "Enabling 16+ speed optimizations for noizy.ai..."
    echo ""

    # Compression & Minification
    log_info "Compression & Minification..."
    cf_set_setting "minify" '{"css":"on","html":"on","js":"on"}' "Auto Minify (CSS/HTML/JS)"
    cf_set_setting "brotli" '"on"' "Brotli Compression"

    # Protocol Optimizations
    echo ""
    log_info "Protocol Optimizations..."
    cf_set_setting "http2" '"on"' "HTTP/2"
    cf_set_setting "http3" '"on"' "HTTP/3 (QUIC)"
    cf_set_setting "0rtt" '"on"' "0-RTT Connection Resumption"

    # Speed Features
    echo ""
    log_info "Speed Features..."
    cf_set_setting "rocket_loader" '"on"' "Rocket Loader"
    cf_set_setting "early_hints" '"on"' "Early Hints (103)"
    cf_set_setting "prefetch_preload" '"on"' "Prefetch Preload"

    # Security & Performance
    echo ""
    log_info "Security + Performance..."
    cf_set_setting "always_use_https" '"on"' "Always Use HTTPS"
    cf_set_setting "automatic_https_rewrites" '"on"' "Automatic HTTPS Rewrites"
    cf_set_setting "min_tls_version" '"1.2"' "Minimum TLS 1.2"
    cf_set_setting "tls_1_3" '"on"' "TLS 1.3"

    # Caching
    echo ""
    log_info "Caching Optimizations..."
    cf_set_setting "browser_cache_ttl" '14400' "Browser Cache TTL (4 hours)"
    cf_set_setting "always_online" '"on"' "Always Online"

    # Real-time Features
    echo ""
    log_info "Real-time Features..."
    cf_set_setting "websockets" '"on"' "WebSockets"
    cf_set_setting "opportunistic_encryption" '"on"' "Opportunistic Encryption"
    cf_set_setting "ip_geolocation" '"on"' "IP Geolocation"

    echo ""
    log_success "Cloudflare optimizations complete!"
}

# ═══════════════════════════════════════════════════════════════════════════════
# NETWORK SPEED OPTIMIZATIONS (JUMBO FRAMES)
# ═══════════════════════════════════════════════════════════════════════════════

optimize_network() {
    log_section "NETWORK SPEED OPTIMIZATIONS"

    log_info "DGS-1210-10 Switch Optimization"
    log_info "Target MTU: $DEFAULT_MTU (Jumbo Frames)"
    echo ""

    # Check if we can reach the switch
    if ping -c 1 -W 2 "$SWITCH_IP" &> /dev/null; then
        log_success "Switch reachable at $SWITCH_IP"
    else
        log_warning "Switch at $SWITCH_IP not reachable"
        log_info "Generating configuration commands for manual application..."
    fi

    echo ""
    log_info "DGS-1210-10 Jumbo Frames Configuration:"
    echo ""
    echo -e "${CYAN}  # Enable Jumbo Frames globally${NC}"
    echo "  configure terminal"
    echo "  jumbo-frame $DEFAULT_MTU"
    echo "  end"
    echo "  write memory"
    echo ""

    echo -e "${CYAN}  # Per-port MTU configuration:${NC}"
    echo ""
    echo "  # Ports 1-2: WAN Uplinks (standard MTU for compatibility)"
    echo "  interface ethernet 1/1"
    echo "  mtu 1500"
    echo "  interface ethernet 1/2"
    echo "  mtu 1500"
    echo ""
    echo "  # Ports 3-8: Servers/Storage/Workstations (jumbo frames)"
    for port in {3..8}; do
        echo "  interface ethernet 1/$port"
        echo "  mtu $DEFAULT_MTU"
    done
    echo ""
    echo "  # Ports 9-10: SFP Interconnects (jumbo frames)"
    echo "  interface ethernet 1/9"
    echo "  mtu $DEFAULT_MTU"
    echo "  interface ethernet 1/10"
    echo "  mtu $DEFAULT_MTU"
    echo ""
    echo "  end"
    echo "  write memory"
    echo ""

    # Local interface optimization (if running on Linux)
    if [[ -f /proc/sys/net/core/rmem_max ]]; then
        echo ""
        log_info "Local System Network Tuning:"
        echo ""
        echo -e "${CYAN}  # TCP Buffer Optimization (run as root):${NC}"
        echo "  sysctl -w net.core.rmem_max=16777216"
        echo "  sysctl -w net.core.wmem_max=16777216"
        echo "  sysctl -w net.ipv4.tcp_rmem='4096 87380 16777216'"
        echo "  sysctl -w net.ipv4.tcp_wmem='4096 65536 16777216'"
        echo ""
        echo -e "${CYAN}  # Enable TCP BBR Congestion Control:${NC}"
        echo "  sysctl -w net.core.default_qdisc=fq"
        echo "  sysctl -w net.ipv4.tcp_congestion_control=bbr"
        echo ""
        echo -e "${CYAN}  # Set interface MTU (replace eth0 with your interface):${NC}"
        echo "  ip link set eth0 mtu $DEFAULT_MTU"
        echo ""
    fi

    log_success "Network optimization commands generated!"
}

# ═══════════════════════════════════════════════════════════════════════════════
# STATUS CHECK
# ═══════════════════════════════════════════════════════════════════════════════

show_status() {
    log_section "CURRENT OPTIMIZATION STATUS"

    # Cloudflare Status
    log_info "Cloudflare Settings for noizy.ai:"
    echo ""

    if [[ -n "$API_TOKEN" ]]; then
        local settings=$(cf_api GET "/zones/$ZONE_ID/settings")

        # Parse and display key settings
        for setting in minify brotli http2 http3 rocket_loader early_hints always_use_https tls_1_3 websockets; do
            local value=$(echo "$settings" | grep -o "\"id\":\"$setting\"[^}]*\"value\":[^,}]*" | grep -o '"value":[^,}]*' | cut -d':' -f2)
            if [[ -n "$value" ]]; then
                echo -e "  ${setting}: ${GREEN}${value}${NC}"
            fi
        done
    else
        log_warning "CF_API_TOKEN not set - cannot fetch Cloudflare status"
    fi

    echo ""

    # Network Status
    log_info "Network Status:"
    echo ""

    # Check local MTU
    if command -v ip &> /dev/null; then
        echo "  Local Interface MTU:"
        ip link show 2>/dev/null | grep -E "^[0-9]+:" | while read -r line; do
            local iface=$(echo "$line" | awk '{print $2}' | tr -d ':')
            local mtu=$(echo "$line" | grep -o 'mtu [0-9]*' | awk '{print $2}')
            if [[ -n "$mtu" ]]; then
                if [[ $mtu -gt 1500 ]]; then
                    echo -e "    ${iface}: ${GREEN}${mtu}${NC} (Jumbo Frames)"
                else
                    echo -e "    ${iface}: ${YELLOW}${mtu}${NC} (Standard)"
                fi
            fi
        done
    fi

    # Check switch reachability
    echo ""
    echo "  DGS-1210-10 Switch ($SWITCH_IP):"
    if ping -c 1 -W 2 "$SWITCH_IP" &> /dev/null; then
        echo -e "    Status: ${GREEN}Reachable${NC}"
    else
        echo -e "    Status: ${YELLOW}Not Reachable${NC}"
    fi

    echo ""
    log_success "Status check complete!"
}

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

main() {
    parse_args "$@"
    print_banner

    if [[ $DO_STATUS == true ]]; then
        show_status
        exit 0
    fi

    if [[ $DO_CLOUDFLARE == true ]]; then
        optimize_cloudflare
    fi

    if [[ $DO_NETWORK == true ]]; then
        optimize_network
    fi

    echo ""
    echo -e "${GREEN}════════════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}  SPEED BOOST COMPLETE! 🚀${NC}"
    echo -e "${GREEN}════════════════════════════════════════════════════════════════${NC}"
    echo ""
    echo -e "${PURPLE}  GORUNFREE — Maximum Performance Activated!${NC}"
    echo ""
}

main "$@"
