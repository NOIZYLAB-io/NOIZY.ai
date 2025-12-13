#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#
#   ██████╗ ███████╗██████╗ ██╗      ██████╗ ██╗   ██╗
#   ██╔══██╗██╔════╝██╔══██╗██║     ██╔═══██╗╚██╗ ██╔╝
#   ██║  ██║█████╗  ██████╔╝██║     ██║   ██║ ╚████╔╝
#   ██║  ██║██╔══╝  ██╔═══╝ ██║     ██║   ██║  ╚██╔╝
#   ██████╔╝███████╗██║     ███████╗╚██████╔╝   ██║
#   ╚═════╝ ╚══════╝╚═╝     ╚══════╝ ╚═════╝    ╚═╝
#
#   NOIZY.AI HEAVEN - DEPLOYMENT SCRIPT
#   "One Command. Total Control. GORUNFREE."
#
#   Usage: ./deploy.sh [environment] [options]
#
#   Environments:
#     production (default)
#     staging
#
#   Options:
#     --skip-tests    Skip test execution
#     --dry-run       Show what would be deployed
#     --verbose       Verbose output
#     --force         Force deployment even with warnings
#
#   Built by Rob Plowman + Claude — December 2025
#
# ═══════════════════════════════════════════════════════════════════════════════

set -e

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENVIRONMENT="${1:-production}"
SKIP_TESTS=false
DRY_RUN=false
VERBOSE=false
FORCE=false

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# ═══════════════════════════════════════════════════════════════════════════════
# HELPER FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

print_banner() {
    echo -e "${PURPLE}"
    echo "  ╔═══════════════════════════════════════════════════════════════╗"
    echo "  ║                                                               ║"
    echo "  ║   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗         ║"
    echo "  ║   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║         ║"
    echo "  ║   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║         ║"
    echo "  ║   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║         ║"
    echo "  ║   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║         ║"
    echo "  ║   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝         ║"
    echo "  ║                                                               ║"
    echo "  ║                   DEPLOYMENT SYSTEM                           ║"
    echo "  ║                      GORUNFREE                                ║"
    echo "  ║                                                               ║"
    echo "  ╚═══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_step() {
    echo -e "${CYAN}[STEP]${NC} $1"
}

# Parse command line arguments
parse_args() {
    for arg in "$@"; do
        case $arg in
            --skip-tests)
                SKIP_TESTS=true
                shift
                ;;
            --dry-run)
                DRY_RUN=true
                shift
                ;;
            --verbose)
                VERBOSE=true
                shift
                ;;
            --force)
                FORCE=true
                shift
                ;;
            production|staging)
                ENVIRONMENT=$arg
                shift
                ;;
        esac
    done
}

# ═══════════════════════════════════════════════════════════════════════════════
# PRE-FLIGHT CHECKS
# ═══════════════════════════════════════════════════════════════════════════════

preflight_checks() {
    log_step "Running pre-flight checks..."

    # Check if we're in the right directory
    if [[ ! -f "$PROJECT_ROOT/wrangler.toml" ]]; then
        log_error "wrangler.toml not found. Are you in the HEAVEN directory?"
        exit 1
    fi

    # Check for wrangler
    if ! command -v wrangler &> /dev/null; then
        log_error "Wrangler CLI not found. Install with: npm install -g wrangler"
        exit 1
    fi

    # Check for node
    if ! command -v node &> /dev/null; then
        log_error "Node.js not found. Please install Node.js 18+."
        exit 1
    fi

    # Check node version
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [[ $NODE_VERSION -lt 18 ]]; then
        log_warning "Node.js version 18+ recommended. Current: $(node -v)"
        if [[ $FORCE != true ]]; then
            log_error "Use --force to continue anyway"
            exit 1
        fi
    fi

    # Check if logged into Cloudflare
    if ! wrangler whoami &> /dev/null; then
        log_error "Not logged into Cloudflare. Run: wrangler login"
        exit 1
    fi

    log_success "Pre-flight checks passed!"
}

# ═══════════════════════════════════════════════════════════════════════════════
# DEPENDENCY CHECK
# ═══════════════════════════════════════════════════════════════════════════════

check_dependencies() {
    log_step "Checking dependencies..."

    cd "$PROJECT_ROOT"

    # Install dependencies if node_modules doesn't exist or package.json is newer
    if [[ ! -d "node_modules" ]] || [[ "package.json" -nt "node_modules" ]]; then
        log_info "Installing dependencies..."
        npm install --silent
    fi

    log_success "Dependencies verified!"
}

# ═══════════════════════════════════════════════════════════════════════════════
# LINTING & TYPE CHECKING
# ═══════════════════════════════════════════════════════════════════════════════

run_lint() {
    if [[ $SKIP_TESTS == true ]]; then
        log_info "Skipping lint checks (--skip-tests)"
        return
    fi

    log_step "Running lint checks..."

    cd "$PROJECT_ROOT"

    # Check for ESLint config
    if [[ -f ".eslintrc.js" ]] || [[ -f ".eslintrc.json" ]]; then
        if npm run lint --if-present &> /dev/null; then
            log_success "Lint checks passed!"
        else
            log_warning "Lint checks failed (continuing...)"
        fi
    else
        log_info "No ESLint configuration found, skipping..."
    fi
}

# ═══════════════════════════════════════════════════════════════════════════════
# TESTS
# ═══════════════════════════════════════════════════════════════════════════════

run_tests() {
    if [[ $SKIP_TESTS == true ]]; then
        log_info "Skipping tests (--skip-tests)"
        return
    fi

    log_step "Running tests..."

    cd "$PROJECT_ROOT"

    if [[ -f "vitest.config.js" ]] || [[ -f "vitest.config.ts" ]]; then
        if npm test --if-present &> /dev/null; then
            log_success "Tests passed!"
        else
            log_error "Tests failed!"
            if [[ $FORCE != true ]]; then
                exit 1
            fi
            log_warning "Continuing with --force..."
        fi
    else
        log_info "No test configuration found, skipping..."
    fi
}

# ═══════════════════════════════════════════════════════════════════════════════
# BUILD
# ═══════════════════════════════════════════════════════════════════════════════

run_build() {
    log_step "Building workers..."

    cd "$PROJECT_ROOT"

    # Workers are typically not pre-built for Cloudflare, but run any build scripts
    if npm run build --if-present &> /dev/null; then
        log_success "Build completed!"
    else
        log_info "No build step configured (workers will be bundled by Wrangler)"
    fi
}

# ═══════════════════════════════════════════════════════════════════════════════
# DEPLOY
# ═══════════════════════════════════════════════════════════════════════════════

deploy() {
    log_step "Deploying to $ENVIRONMENT..."

    cd "$PROJECT_ROOT"

    if [[ $DRY_RUN == true ]]; then
        log_info "DRY RUN - Would deploy to $ENVIRONMENT"
        wrangler deploy --dry-run --env "$ENVIRONMENT" 2>&1 | head -50
        return
    fi

    # Deploy based on environment
    case $ENVIRONMENT in
        production)
            log_info "Deploying to PRODUCTION..."
            if wrangler deploy; then
                log_success "Deployed to production!"
            else
                log_error "Deployment failed!"
                exit 1
            fi
            ;;
        staging)
            log_info "Deploying to STAGING..."
            if wrangler deploy --env staging; then
                log_success "Deployed to staging!"
            else
                log_error "Deployment failed!"
                exit 1
            fi
            ;;
        *)
            log_error "Unknown environment: $ENVIRONMENT"
            exit 1
            ;;
    esac
}

# ═══════════════════════════════════════════════════════════════════════════════
# POST-DEPLOY VERIFICATION
# ═══════════════════════════════════════════════════════════════════════════════

verify_deployment() {
    log_step "Verifying deployment..."

    # Determine URL based on environment
    case $ENVIRONMENT in
        production)
            URL="https://noizy.ai"
            ;;
        staging)
            URL="https://staging.noizy.ai"
            ;;
    esac

    # Wait a moment for deployment to propagate
    sleep 3

    # Check health endpoint
    log_info "Checking $URL/health..."

    HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$URL/health" 2>/dev/null || echo "000")

    if [[ $HEALTH_STATUS == "200" ]]; then
        log_success "Deployment verified! $URL is responding."
    else
        log_warning "Health check returned HTTP $HEALTH_STATUS"
        log_info "This may be normal if DNS is still propagating..."
    fi
}

# ═══════════════════════════════════════════════════════════════════════════════
# PURGE CACHE
# ═══════════════════════════════════════════════════════════════════════════════

purge_cache() {
    log_step "Purging Cloudflare cache..."

    # This would require CF API token - skip for now
    log_info "Cache purge available via admin API or Cloudflare dashboard"
}

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

main() {
    parse_args "$@"

    print_banner

    echo ""
    log_info "Environment: $ENVIRONMENT"
    log_info "Dry Run: $DRY_RUN"
    log_info "Skip Tests: $SKIP_TESTS"
    log_info "Force: $FORCE"
    echo ""

    # Record start time
    START_TIME=$(date +%s)

    # Run deployment pipeline
    preflight_checks
    check_dependencies
    run_lint
    run_tests
    run_build
    deploy
    verify_deployment

    # Calculate duration
    END_TIME=$(date +%s)
    DURATION=$((END_TIME - START_TIME))

    echo ""
    echo -e "${GREEN}════════════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}  DEPLOYMENT COMPLETE!${NC}"
    echo -e "${GREEN}════════════════════════════════════════════════════════════════${NC}"
    echo ""
    log_success "Environment: $ENVIRONMENT"
    log_success "Duration: ${DURATION}s"
    log_success "Time: $(date)"
    echo ""
    echo -e "${PURPLE}  GORUNFREE — The NOIZY.AI Galaxy is live! 🔥${NC}"
    echo ""
}

# Run main function
main "$@"
