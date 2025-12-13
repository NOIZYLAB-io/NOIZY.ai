# NOIZY.AI Galaxy - Cloudflare Configuration Guide

## DNS Records Required

For Cloudflare Workers with custom routes, you need DNS records that proxy through Cloudflare.
Go to **Cloudflare Dashboard > DNS > Records** and add these records:

### Required DNS Records

| Type | Name | Content | Proxy | TTL |
|------|------|---------|-------|-----|
| A | `@` | `192.0.2.1` | Proxied (orange cloud) | Auto |
| A | `www` | `192.0.2.1` | Proxied (orange cloud) | Auto |
| A | `vox` | `192.0.2.1` | Proxied (orange cloud) | Auto |
| A | `lab` | `192.0.2.1` | Proxied (orange cloud) | Auto |
| A | `books` | `192.0.2.1` | Proxied (orange cloud) | Auto |
| A | `codemaster` | `192.0.2.1` | Proxied (orange cloud) | Auto |
| A | `admin` | `192.0.2.1` | Proxied (orange cloud) | Auto |
| A | `staging` | `192.0.2.1` | Proxied (orange cloud) | Auto |

> **Note:** The IP `192.0.2.1` is a placeholder (TEST-NET-1). Cloudflare Workers intercept
> the traffic before it reaches this IP, so the actual IP doesn't matter. The proxy
> (orange cloud) MUST be enabled for Workers routing to function.

### Alternative: AAAA Records (IPv6)

You can also use IPv6 placeholder if preferred:

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| AAAA | `@` | `100::` | Proxied |
| AAAA | `www` | `100::` | Proxied |
| (repeat for all subdomains...) | | | |

---

## Security Configuration

### Recommended Settings (Enable These)

From your Cloudflare Dashboard, enable these security features:

#### 1. Bot Fight Mode (ENABLE)
**Location:** Security > Bots > Bot Fight Mode
- Challenges known malicious bots
- Protects against scrapers, credential stuffing
- **Recommended: ON**

#### 2. Page Shield (ENABLE)
**Location:** Security > Page Shield
- Monitors third-party scripts
- Detects malicious JavaScript injections
- **Recommended: ON**

#### 3. Leaked Credentials Mitigation (ENABLE)
**Location:** Security > WAF > Leaked Credentials
- Rate limits login attempts with known compromised passwords
- 10-second cooldown for suspicious IPs
- **Recommended: ON**

#### 4. Block AI Training Bots (ENABLE)
**Location:** Quick Actions > Block AI Training Bots
- Prevents AI crawlers from scraping your content
- Protects your intellectual property
- **Recommended: ON**

#### 5. SSL/TLS Mode
**Location:** SSL/TLS > Overview
- Set to **Full (Strict)** if you have origin certificates
- Minimum: **Full** mode
- **Current: Should be Full or Full (Strict)**

---

## WAF Rules (Security > WAF)

### Recommended Managed Rules

Enable these under **Security > WAF > Managed Rules**:

1. **Cloudflare Managed Ruleset** - Core protection
2. **OWASP Core Ruleset** - Industry-standard protections
3. **Cloudflare Specials** - Emerging threat protection

### Custom WAF Rules to Consider

Add these custom rules under **Security > WAF > Custom Rules**:

```
Rule 1: Block Non-Standard HTTP Methods
Expression: (http.request.method ne "GET" and http.request.method ne "POST" and http.request.method ne "HEAD" and http.request.method ne "OPTIONS")
Action: Block

Rule 2: Block Suspicious User Agents
Expression: (http.user_agent contains "sqlmap" or http.user_agent contains "nikto" or http.user_agent contains "masscan")
Action: Block

Rule 3: Protect Admin Area
Expression: (http.host eq "admin.noizy.ai" and not ip.src in {YOUR_ALLOWED_IPS})
Action: Block
```

---

## Rate Limiting

**Location:** Security > WAF > Rate Limiting Rules

Recommended rules:

| Rule Name | Path | Requests | Period | Action |
|-----------|------|----------|--------|--------|
| API Rate Limit | `/api/*` | 100 | 1 minute | Block for 10 min |
| Login Protection | `/login` | 5 | 1 minute | Challenge |
| Global Limit | `/*` | 1000 | 1 minute | Challenge |

---

## Caching Configuration

**Location:** Caching > Configuration

### Recommended Settings:

- **Caching Level:** Standard
- **Browser Cache TTL:** 4 hours (for static assets)
- **Always Online:** ON (serves cached pages if origin is down)

### Cache Rules for Workers:

Add Page Rules or Cache Rules:

```
URL Pattern: *noizy.ai/assets/*
Cache Level: Cache Everything
Edge TTL: 1 month

URL Pattern: *noizy.ai/api/*
Cache Level: Bypass
```

---

## Email Security (Optional)

If you use email with noizy.ai, add these DNS records:

### SPF Record
```
Type: TXT
Name: @
Content: v=spf1 include:_spf.google.com ~all
```
*(Adjust based on your email provider)*

### DMARC Record
```
Type: TXT
Name: _dmarc
Content: v=DMARC1; p=quarantine; rua=mailto:dmarc@noizy.ai
```

---

## Quick Checklist

### DNS Setup
- [ ] A record for `@` (root domain) - Proxied
- [ ] A record for `www` - Proxied
- [ ] A record for `vox` - Proxied
- [ ] A record for `lab` - Proxied
- [ ] A record for `books` - Proxied
- [ ] A record for `codemaster` - Proxied
- [ ] A record for `admin` - Proxied
- [ ] A record for `staging` - Proxied

### Security Features
- [ ] Bot Fight Mode - Enabled
- [ ] Page Shield - Enabled
- [ ] Leaked Credentials Mitigation - Enabled
- [ ] Block AI Training Bots - Enabled
- [ ] SSL/TLS set to Full or Full (Strict)
- [ ] WAF Managed Rules - Enabled

### After DNS Setup
- [ ] Deploy Worker: `npm run deploy`
- [ ] Verify all subdomains resolve
- [ ] Test each app endpoint

---

## Deployment Commands

```bash
# Deploy to Cloudflare Workers
cd heaven
npm run deploy

# View live logs
npm run tail

# Local development
npm run dev
```

---

## Troubleshooting

### "DNS not complete" error
1. Ensure all subdomains have A/AAAA records
2. Ensure proxy (orange cloud) is enabled
3. Wait 5-10 minutes for DNS propagation

### Worker not responding
1. Check `wrangler tail` for errors
2. Verify routes match DNS records exactly
3. Ensure Worker is deployed: `wrangler deploy`

### SSL errors
1. Set SSL/TLS to "Full" mode minimum
2. Wait for Cloudflare to issue edge certificate (up to 24h for new domains)

---

## Support

- Cloudflare Docs: https://developers.cloudflare.com/workers/
- Wrangler CLI: https://developers.cloudflare.com/workers/wrangler/
