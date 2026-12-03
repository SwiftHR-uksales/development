# SwiftHR domain and repository connection

Checked 3 December 2026 (Europe/London).

## Requested destinations

- Website: https://swifthr.uk
- Optional www alias: https://www.swifthr.uk → https://swifthr.uk (308)
- Portal: https://app.swifthr.uk
- Private source repository: https://github.com/SwiftHR-uksales/platform

The local Git `origin` remote is set to this exact repository. The current GitHub connector is authenticated as `bioaiintelligence`; the private repository returns 404. Git also has no usable HTTPS credential for it. No source has been uploaded, no remote history has been overwritten, and Vercel Git integration is not yet connected. Reconnect GitHub as an account with access to the private repository, authorising the platform repository specifically. Do not share passwords or personal access tokens in chat.

## Vercel preparation completed

Existing project: `retailflow` / `prj_9jf70NA2mhuZcSKAwk2neTLRruWv`, team `team_ksWqkB7ZhdY3hPmTY7Q9TM38`.

All three requested domains have been added. Vercel reports ownership verified; external DNS is still misconfigured. Ownership verification does not mean DNS or HTTPS is live. No nameservers, DNS records, email records, production environment variables or production deployment were changed.

The project's backend variables currently target Preview only. Production needs its own configured Supabase project and authentication URLs before the portal launch. Existing Preview data remains separate. Do not point the domain at the old/unconfigured production deployment.

## DNS records prepared for launch

Authoritative DNS remains at IONOS, using its ui-dns nameservers. Keep those nameservers and manage the records there. Vercel returned the following top-ranked project-specific recommendations:

| Type | IONOS hostname | Value |
| --- | --- | --- |
| A | @ | 216.198.79.1 |
| A | @ | 64.29.17.1 |
| CNAME | www | 336584e14023d74d.vercel-dns-017.com |
| CNAME | app | 336584e14023d74d.vercel-dns-017.com |

Recheck Vercel's current domain configuration immediately before applying these records; provider recommendations can change. These are the records returned for this project, not universal Vercel constants.

Current website records observed: apex A `217.160.0.127` and apex AAAA `2001:8d8:100f:f000::200`. At the approved launch cutover, replace the old website A with the recommended A records, and remove the old IONOS website AAAA route so IPv6 visitors do not continue reaching the previous host. Resolve any conflicting web A/AAAA records before creating a CNAME for www/app.

Preserve all email records, including current MX `mx00.ionos.co.uk` and `mx01.ionos.co.uk`, and SPF `v=spf1 include:_spf-eu.ionos.com ~all`. No email DNS change is required to connect the website. Preserve any DKIM, DMARC or other provider verification records. Do not change the nameservers just to connect Vercel.

## Host routing prepared in code

The 0.2.1 patch sends website login, portal, activation and recovery requests to the fixed app.swifthr.uk origin and preserves the path/query. The app hostname root opens `/portal/overview`, which retains the existing authentication and role checks. www canonicalises to the apex. Unknown, localhost and Vercel Preview hosts keep their existing routes. Only exact approved hostnames trigger redirects.

## Finish in this order

1. Fix GitHub connection access, inspect remote branches and existing files, then upload the verified source/history without force-overwriting remote work. Connect Vercel Git integration to the intended project.
2. Prepare the separate production backend and server environment. Set production `RETAILFLOW_APP_URL` to `https://app.swifthr.uk`. Configure Supabase Site URL and exact confirmation/reset redirect URLs for that portal hostname; keep staging settings on the existing Preview origin. Configure verified email delivery through the secure provider setup.
3. Build and test a staged production deployment using production variables. Review the exact commit and configuration, then assign the production domains.
4. Apply the prepared web DNS records at IONOS. Keep email and nameservers intact.
5. Verify apex/www/app DNS, Vercel domain configuration, certificate issuance and HTTPS. Test branded-domain login, role routing, password activation/recovery and private files. Report pending DNS/certificate states accurately.

The marketing site and current portal Preview remain available while these setup steps are pending. Adding domains has not launched the production portal.
