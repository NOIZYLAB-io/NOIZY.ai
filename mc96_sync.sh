#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#
#   ███╗   ███╗ ██████╗ █████╗  ██████╗     ███████╗██╗   ██╗███╗   ██╗ ██████╗
#   ████╗ ████║██╔════╝██╔══██╗██╔════╝     ██╔════╝╚██╗ ██╔╝████╗  ██║██╔════╝
#   ██╔████╔██║██║     ╚██████║███████╗     ███████╗ ╚████╔╝ ██╔██╗ ██║██║
#   ██║╚██╔╝██║██║      ╚═══██║██╔═══██╗    ╚════██║  ╚██╔╝  ██║╚██╗██║██║
#   ██║ ╚═╝ ██║╚██████╗ █████╔╝╚██████╔╝    ███████║   ██║   ██║ ╚████║╚██████╗
#   ╚═╝     ╚═╝ ╚═════╝ ╚════╝  ╚═════╝     ╚══════╝   ╚═╝   ╚═╝  ╚═══╝ ╚═════╝
#
#   MC96 CLOUD SYNC — Push network data to mc96-monitor
#   GORUNFREE - Rob Plowman + Claude - December 2025
#
# ═══════════════════════════════════════════════════════════════════════════════

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'
BOLD='\033[1m'

# Config
DATA_DIR="$HOME/.mc96"
DISCOVERY_FILE="$DATA_DIR/discovery.json"
PORT_CONFIG="$DATA_DIR/ports.json"
SWITCH_CONFIG="$DATA_DIR/switch.json"

# Cloud endpoint
CLOUD_URL="${MC96_CLOUD_URL:-https://mc96-monitor.fishmusicinc.workers.dev}"

# ═══════════════════════════════════════════════════════════════════════════════
# FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

print_banner() {
    echo -e "${CYAN}"
    echo "╔═══════════════════════════════════════════════════════════════════╗"
    echo "║                                                                   ║"
    echo "║   MC96 CLOUD SYNC                                                 ║"
    echo "║   Pushing REAL data to mc96-monitor                               ║"
    echo "║                                                                   ║"
    echo "╚═══════════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

check_curl() {
    if ! command -v curl &> /dev/null; then
        echo -e "${RED}ERROR: curl is required but not installed${NC}"
        exit 1
    fi
}

sync_discovery() {
    if [[ ! -f "$DISCOVERY_FILE" ]]; then
        echo -e "${RED}ERROR: No discovery data found.${NC}"
        echo -e "Run ${YELLOW}./mc96_discover.sh${NC} first"
        return 1
    fi

    echo -e "${CYAN}Syncing discovery data...${NC}"

    local response
    response=$(curl -s -w "\n%{http_code}" -X POST \
        -H "Content-Type: application/json" \
        -d @"$DISCOVERY_FILE" \
        "$CLOUD_URL/api/discovery")

    local http_code=$(echo "$response" | tail -1)
    local body=$(echo "$response" | sed '$d')

    if [[ "$http_code" == "200" || "$http_code" == "201" ]]; then
        echo -e "${GREEN}Discovery data synced successfully${NC}"
        echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"
    else
        echo -e "${RED}Failed to sync discovery data (HTTP $http_code)${NC}"
        echo "$body"
        return 1
    fi
}

sync_switch() {
    if [[ ! -f "$SWITCH_CONFIG" ]]; then
        echo -e "${YELLOW}No switch config found, skipping...${NC}"
        return 0
    fi

    echo -e "${CYAN}Syncing switch configuration...${NC}"

    local response
    response=$(curl -s -w "\n%{http_code}" -X POST \
        -H "Content-Type: application/json" \
        -d @"$SWITCH_CONFIG" \
        "$CLOUD_URL/api/switch")

    local http_code=$(echo "$response" | tail -1)
    local body=$(echo "$response" | sed '$d')

    if [[ "$http_code" == "200" || "$http_code" == "201" ]]; then
        echo -e "${GREEN}Switch config synced successfully${NC}"
    else
        echo -e "${RED}Failed to sync switch config (HTTP $http_code)${NC}"
        echo "$body"
    fi
}

sync_ports() {
    if [[ ! -f "$PORT_CONFIG" ]]; then
        echo -e "${YELLOW}No port mappings found, skipping...${NC}"
        return 0
    fi

    echo -e "${CYAN}Syncing port mappings...${NC}"

    # Read port config and sync each port
    local ports
    ports=$(cat "$PORT_CONFIG")

    local response
    response=$(curl -s -w "\n%{http_code}" -X POST \
        -H "Content-Type: application/json" \
        -d "$ports" \
        "$CLOUD_URL/api/ports/bulk")

    local http_code=$(echo "$response" | tail -1)
    local body=$(echo "$response" | sed '$d')

    if [[ "$http_code" == "200" || "$http_code" == "201" ]]; then
        echo -e "${GREEN}Port mappings synced successfully${NC}"
    else
        echo -e "${RED}Failed to sync port mappings (HTTP $http_code)${NC}"
        echo "$body"
    fi
}

get_diagram() {
    echo -e "${CYAN}Fetching network diagram from cloud...${NC}"
    echo ""

    local response
    response=$(curl -s "$CLOUD_URL/api/diagram")

    if [[ -n "$response" ]]; then
        echo "$response"
    else
        echo -e "${RED}Failed to fetch diagram${NC}"
    fi
}

get_status() {
    echo -e "${CYAN}Fetching status from cloud...${NC}"
    echo ""

    local response
    response=$(curl -s "$CLOUD_URL/api/status")

    if [[ -n "$response" ]]; then
        echo "$response" | python3 -m json.tool 2>/dev/null || echo "$response"
    else
        echo -e "${RED}Failed to fetch status${NC}"
    fi
}

run_sync() {
    print_banner
    check_curl

    echo -e "Cloud URL: ${CYAN}$CLOUD_URL${NC}"
    echo ""

    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}SYNCING TO CLOUD${NC}"
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo ""

    # Sync all data
    sync_discovery
    echo ""
    sync_switch
    echo ""
    sync_ports
    echo ""

    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}SYNC COMPLETE${NC}"
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo ""
    echo -e "View your network diagram:"
    echo -e "  ${CYAN}curl $CLOUD_URL/api/diagram${NC}"
    echo ""
    echo -e "Or run: ${YELLOW}./mc96_sync.sh diagram${NC}"
}

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

case "${1:-}" in
    "diagram")
        get_diagram
        ;;
    "status")
        get_status
        ;;
    "discovery")
        check_curl
        sync_discovery
        ;;
    "switch")
        check_curl
        sync_switch
        ;;
    "ports")
        check_curl
        sync_ports
        ;;
    "help"|"-h"|"--help")
        echo "MC96 Cloud Sync"
        echo ""
        echo "Usage: ./mc96_sync.sh [command]"
        echo ""
        echo "Commands:"
        echo "  (none)      Sync all data to cloud"
        echo "  diagram     Fetch and display network diagram"
        echo "  status      Get cloud status"
        echo "  discovery   Sync only discovery data"
        echo "  switch      Sync only switch config"
        echo "  ports       Sync only port mappings"
        echo "  help        Show this help"
        echo ""
        echo "Environment variables:"
        echo "  MC96_CLOUD_URL   Override cloud endpoint (default: $CLOUD_URL)"
        echo ""
        ;;
    *)
        run_sync
        ;;
esac
