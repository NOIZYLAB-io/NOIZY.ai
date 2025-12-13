#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#
#   ███╗   ███╗ ██████╗ █████╗  ██████╗     ██████╗ ██╗███████╗ ██████╗
#   ████╗ ████║██╔════╝██╔══██╗██╔════╝     ██╔══██╗██║██╔════╝██╔════╝
#   ██╔████╔██║██║     ╚██████║███████╗     ██║  ██║██║███████╗██║
#   ██║╚██╔╝██║██║      ╚═══██║██╔═══██╗    ██║  ██║██║╚════██║██║
#   ██║ ╚═╝ ██║╚██████╗ █████╔╝╚██████╔╝    ██████╔╝██║███████║╚██████╗
#   ╚═╝     ╚═╝ ╚═════╝ ╚════╝  ╚═════╝     ╚═════╝ ╚═╝╚══════╝ ╚═════╝
#
#   MC96 NETWORK DISCOVERY — Find REAL devices on your network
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
NC='\033[0m' # No Color
BOLD='\033[1m'

# Config
DATA_DIR="$HOME/.mc96"
DISCOVERY_FILE="$DATA_DIR/discovery.json"
HOSTS_FILE="$DATA_DIR/hosts.txt"

# Ensure data directory exists
mkdir -p "$DATA_DIR"

# ═══════════════════════════════════════════════════════════════════════════════
# FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

print_banner() {
    echo -e "${PURPLE}"
    echo "╔═══════════════════════════════════════════════════════════════════╗"
    echo "║                                                                   ║"
    echo "║   MC96 NETWORK DISCOVERY                                          ║"
    echo "║   Finding REAL devices on your network                            ║"
    echo "║                                                                   ║"
    echo "╚═══════════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

get_local_ip() {
    # Try multiple methods to get local IP
    local ip=""

    # Method 1: ip route (Linux)
    if command -v ip &> /dev/null; then
        ip=$(ip route get 1 2>/dev/null | awk '{print $7; exit}')
    fi

    # Method 2: ifconfig (macOS/BSD)
    if [[ -z "$ip" ]] && command -v ifconfig &> /dev/null; then
        ip=$(ifconfig | grep -Eo 'inet (addr:)?([0-9]*\.){3}[0-9]*' | grep -Eo '([0-9]*\.){3}[0-9]*' | grep -v '127.0.0.1' | head -1)
    fi

    # Method 3: hostname (fallback)
    if [[ -z "$ip" ]]; then
        ip=$(hostname -I 2>/dev/null | awk '{print $1}')
    fi

    echo "$ip"
}

get_subnet() {
    local ip="$1"
    echo "${ip%.*}.0/24"
}

get_hostname_for_ip() {
    local ip="$1"
    local hostname=""

    # Try DNS lookup
    hostname=$(host "$ip" 2>/dev/null | grep "domain name pointer" | awk '{print $NF}' | sed 's/\.$//')

    # Try avahi/mDNS (for .local names)
    if [[ -z "$hostname" ]] && command -v avahi-resolve &> /dev/null; then
        hostname=$(avahi-resolve -a "$ip" 2>/dev/null | awk '{print $2}')
    fi

    # Try getent
    if [[ -z "$hostname" ]]; then
        hostname=$(getent hosts "$ip" 2>/dev/null | awk '{print $2}')
    fi

    echo "${hostname:-unknown}"
}

get_mac_vendor() {
    local mac="$1"
    local prefix="${mac:0:8}"
    prefix=$(echo "$prefix" | tr '[:lower:]' '[:upper:]' | tr ':' '-')

    # Common MAC prefixes
    case "$prefix" in
        "00-50-56"|"00-0C-29"|"00-15-5D") echo "VMware" ;;
        "08-00-27"|"0A-00-27") echo "VirtualBox" ;;
        "52-54-00") echo "QEMU/KVM" ;;
        "00-1A-11"|"F4-39-09"|"00-25-00") echo "Google" ;;
        "A4-83-E7"|"00-CD-FE"|"64-52-99") echo "Apple" ;;
        "3C-22-FB"|"AC-DE-48"|"BC-D0-74") echo "Apple" ;;
        "00-17-88"|"00-1E-06") echo "Philips" ;;
        "B8-27-EB"|"DC-A6-32"|"E4-5F-01") echo "Raspberry Pi" ;;
        "00-1A-2B"|"00-21-5C") echo "HP" ;;
        "00-50-B6"|"EC-B1-D7") echo "Linksys" ;;
        "00-1E-58"|"00-22-6B") echo "D-Link" ;;
        "00-14-BF"|"00-18-E7") echo "ASUS" ;;
        "00-1F-C6"|"00-26-5A") echo "ASRock" ;;
        "00-23-24"|"30-B5-C2") echo "Synology" ;;
        "58-11-22"|"E0-D5-5E") echo "Intel" ;;
        "FC-34-97"|"38-F9-D3") echo "ASUS" ;;
        *) echo "Unknown" ;;
    esac
}

discover_with_arp() {
    echo -e "${CYAN}Scanning ARP table...${NC}"

    if command -v arp &> /dev/null; then
        # macOS arp
        if [[ "$(uname)" == "Darwin" ]]; then
            arp -a 2>/dev/null | grep -v "incomplete" | while read line; do
                ip=$(echo "$line" | grep -oE '([0-9]{1,3}\.){3}[0-9]{1,3}')
                mac=$(echo "$line" | grep -oE '([0-9a-fA-F]{1,2}:){5}[0-9a-fA-F]{1,2}')
                if [[ -n "$ip" && -n "$mac" ]]; then
                    echo "$ip|$mac"
                fi
            done
        else
            # Linux arp
            arp -n 2>/dev/null | tail -n +2 | while read line; do
                ip=$(echo "$line" | awk '{print $1}')
                mac=$(echo "$line" | awk '{print $3}')
                if [[ -n "$ip" && "$mac" != "(incomplete)" ]]; then
                    echo "$ip|$mac"
                fi
            done
        fi
    fi
}

discover_with_ping_sweep() {
    local subnet="$1"
    local base="${subnet%/*}"
    base="${base%.0}"

    echo -e "${CYAN}Ping sweep on $subnet...${NC}"

    for i in {1..254}; do
        ping -c 1 -W 1 "${base}.$i" &>/dev/null &
    done
    wait

    # Now check ARP table again
    discover_with_arp
}

discover_with_nmap() {
    local subnet="$1"

    if command -v nmap &> /dev/null; then
        echo -e "${CYAN}Running nmap discovery on $subnet...${NC}"
        nmap -sn "$subnet" 2>/dev/null | grep -E "Nmap scan report|MAC Address" | while read line; do
            if [[ "$line" == *"Nmap scan report"* ]]; then
                current_ip=$(echo "$line" | grep -oE '([0-9]{1,3}\.){3}[0-9]{1,3}')
            elif [[ "$line" == *"MAC Address"* ]]; then
                mac=$(echo "$line" | grep -oE '([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}')
                if [[ -n "$current_ip" && -n "$mac" ]]; then
                    echo "$current_ip|$mac"
                fi
            fi
        done
    fi
}

run_discovery() {
    print_banner

    local_ip=$(get_local_ip)
    if [[ -z "$local_ip" ]]; then
        echo -e "${RED}ERROR: Could not determine local IP address${NC}"
        exit 1
    fi

    subnet=$(get_subnet "$local_ip")

    echo -e "${GREEN}Local IP:${NC} $local_ip"
    echo -e "${GREEN}Subnet:${NC} $subnet"
    echo -e "${GREEN}Hostname:${NC} $(hostname)"
    echo ""

    # Collect all discovered devices
    declare -A devices

    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}PHASE 1: ARP Table Scan${NC}"
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"

    while IFS='|' read -r ip mac; do
        if [[ -n "$ip" && -n "$mac" ]]; then
            devices["$ip"]="$mac"
        fi
    done < <(discover_with_arp)

    echo -e "${GREEN}Found ${#devices[@]} devices in ARP table${NC}"
    echo ""

    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}PHASE 2: Ping Sweep${NC}"
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"

    while IFS='|' read -r ip mac; do
        if [[ -n "$ip" && -n "$mac" ]]; then
            devices["$ip"]="$mac"
        fi
    done < <(discover_with_ping_sweep "$subnet")

    echo -e "${GREEN}Found ${#devices[@]} devices after ping sweep${NC}"
    echo ""

    # Check if nmap is available for deeper scan
    if command -v nmap &> /dev/null; then
        echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
        echo -e "${YELLOW}PHASE 3: Nmap Discovery${NC}"
        echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"

        while IFS='|' read -r ip mac; do
            if [[ -n "$ip" && -n "$mac" ]]; then
                devices["$ip"]="$mac"
            fi
        done < <(discover_with_nmap "$subnet")

        echo -e "${GREEN}Found ${#devices[@]} devices after nmap${NC}"
        echo ""
    fi

    # Build JSON output
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}DISCOVERED DEVICES${NC}"
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo ""

    printf "${BOLD}%-16s %-20s %-15s %s${NC}\n" "IP ADDRESS" "MAC ADDRESS" "VENDOR" "HOSTNAME"
    echo "────────────────────────────────────────────────────────────────────────"

    json_devices="["
    first=true

    # Sort IPs and output
    for ip in $(echo "${!devices[@]}" | tr ' ' '\n' | sort -t. -k1,1n -k2,2n -k3,3n -k4,4n); do
        mac="${devices[$ip]}"
        hostname=$(get_hostname_for_ip "$ip")
        vendor=$(get_mac_vendor "$mac")

        # Color code based on vendor
        case "$vendor" in
            "Apple") color="$CYAN" ;;
            "Raspberry Pi") color="$GREEN" ;;
            "HP") color="$BLUE" ;;
            "VMware"|"VirtualBox"|"QEMU/KVM") color="$PURPLE" ;;
            *) color="$NC" ;;
        esac

        printf "${color}%-16s %-20s %-15s %s${NC}\n" "$ip" "$mac" "$vendor" "$hostname"

        # Build JSON
        if [[ "$first" == "true" ]]; then
            first=false
        else
            json_devices+=","
        fi

        json_devices+="{\"ip\":\"$ip\",\"mac\":\"$mac\",\"hostname\":\"$hostname\",\"vendor\":\"$vendor\"}"

        # Also save to hosts file
        echo "$ip $hostname $mac" >> "$HOSTS_FILE.tmp"
    done

    json_devices+="]"

    # Create full JSON output
    timestamp=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

    cat > "$DISCOVERY_FILE" << EOF
{
    "timestamp": "$timestamp",
    "scanner": {
        "ip": "$local_ip",
        "hostname": "$(hostname)",
        "subnet": "$subnet"
    },
    "devices": $json_devices,
    "device_count": ${#devices[@]}
}
EOF

    # Update hosts file
    mv "$HOSTS_FILE.tmp" "$HOSTS_FILE" 2>/dev/null || true

    echo ""
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}DISCOVERY COMPLETE${NC}"
    echo -e "${YELLOW}═══════════════════════════════════════════════════════════════════${NC}"
    echo ""
    echo -e "Total devices found: ${BOLD}${#devices[@]}${NC}"
    echo -e "Results saved to: ${CYAN}$DISCOVERY_FILE${NC}"
    echo -e "Hosts file: ${CYAN}$HOSTS_FILE${NC}"
    echo ""
    echo -e "Next step: ${YELLOW}./mc96_sync.sh${NC} to push data to cloud"
}

show_last() {
    if [[ -f "$DISCOVERY_FILE" ]]; then
        echo -e "${CYAN}Last discovery results:${NC}"
        cat "$DISCOVERY_FILE" | python3 -m json.tool 2>/dev/null || cat "$DISCOVERY_FILE"
    else
        echo -e "${RED}No discovery data found. Run ./mc96_discover.sh first${NC}"
    fi
}

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

case "${1:-}" in
    "last"|"show")
        show_last
        ;;
    "help"|"-h"|"--help")
        echo "MC96 Network Discovery"
        echo ""
        echo "Usage: ./mc96_discover.sh [command]"
        echo ""
        echo "Commands:"
        echo "  (none)    Run full network discovery"
        echo "  last      Show last discovery results"
        echo "  help      Show this help"
        echo ""
        ;;
    *)
        run_discovery
        ;;
esac
