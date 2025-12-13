#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#
#   ███╗   ███╗ ██████╗ █████╗  ██████╗     ██████╗  ██████╗ ██████╗ ████████╗███████╗
#   ████╗ ████║██╔════╝██╔══██╗██╔════╝     ██╔══██╗██╔═══██╗██╔══██╗╚══██╔══╝██╔════╝
#   ██╔████╔██║██║     ╚██████║███████╗     ██████╔╝██║   ██║██████╔╝   ██║   ███████╗
#   ██║╚██╔╝██║██║      ╚═══██║██╔═══██╗    ██╔═══╝ ██║   ██║██╔══██╗   ██║   ╚════██║
#   ██║ ╚═╝ ██║╚██████╗ █████╔╝╚██████╔╝    ██║     ╚██████╔╝██║  ██║   ██║   ███████║
#   ╚═╝     ╚═╝ ╚═════╝ ╚════╝  ╚═════╝     ╚═╝      ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚══════╝
#
#   MC96 PORT MAPPER — Map physical switch ports to devices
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
PURPLE='\033[0;35m'
NC='\033[0m'
BOLD='\033[1m'

# Config
DATA_DIR="$HOME/.mc96"
PORT_CONFIG="$DATA_DIR/ports.json"
SWITCH_CONFIG="$DATA_DIR/switch.json"

# Cloud endpoint
CLOUD_URL="${MC96_CLOUD_URL:-https://mc96-monitor.fishmusicinc.workers.dev}"

# Ensure data directory exists
mkdir -p "$DATA_DIR"

# ═══════════════════════════════════════════════════════════════════════════════
# FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

print_banner() {
    echo -e "${PURPLE}"
    echo "╔═══════════════════════════════════════════════════════════════════╗"
    echo "║                                                                   ║"
    echo "║   MC96 PORT MAPPER                                                ║"
    echo "║   Map physical switch ports to your devices                       ║"
    echo "║                                                                   ║"
    echo "╚═══════════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

init_port_config() {
    if [[ ! -f "$PORT_CONFIG" ]]; then
        echo '{"ports":{}}' > "$PORT_CONFIG"
    fi
}

init_switch_config() {
    if [[ ! -f "$SWITCH_CONFIG" ]]; then
        cat > "$SWITCH_CONFIG" << 'EOF'
{
    "ip": null,
    "name": "MC96 Switch",
    "model": "Unknown",
    "total_ports": 8,
    "updated": null
}
EOF
    fi
}

set_switch() {
    local ip="$1"
    local name="${2:-MC96 Switch}"
    local model="${3:-Unknown}"
    local ports="${4:-8}"

    init_switch_config

    local timestamp=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

    cat > "$SWITCH_CONFIG" << EOF
{
    "ip": "$ip",
    "name": "$name",
    "model": "$model",
    "total_ports": $ports,
    "updated": "$timestamp"
}
EOF

    echo -e "${GREEN}Switch configured:${NC}"
    echo -e "  IP: ${CYAN}$ip${NC}"
    echo -e "  Name: ${CYAN}$name${NC}"
    echo -e "  Model: ${CYAN}$model${NC}"
    echo -e "  Total Ports: ${CYAN}$ports${NC}"
}

set_port() {
    local port_num="$1"
    local device_name="$2"
    local description="${3:-}"

    if [[ -z "$port_num" || -z "$device_name" ]]; then
        echo -e "${RED}ERROR: Port number and device name are required${NC}"
        echo "Usage: ./mc96_ports.sh set <port_num> <device_name> [description]"
        exit 1
    fi

    init_port_config

    local timestamp=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

    # Read current config
    local current
    current=$(cat "$PORT_CONFIG")

    # Use Python to safely update JSON (jq alternative)
    python3 << EOF
import json

with open("$PORT_CONFIG", "r") as f:
    data = json.load(f)

if "ports" not in data:
    data["ports"] = {}

data["ports"]["$port_num"] = {
    "port": $port_num,
    "device": "$device_name",
    "description": "$description",
    "updated": "$timestamp"
}

with open("$PORT_CONFIG", "w") as f:
    json.dump(data, f, indent=2)
EOF

    echo -e "${GREEN}Port $port_num mapped:${NC}"
    echo -e "  Device: ${CYAN}$device_name${NC}"
    if [[ -n "$description" ]]; then
        echo -e "  Description: ${CYAN}$description${NC}"
    fi
}

remove_port() {
    local port_num="$1"

    if [[ -z "$port_num" ]]; then
        echo -e "${RED}ERROR: Port number is required${NC}"
        exit 1
    fi

    init_port_config

    python3 << EOF
import json

with open("$PORT_CONFIG", "r") as f:
    data = json.load(f)

if "ports" in data and "$port_num" in data["ports"]:
    del data["ports"]["$port_num"]
    with open("$PORT_CONFIG", "w") as f:
        json.dump(data, f, indent=2)
    print("Port $port_num removed")
else:
    print("Port $port_num not found")
EOF
}

list_ports() {
    print_banner

    init_port_config
    init_switch_config

    # Show switch info
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}SWITCH CONFIGURATION${NC}"
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"

    if [[ -f "$SWITCH_CONFIG" ]]; then
        local switch_ip=$(python3 -c "import json; print(json.load(open('$SWITCH_CONFIG')).get('ip', 'Not set'))")
        local switch_name=$(python3 -c "import json; print(json.load(open('$SWITCH_CONFIG')).get('name', 'Unknown'))")
        local switch_model=$(python3 -c "import json; print(json.load(open('$SWITCH_CONFIG')).get('model', 'Unknown'))")
        local total_ports=$(python3 -c "import json; print(json.load(open('$SWITCH_CONFIG')).get('total_ports', 8))")

        echo -e "  Switch IP: ${CYAN}$switch_ip${NC}"
        echo -e "  Name: ${CYAN}$switch_name${NC}"
        echo -e "  Model: ${CYAN}$switch_model${NC}"
        echo -e "  Total Ports: ${CYAN}$total_ports${NC}"
    else
        echo -e "  ${YELLOW}No switch configured${NC}"
    fi
    echo ""

    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}PORT MAPPINGS${NC}"
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo ""

    printf "${BOLD}%-6s %-15s %-30s${NC}\n" "PORT" "DEVICE" "DESCRIPTION"
    echo "──────────────────────────────────────────────────────────────"

    # Get total ports from switch config
    local total_ports=8
    if [[ -f "$SWITCH_CONFIG" ]]; then
        total_ports=$(python3 -c "import json; print(json.load(open('$SWITCH_CONFIG')).get('total_ports', 8))")
    fi

    # Display all ports
    for i in $(seq 1 $total_ports); do
        local port_data
        port_data=$(python3 << EOF
import json
import sys

try:
    with open("$PORT_CONFIG", "r") as f:
        data = json.load(f)

    if "ports" in data and "$i" in data["ports"]:
        port = data["ports"]["$i"]
        print(f"{port.get('device', '---')}|{port.get('description', '')}")
    else:
        print("---|")
except:
    print("---|")
EOF
)

        local device=$(echo "$port_data" | cut -d'|' -f1)
        local description=$(echo "$port_data" | cut -d'|' -f2)

        if [[ "$device" == "---" ]]; then
            printf "%-6s ${YELLOW}%-15s${NC} %-30s\n" "$i" "[ empty ]" ""
        else
            # Color code special devices
            case "$device" in
                "GOD"|"GABRIEL"|"DAFIXER"|"SERAPH")
                    printf "%-6s ${CYAN}%-15s${NC} %-30s\n" "$i" "$device" "$description"
                    ;;
                "UPLINK"|"ROUTER"|"WAN")
                    printf "%-6s ${GREEN}%-15s${NC} %-30s\n" "$i" "$device" "$description"
                    ;;
                *)
                    printf "%-6s ${BLUE}%-15s${NC} %-30s\n" "$i" "$device" "$description"
                    ;;
            esac
        fi
    done

    echo ""
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo ""
    echo -e "To sync to cloud: ${YELLOW}./mc96_sync.sh${NC}"
}

show_diagram() {
    init_port_config
    init_switch_config

    local total_ports=8
    local switch_ip="10.90.90.90"
    if [[ -f "$SWITCH_CONFIG" ]]; then
        total_ports=$(python3 -c "import json; print(json.load(open('$SWITCH_CONFIG')).get('total_ports', 8))")
        switch_ip=$(python3 -c "import json; print(json.load(open('$SWITCH_CONFIG')).get('ip', '10.90.90.90'))")
    fi

    echo ""
    echo -e "${CYAN}                    MC96 SWITCH TOPOLOGY${NC}"
    echo -e "${CYAN}                    ════════════════════${NC}"
    echo ""
    echo "                     ╔═══════════════╗"
    echo "                     ║   INTERNET    ║"
    echo "                     ╚═══════╤═══════╝"
    echo "                             │"
    echo "                     ╔═══════╧═══════╗"
    echo "                     ║    ROUTER     ║"
    echo "                     ╚═══════╤═══════╝"
    echo "                             │"
    echo "     ╔═══════════════════════╧═══════════════════════╗"
    echo "     ║              MC96 SWITCH ($switch_ip)              ║"
    echo "     ╠═══╦═══╦═══╦═══╦═══╦═══╦═══╦═══╣"
    printf "     ║"

    for i in $(seq 1 $total_ports); do
        printf " %d ║" "$i"
    done
    echo ""
    echo "     ╚═╦═╩═╦═╩═╦═╩═╦═╩═╦═╩═╦═╩═╦═╩═╦═╝"

    # Show connected devices
    for i in $(seq 1 $total_ports); do
        local device
        device=$(python3 << EOF
import json
try:
    with open("$PORT_CONFIG", "r") as f:
        data = json.load(f)
    if "ports" in data and "$i" in data["ports"]:
        print(data["ports"]["$i"].get("device", ""))
except:
    pass
EOF
)
        if [[ -n "$device" ]]; then
            echo "       │   │   │   │   │   │   │   │"
            printf "       "
            for j in $(seq 1 $total_ports); do
                if [[ "$j" == "$i" ]]; then
                    printf "└──"
                else
                    printf "    "
                fi
            done
            echo -e " ${CYAN}$device${NC}"
        fi
    done

    echo ""
}

push_to_cloud() {
    echo -e "${CYAN}Pushing port config to cloud...${NC}"

    if [[ ! -f "$PORT_CONFIG" ]]; then
        echo -e "${RED}No port config to push${NC}"
        return 1
    fi

    local response
    response=$(curl -s -w "\n%{http_code}" -X POST \
        -H "Content-Type: application/json" \
        -d @"$PORT_CONFIG" \
        "$CLOUD_URL/api/ports/bulk")

    local http_code=$(echo "$response" | tail -1)
    local body=$(echo "$response" | sed '$d')

    if [[ "$http_code" == "200" || "$http_code" == "201" ]]; then
        echo -e "${GREEN}Port config pushed to cloud${NC}"
    else
        echo -e "${RED}Failed to push (HTTP $http_code)${NC}"
        echo "$body"
    fi
}

show_usage() {
    echo "MC96 Port Mapper"
    echo ""
    echo "Usage: ./mc96_ports.sh <command> [args]"
    echo ""
    echo "Commands:"
    echo "  switch <ip> [name] [model] [ports]"
    echo "                    Configure switch (e.g., switch 10.90.90.90)"
    echo ""
    echo "  set <port> <device> [description]"
    echo "                    Map a port to a device"
    echo "                    e.g., set 1 GOD \"Mac Studio M2 Ultra\""
    echo ""
    echo "  rm <port>         Remove port mapping"
    echo ""
    echo "  list              Show all port mappings"
    echo ""
    echo "  diagram           Show ASCII diagram"
    echo ""
    echo "  push              Push config to cloud"
    echo ""
    echo "  help              Show this help"
    echo ""
    echo "Examples:"
    echo "  ./mc96_ports.sh switch 10.90.90.90"
    echo "  ./mc96_ports.sh set 1 GOD \"Mac Studio\""
    echo "  ./mc96_ports.sh set 2 GABRIEL \"HP Omen\""
    echo "  ./mc96_ports.sh set 8 UPLINK \"Router\""
    echo "  ./mc96_ports.sh list"
    echo "  ./mc96_ports.sh diagram"
    echo ""
}

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

case "${1:-}" in
    "switch")
        set_switch "${2:-}" "${3:-}" "${4:-}" "${5:-8}"
        ;;
    "set")
        set_port "$2" "$3" "$4"
        ;;
    "rm"|"remove"|"delete")
        remove_port "$2"
        ;;
    "list"|"ls")
        list_ports
        ;;
    "diagram"|"draw"|"ascii")
        show_diagram
        ;;
    "push"|"sync")
        push_to_cloud
        ;;
    "help"|"-h"|"--help")
        show_usage
        ;;
    "")
        list_ports
        ;;
    *)
        echo -e "${RED}Unknown command: $1${NC}"
        echo ""
        show_usage
        exit 1
        ;;
esac
