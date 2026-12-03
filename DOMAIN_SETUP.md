# SwiftHR domain and repository connection

Checked 3 December 2026 (Europe/London).

## Requested destinations

- Website: https://swifthr.uk
- Optional www alias: https://www.swifthr.uk → https://swifthr.uk (308)
- Portal: https://app.swifthr.uk
- Current private source repository: https://github.com/SwiftHR-uksales/development
- Earlier private import / draft PR: https://github.com/SwiftHR-uksales/platform/pull/1

The user explicitly authorised uploading source to the now-private `SwiftHR-uksales/development` repository. GitHub confirms private visibility and SwiftHR-UK admin/push access. The verified source is on `development/main` at `14ccbd81e8bbd5e13da41b20d5b0c3f524532771`; its Git tree `52c3fea228373e718ebaf6ab2036ff67ad20d7b9` matches the previously verified source. Five saved revisions and the verification documentation were imported. The local origin now targets development; the earlier platform remote and original local history are retained. See GITHUB_IMPORT.md for provenance. Command-line Git still has no HTTPS credential; the authenticated connector performed the upload. Credentials, environment files, user documents, fictional login credentials and browser state are excluded.

## Vercel preparation completed

Existing project: `retailflow` / `prj_9jf70NA2mhuZcSKAwk2neTLRruWv`, team `team_ksWqkB7ZhdY3hPmTY7Q9TM38`.

All three requested domains have been added. Vercel reports ownership verified. Following the user's IONOS changes, fresh Vercel checks report valid A-record configuration for swifthr.uk and www.swifthr.uk. app.swifthr.uk still has no configured A/CNAME and reports misconfigured. Ownership verification and valid DNS do not establish that the production backend or HTTPS application flow is ready. The agent has not changed external nameservers, DNS records, email records, production environment variables or the production deployment.

Vercel's existing retailflow project is connected to SwiftHR-uksales/development. Its GitHub deployment status failed with `github-private-org-to-hobby`: private organisation repositories remain blocked on the current Hobby plan. The user declined Pro; no upgrade or visibility change was performed by the agent. GitHub source upload and GitHub Actions are separate from this hosting restriction.

The project's backend variables currently target Preview only. Production needs its own configured Supabase project and authentication URLs before the portal launch. Existing Preview data remains separate. Do not point the domain at the old/unconfigured production deployment.

## DNS records prepared for launch

Authoritative DNS remains at IONOS, using its ui-dns nameservers. Keep those nameservers and manage the records there. Vercel returned the following top-ranked project-specific recommendations:

| Type | IONOS hostname | Value |
| --- | --- | --- |
| A | @ | 216.198.79.1 |
| A | @ | 64.29.17.1 |
| A | www | 216.198.79.1 |
| A | www | 64.29.17.1 |
| CNAME | app | 336584e14023d74d.vercel-dns-017.com |

Recheck Vercel's current domain configuration immediately before applying these records; provider recommendations can change. These are the records returned for this project, not universal Vercel constants.

Current website records observed: apex and www both use A `216.198.79.1` and `64.29.17.1`; Vercel accepts both configurations. The old apex AAAA was absent in the preceding DNS check. Keep the valid www A records: no www CNAME replacement is needed. app still needs its listed CNAME at launch. Resolve any conflicting app A/AAAA records before creating its CNAME.

Preserve all email records, including current MX `mx00.ionos.co.uk` and `mx01.ionos.co.uk`, and SPF `v=spf1 include:_spf-eu.ionos.com ~all`. No email DNS change is required to connect the website. Preserve any DKIM, DMARC or other provider verification records. Do not change the nameservers just to connect Vercel.

## Host routing prepared in code

The 0.2.1 patch sends website login, portal, activation and recovery requests to the fixed app.swifthr.uk origin and preserves the path/query. The app hostname root opens `/portal/overview`, which retains the existing authentication and role checks. www canonicalises to the apex. Unknown, localhost and Vercel Preview hosts keep their existing routes. Only exact approved hostnames trigger redirects.

## Finish in this order

1. Complete repository CI verification and resolve the hosting choice. Vercel Git is connected but currently blocks the private organisation repository on Hobby. Preserve source history; do not change repository visibility, purchase a plan or force-overwrite remote work without the user’s instruction.
2. Prepare the separate production backend and server environment. Set production `RETAILFLOW_APP_URL` to `https://app.swifthr.uk`. Configure Supabase Site URL and exact confirmation/reset redirect URLs for that portal hostname; keep staging settings on the existing Preview origin. Configure verified email delivery through the secure provider setup.
3. Build and test a staged production deployment using production variables. Review the exact commit and configuration, then assign the production domains.
4. Complete the remaining app DNS record at IONOS when the production portal is ready. The apex/www A records are already valid; keep email and nameservers intact.
5. Verify apex/www/app DNS, Vercel domain configuration, certificate issuance and HTTPS. Test branded-domain login, role routing, password activation/recovery and private files. Report pending DNS/certificate states accurately.

The marketing site and current portal Preview remain available while these setup steps are pending. Adding domains has not launched the production portal.
