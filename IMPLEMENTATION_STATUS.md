# SwiftHR implementation status

Updated: 3 December 2026 (Europe/London). Custom-domain/repository connection is prepared; verified hosted application remains v0.2.0 until the new connection is completed.

## Domain and repository setup — v0.2.1 preparation

Current source repository: https://github.com/SwiftHR-uksales/development. The user explicitly authorised source upload after making it private. SwiftHR-UK has admin/push access. Verified source and five saved revisions are on main at 14ccbd81e8bbd5e13da41b20d5b0c3f524532771, with exact source tree hash 52c3fea228373e718ebaf6ab2036ff67ad20d7b9. Original local branches/tags remain intact; see GITHUB_IMPORT.md. The local origin targets development and the earlier platform remote is retained. Authenticated connector writes were used because command-line Git has no HTTPS credential.

Vercel retailflow is connected to development, but its Git status rejects the private organisation repo on Hobby (`github-private-org-to-hobby`). The user declined Pro. No paid upgrade, source visibility change, environment copy or production release was performed. GitHub Actions verification is running separately; earlier identical source passed 40 units, the production build and three smoke tests in platform run 47122695507.

The three requested domains are associated with the existing Vercel project. Fresh Vercel checks accept the apex and www A records applied by the user at IONOS. app.swifthr.uk has no A/CNAME yet and remains misconfigured. The agent did not edit external DNS, nameservers, MX/SPF or production variables. Production backend and HTTPS/application validation remain outstanding; see DOMAIN_SETUP.md.

Prepared an exact-host routing patch: website authentication/portal paths go to app.swifthr.uk, portal root opens the authenticated portal, and www canonicalises. Unrecognised and Preview origins retain the existing route behavior. Package version 0.2.1 is a prepared patch on codex/domain-repository-setup; v0.2.0 tag is unchanged. No new database migration, role change or production release.

Verification: 40 unit tests, TypeScript/source checks (118 TS/TSX files), production Webpack build and four focused browser checks pass locally. Checks cover real HTTP host routing, recovery-query preservation, login/mobile, anonymous protection and marketing behavior. All 29 monitored table counts preserved. The current hosted v0.2.0 remains available; the prepared routing patch has not been deployed.

Outstanding: new-repository CI verification and the hosting restriction, a production Supabase environment (current Vercel backend variables target Preview only), secure production auth/email configuration, reviewed DNS cutover at IONOS, and public-domain/HTTPS validation. These are genuine external access/configuration dependencies; see DOMAIN_SETUP.md and RELEASE_PLAN.md.

## Previously verified hosted application — v0.2.0

Updated: 3 December 2026 (Europe/London). Release 0.2.0 is verified on the protected Preview; earlier releases remain documented below.

## Release 0.2.0 — verified

- Attendance comparison now uses approved published rota hours plus approved time away. Historical actual attendance records remain stored.
- All chart families now expose hover/touch/keyboard point selection and readouts; multi-point plots offer previous/next controls. Composition legends and holiday balances expose details.
- OCR worker, supported browser cores and a pinned, checksum-verified English model are served from SwiftHR's origin. Asset generation is repeatable via postinstall; generated binaries are excluded from Git and source archives. Invoice files are processed on-device, with only the normal authenticated source upload/extracted text sent to SwiftHR.
- More common invoice layouts, adjacent label/value rows, written dates and net/VAT/total labels are recognised. Suggestions remain draft until source review. Failed reading gives retry/retake guidance rather than silently offering an empty manual form.
- The supplied mobile screenshot is addressed with compact custom Browse/Scan controls, a single-row mobile brand/menu, tighter topbar, 16px mobile form controls, bounded chart scrolling and responsive page actions.
- Marketing homepage includes an interactive fictional product tour, guide employee-band prices and approved public contact swifthr.uksales@gmail.com. Enquiry buttons open the visitor's email composer; no messages are sent automatically.
- Local Git baseline e09b78e / v0.1.0 preserves the prior working platform. Release branch codex/interactive-scanning-release is separate. No remote repository has been configured or pushed.
- Package version is 0.2.0. Dependency resolutions are unchanged. CI actions are pinned to official v4 commit hashes; workflows use npm ci. The release plan covers separate production data, staged production deployment, version tags, migrations and rollback.

37 unit tests, TypeScript/source checks (117 TS/TSX files) and production Webpack build pass. All 10 affected browser workflow stories passed across local runs: the first run passed nine and exposed an incomplete disposable employee fixture; the corrected OCR/chart and marketing tests both passed on rerun. Image and image-only PDF OCR filled all six invoice fields with third-party OCR hosts blocked. Mobile widths 320/375/393/430 passed; screenshots visually checked. All 29 monitored table counts were preserved. All 10 affected hosted workflow stories are verified on the final artifact. The full hosted run passed nine; the marketing test tried clicking a heading covered by its open menu, so its outside-click target was corrected and the focused marketing check passed (3.1 seconds). No application change was needed for that test correction. This is scoped verification, not a new full-platform suite claim. The final runtime scan found no error/fatal logs. All 29 monitored table counts remained unchanged (2 organisations, 14 profiles, 11 employees). Local servers stopped and temporary browser access state removed.

Verified Preview: `dpl_JComiZEshSUTGk8pX4wgiVHJeH5o`, https://retailflow-59xx1z9qp-mitul428-5381.vercel.app. Stable marketing URL: https://retailflow-mitul428-5381.vercel.app/ ; portal: /login. Source SHA-256 `54cf48b52a38291da530bc6c6117b47346af25f5b2842e92da1812fb67bbe49e` (134 deployment files, 664475 bytes). Runtime sources were committed as `7c0def6`; the final local `v0.2.0` tag also includes verification documentation and test/helper updates, with the same runtime-source hash. Preview protection remains enabled; no public production promotion. The source-only archive is regenerated with credentials and generated OCR assets excluded. This release requires no new database migration or role/access change. Existing SMTP, legal-page, production-domain, production-database, physical-device and commercial billing setup remain launch work; see RELEASE_PLAN.md.

## Previous verified release — absence hours

Updated: 3 December 2026 (Europe/London). Current state supersedes the historical release notes below.

## Current state

The absence-hours migration `20261203090000_absence_request_hours.sql` is applied to project `gffjhjaomxtujpgxyvrd`. Thirteen migrations are applied; all **31 public application tables retain RLS**. Existing organisations, accounts, requests and historical charges are preserved.

Absences now has a compact Leave year control. Holiday and Other absence requests require positive Total hours with at most two decimals in the form, server action and database. Sickness keeps its existing review workflow. For multiple dates, the database allocates entered hours proportionally across configured working dates; Other absence without a pattern spreads across selected dates. Request history shows the exact total and daily breakdown. Hours exceeding the configured date capacity are rejected. Cancel and resubmit to change entered hours. Existing requests with no entered hours retain their original calculations.

Entered hours determine holiday charges (hours, or fractional working days under a days policy), payroll Time away and Total hours, and attendance comparison totals. New approved request hours are read-only in the pay-review form and enforced by the database. Org Admin still approves paid/unpaid decisions and explicit sick/other pay. Partial paid holidays use entered hours × the wage captured at pay review; unpaid leave earns no pay. Aggregate absence reports use partial hours. The shared rota uses “Approved” rather than claiming all date-only requests last all day.

Verification: production Webpack build and TypeScript/source checks (**114 TS/TSX files**) pass; **35 unit tests** pass. **102 rollback-only SQL assertions** pass against the applied schema. Four existing browser regressions pass: reviewed leave/overnight rota/mobile modules, manager self-review, and two rota/payroll/paid-leave workflows. The new complete request-to-payroll workflow passes locally, covering required fields, partial-day and multi-day deductions, exact payroll totals, manager requests without a policy, sickness compatibility, fixed payroll hours and mobile fit. Its initial test-only premature read was fixed to wait for persistence; no application workaround was needed. All 29 monitored table counts were preserved after each test run.

Hosted verification: **13/13 affected browser workflows passed in 2.4 minutes**, with no skipped or failed tests. This includes the new absence-hours journey, all eight organisation/document isolation and admin workflows, manager self-review, premium responsive modules and both paid-leave/rota regressions. All 29 monitored table counts remained unchanged. No error/fatal runtime logs were found in the final 15-minute scan.

Preview: https://retailflow-mitul428-5381.vercel.app/login. Verified artifact: `dpl_EfnMd3sj4FYw4TQbQAt6qdU4qvdW`, https://retailflow-lz6qhawz2-mitul428-5381.vercel.app/login. Source SHA-256 `6337d558a6cd08aa6ffb4ffa9bc10c6892666f2aa486ab5e9d332a38adbe7716` (**130 files, 629085 bytes**). Node 24, London. Preview protection remains enabled, feedback toolbar disabled, and the stable alias resolves to this artifact. Temporary test access state was removed and local servers stopped. The source archive was regenerated with credentials excluded. No production promotion.

**Operational follow-ups:** invitation/recovery email remains disabled pending verified application/Supabase SMTP (SMTP_SETUP.md). No automatic sick-pay entitlement, statutory payroll, HMRC filing or bank payments are calculated/performed. OCR/source values require checking. Calendar integration is an ICS snapshot. Physical-device/camera testing, CI execution and public production release remain outstanding. Git has no commits or remote; no history was reset.

Original **2 organisations, 14 profiles and 11 employees** include the owner-requested persistent fictional testing data. No demonstration organisation is created automatically. Credentials, environments and browser state are excluded from deployment/source packages.

## Previous verified release — 2 December 2026

Both approved 2 December migrations are applied to project `gffjhjaomxtujpgxyvrd`, including `20261202190000_rota_defaults_leave_pay.sql`. Existing data and requested fictional accounts are preserved. Twelve migrations are applied and **31 public application tables have RLS**.

Latest revision implements compact week-start controls and organisation defaults; no-op publication when unchanged, including unchanged edit saves; changed/deleted shift detection; seven-column payroll with labelled time away and Total hours; Org Admin-only paid holiday, explicit sick/other pay and unpaid decisions; attendance comparison totals without record/approve toolbar buttons; one single/combined payslip upload; automatic complete payslip finance import with source-level correction and duplicate checks; From/To-only monthly employer costs. Managers and employees have no access to Timesheets, Finance, VAT or private payroll/attendance rows.

Production Webpack build, TypeScript/source checks (**113 TS/TSX files**), **33 unit tests** and **91 rollback-only SQL assertions against the committed schema** pass. Six relevant browser workflows passed across local focused runs; both paid-leave tests passed again on the final local source, including unchanged saves, desktop fit and mobile overflow. The complete hosted candidate run completed **33/34** workflows; the remaining selector accessibility issue was corrected. On the final artifact, **all 10 affected workflows passed across focused runs**: six invoice/VAT/rota/payslip/paid-leave checks and four team/import checks. Retry details and test-only corrections are recorded below. This is not a claim of a clean single full-34 run on the final artifact.

Preview: https://retailflow-mitul428-5381.vercel.app/login. Final verified Preview: `dpl_FijMQX1s6y1aQvPf77CZ9frn7qD8`, https://retailflow-f5m59bctk-mitul428-5381.vercel.app/login. Build source SHA-256 `576046369ec20cdf92387be07a0a0108cf52aff4ce4ed9c4e5c29391e9e62962` (**129 files, 626173 bytes**). Node 24, London. Preview protection remains enabled; Vercel workspace sign-in may be needed. Feedback toolbar stays disabled. No public production promotion.

Use Week starts → Set organisation default in Weekly Rota or Timesheets. To approve paid holiday/sick pay, use Weekly timesheets → the employee’s Review time away pay. Enter the reviewed hours and paid/unpaid choice; sickness uses an explicit Org Admin-entered GBP amount. Total hours includes unpaid time away; Total pay excludes it. Source absence changes/cancellation invalidate its financial approval. Rota rates are captured at publication; paid-holiday rates at pay review. Existing historic weeks without a fingerprint may require one publication to establish the baseline; subsequent unchanged publications are no-ops.

**Operational follow-ups:** invitation/recovery email remains disabled pending verified application/Supabase SMTP (SMTP_SETUP.md). No automatic sick-pay entitlement, statutory payroll, HMRC filing or bank payments are calculated/performed. OCR/source values require checking; incomplete/conflicting payslip fields are excluded until corrected in Documents, never guessed as zero. Existing payslip sources import in bounded automatic batches; totals are provisional and finance export is blocked while unread batches remain. Review real staff leave policies and historic charges. OCR worker/language assets need network access. Calendar integration remains an ICS snapshot, not live sync. Physical-device/camera testing, CI execution and public production release remain outstanding. Git has no commits or remote; no history was reset.

Original **2 organisations, 14 profiles and 11 employees** include the owner-requested persistent fictional testing data. No demonstration organisation is created automatically. Private credentials, manifests, environment and browser state stay excluded from deployment/source packages. Historical notes describe earlier states/counts and superseded URLs.

## Source implemented before this continuation

- Shared email/password login and authenticated role-aware workspace shell.
- Super Admin organisation creation and activation/deactivation.
- Organisation administrator and employee account provisioning, access toggling and password resets.
- Employee directory and personal/employment record editing.
- Private employee/company documents and payslip uploads and signed downloads.
- Holiday requests, annual calendar-day balances and admin decisions.
- Editable weekly rota and shift conflict validation.
- Right-to-work and training records with expiry statuses.
- Employee self-service views for employment, files, leave and rota.
- Password changes and database-generated audit records.
- Initial Supabase tables, RLS policies, composite tenant foreign keys and storage policies.
- Initial Playwright login and isolation test sources.

These were source implementations, not previously passing runtime results.

## Completed in this continuation

- Inspected Git status, package.json, missing package-lock.json and missing node_modules.
- Checked npm registry configuration, connectivity and targeted cache contents. Performed one offline installation check; stopped installation attempts after its exact blocker was confirmed.
- Preserved existing dependency requirements and did not fabricate a lockfile or substitute a different framework.
- Added protected browser-only `/setup` with generated Super Admin credentials, constant-time setup token comparison, duplicate-owner guard and best-effort failure cleanup. Credentials are not generated until connected setup succeeds.
- Fixed company document uploads so selecting an employee is optional; individual files still require an employee on the server.
- Added file signature validation, a 4 MiB upload cap and byte-based uploads.
- Added a database document-path/organisation constraint and tightened storage read policies to prevent cross-tenant blob references.
- Preserved password characters rather than trimming submitted passwords.
- Corrected portal layout/child route cache invalidation after mutations.
- Added pending submit states to reusable forms.
- Added organisation renaming and account name search.
- Added employee addresses and emergency contact fields.
- Added database-generated employment snapshots and profile display-name synchronisation.
- Prevented changes to an employee's account/organisation ownership and allowance reductions below approved holiday usage.
- Added employee cancellation of pending holiday requests, protected by RLS and a trigger that rejects changes to other fields.
- Added compliance record editing/renewal.
- Replaced separate profile/employee writes with a service-only transactional provisioning RPC that rechecks the initiating actor and active organisation. Auth-user creation remains an external operation with compensating cleanup.
- Added initiating-actor audit records for provisioning and explicit account management events. Tightened Super Admin profile visibility to organisation admins rather than employee profiles.
- Moved the initial migration's COMMIT to cover the entire migration.
- Added dependency-free unit tests and an explicit source syntax/client-server-boundary check.
- Extended Playwright coverage to private storage, forged tenant references and core admin workflows, plus optional Super Admin organisation/admin creation through the interface.
- Added GitHub Actions workflows for cloud checks and explicitly enabled isolated staging tests.
- Added README.md and DEPLOYMENT.md with browser-only cloud deployment and initial account setup steps.

## Connected setup completed

- Verified the healthy Supabase project created by the user in London.
- Applied `001_retailflow.sql`, `002_workflow_hardening.sql`, `20261128171129_explicit_api_grants.sql` and `20261128185749_private_authorisation_helpers.sql` via the dashboard SQL Editor.
- Added explicit API grants required by the new project's default settings, while preserving tenant/role RLS. Anonymous clients have no table access. Profiles, employment history and audit logs are read-only to application users; account creation is through the service-only provisioning path.
- Moved internal authorisation lookup helpers to the unexposed `retailflow_private` schema. They remain callable by RLS under authenticated/service roles but are no longer public REST RPC endpoints.
- Disabled public signup; anonymous sign-ins remain disabled. Accounts are created by the platform/admin interface.
- With explicit user approval, copied the existing server key directly into a one-use loopback configuration form, saving `.env.local` with mode 0600. The key was not printed in chat/logs or added to source control. The transfer endpoint was closed and the clipboard cleared.
- Generated the single Super Admin password securely. `.super-admin-credentials` is mode 0600, ignored by Git and excluded from packaged source. Its password was not printed. The Super Admin login was exercised successfully by the browser suite.
- Removed the unused setup token so the browser bootstrap endpoint is disabled in the local configuration.
- Pinned Supabase package versions to the versions recorded in the real lockfile.
- Added a source packaging script that excludes private credentials and rejects accidental server keys.

These SQL changes were applied manually through the SQL Editor; they are **not registered entries in Supabase's migration-history table**. The files are the reproducible source of the applied schema. Do not rerun them against this already-configured project. A new project should apply all four in order; reconcile migration history before later CLI-managed schema pushes.

## Initial backend verification results (historical)

| Check | Result |
| --- | --- |
| Dependency installation | PASS outside sandbox; real package-lock.json generated; npm reported 0 known vulnerabilities during installation |
| Full TypeScript check | PASS: `npm run typecheck` |
| Source checks | PASS: `npm run lint` (syntax/client-server-boundary checks, not ESLint) |
| Node unit tests | PASS: 3/3 |
| Production build | PASS: `npm run build -- --webpack`, including TypeScript and route generation |
| Connected Playwright suite (local production build) | **PASS: 11/11, no skips, 39.6 seconds** |
| Hosted Preview Playwright suite | **PASS: 11/11, no skips, 43.2 seconds** |
| Transactional PostgreSQL assertions | **PASS: 18/18**, all fixtures rolled back |
| Post-test persistent data | PASS: only the Super Admin remains; no organisations/employees/documents/files |
| Secret file permissions and Git exclusion | PASS: both private files mode 0600 and ignored |
| Supabase Security Advisor | 0 errors; 1 remaining plan-dependent warning, detailed below |
| Hosted frontend deployment | **PASS: READY**, protected Vercel Preview, Next.js / Node 24 / London |
| Hosted runtime error scan | PASS: no error/fatal records returned for the verified deployment |

The connected browser suite tested the real database and authentication using the production app on a temporary loopback server. Existing Google Chrome was used; no browser download was necessary. Tests include:

- Shared login, invalid credentials, mobile login layout and protected-route redirects.
- Super Admin creation of an organisation and its administrator through the interface, administrator login and denied access to Super Admin pages.
- Employee creation and profile editing, with employment-history verification.
- Employee document and payslip uploads.
- Holiday request creation and admin approval.
- Weekly shift creation and compliance record creation.
- Organisation-level read/write isolation, employee role-escalation prevention, private storage access and forged cross-tenant file references.
- Server-generated holiday day counts, blocked employee self-approval, overlapping leave and immediate loss of access when an organisation is disabled.

The separate database suite tested RLS on all nine tables, private-bucket configuration, privileged table/RPC restrictions, admin and employee scopes, composite tenant foreign keys, cross-tenant file paths, day counts, allowance limits, overlapping holidays/shifts, employee cancellation and organisation deactivation.

### Issues resolved during live verification

- Explicit table/API grants were missing under the new project's defaults; added a dedicated migration and verified real API access with RLS.
- Four public SECURITY DEFINER lookup helpers triggered Security Advisor warnings; moved them into an unexposed schema and verified zero remaining errors and removal of those warnings.
- Dropdowns needed explicit accessible names for consistent Employee/Organisation selection; added them.
- The holiday test expected only a silent no-op; the actual database correctly raises an error for self-approval. The test now checks that access is denied and the stored request remains pending.
- Invalid-login assertions now distinguish the error message from Next.js's route-announcement alert.
- The long HR test interacted with the still-visible creation form during SPA navigation. It now waits for the exact profile URL and heading before editing. Speculative form rewrites were removed; the existing form behaviour is preserved.
- Employee updates now require a returned row so zero-row updates cannot be reported as successful.
- Standalone typechecking is run after, rather than concurrently with, build-generated route-type changes.

### Environment history

Registry DNS and offline-cache incompleteness initially blocked installation (`ENOTFOUND` and `ENOTCACHED`). Approved outside-sandbox installation succeeded; this blocker is resolved. Default Turbopack still encounters an environment port restriction, so the verified build uses Webpack. Server and headless Chrome startup required approved outside-sandbox execution. No persistent local servers are left running.

## Remaining steps

1. Open the hosted preview and use the private Super Admin credentials to begin testing through the actual interface. Save those credentials in a password manager; never upload the private file or .env.local.
2. Complete manual checks beyond the automated suite: company document upload with no employee selected, password reset/change, account deactivation, rota edits/deletes, compliance renewals, holiday cancellation UX, authenticated mobile layouts and audit-screen presentation.
3. Establish a source-control workflow for future updates. The first preview was deployed directly from the reviewed workspace; there is no Git commit or connected repository yet. Source snapshots and deployment metadata are in artifacts/vercel-deployment.json and the packaged source.
4. Treat this as a protected testing deployment. Before a public production release, configure the intended production host/environment, confirm production secrets, complete operations/security review and rerun hosted checks. Preview secrets are not automatically configured in production.
5. Complete backup/restore, monitoring, account-security and retention decisions before introducing real HR information.

## Last dashboard Security Advisor scan (before team release)

That scan returned zero errors and one warning for leaked-password protection, which is available only on Supabase Pro or above according to the [official password security documentation](https://supabase.com/docs/guides/auth/password-security). The project remains on the Free plan; no upgrade or spending commitment was made. This does not make the platform security-certified or a substitute for a production review.

## Known functional/operational limits

- Leave is inclusive calendar days. No working-pattern calendars, bank holidays, accrual, carry-over, pro-rating or year-specific allowance records. Cross-year requests must be split. The balance display currently shows the current year only.
- No rota publication/push-notification workflow or drag-and-drop scheduling. Personal ICS exports are snapshots, not live calendar subscriptions.
- Employee profiles cover core personal, emergency and employment details with snapshots; no payroll calculation, bank details, benefits or pension management.
- Password recovery and invitation activation flows are implemented, but real email delivery requires verified SMTP configuration. New accounts remain inactive until their invitation password setup completes. Existing users are not forced through onboarding.
- Compliance records have manually entered expiry dates and notes; no automated government right-to-work verification or reminder delivery.
- Tables load the current visible dataset without server pagination. Audit UI shows only the latest 100 events.
- Files are limited to PDF/PNG/JPEG up to 4 MiB; no antivirus scanner or resumable uploads. Signature checks are format screening, not malware detection.
- Existing signed download URLs remain usable for up to 60 seconds after access changes. Storage and PostgreSQL changes are not a single transaction; failed operations can need orphan cleanup.
- Supabase Auth and PostgreSQL provisioning are not a single transaction; compensating auth cleanup can fail, in which case the interface reports that intervention is needed.
- Account changes use privileged server operations with prechecks and explicit audit events; password resets and audit insertion are separate operations. Database/auth failures can require reconciliation.
- The single Super Admin has been created. Credentials are in the private, ignored `.super-admin-credentials` file and are excluded from source archives. The one-time setup token has been removed from the local environment.
- Login, rota, quick-access dashboard, combined documents and combined absence screens have phone-width browser checks. Physical iOS/Android device testing and a mobile pass across every management/reporting screen remain outstanding.
- No rate-limit middleware, MFA UI, automated backup/restore exercise or production operations review has been completed. Supabase authentication controls should be configured appropriately before live use.

## Phase assessment

Core source, persistent backend, role/tenant controls, single-owner bootstrap, production Webpack build, local connected tests, hosted Preview deployment and hosted connected regression checks are complete. Manual checks beyond the automated suite and a separate public production/operations release remain outstanding.

## Vercel deployment

- Workspace: mitul428-5381 / team_ksWqkB7ZhdY3hPmTY7Q9TM38; access approved on the existing connection.
- Project: retailflow / prj_9jf70NA2mhuZcSKAwk2neTLRruWv.
- Verified deployment: dpl_7KxevWSEeDchKao6cMt9UARxBvA8.
- URL: https://retailflow-9st081ag2-mitul428-5381.vercel.app/login.
- State: READY. Target: staging (Vercel's API name for this Preview deployment).
- Stack: Next.js, Node 24.x, npm ci, Webpack build, London functions (lhr1).
- Source: direct API upload of build files, excluding secrets, credentials and generated output; no Git commit. Exact SHA-256 fingerprint and file summary are recorded in artifacts/vercel-deployment.json.
- Backend environment: Supabase URL and publishable key are config values; the service key is a sensitive server-only variable scoped to Preview. Neither owner credentials nor a bootstrap token were uploaded.
- Hosting protection: retained. Automated tests used an expiring native Vercel access link to create a host-scoped cookie. Browser state was private under ignored .vercel/, excluded from archives, and removed after testing. Traces were disabled for that credential-bearing test session.
- Supabase Site URL remains the previous protected preview origin; password login has no callback dependency. Set it to the final stable host before email recovery/OAuth. No wildcard redirect URLs were added.
- Latest cloud regression: all 16 tests passed, no skips, 1.7 minutes. Existing organisation, profile, employee, document, shift, holiday, compliance, absence, announcement and payroll import counts match the pre-test baseline after fixture cleanup.
- Runtime scan: no error/fatal records returned for the verified deployment after testing.

### Deployment history caveat

The first native request omitted target as documented for previews, but Vercel labelled that first deployment production. It completed before cancellation was possible. That protected initial artifact (dpl_FPZZa52svymgEnodbCYaQVvTKZLa) did not have production Supabase variables and is **not** the tested portal. An explicit preview value was rejected by the API, which required staging; the subsequent explicit staging deployment is the fully configured and tested URL above. Do not use the initial artifact or its production aliases for testing. No deployment protection was disabled.


## Classic modern interface refresh — 28 November 2026

Completed:
- Consistent navy, ivory and muted teal interface with refined type, borders, spacing, forms, menus, buttons and tables.
- Active navigation indicators, navigation icons, workspace identity, responsive header and account controls.
- Deterministic initials avatars in the account header, sidebar, employee profiles, directories, holiday/compliance lists and shift calendar. Photo upload is not included.
- Weekly rota replaced with seven daily calendar columns showing employee avatars/names, shift start/end times and locations. Mobile uses an agenda layout; week navigation, current week, add/edit/delete remain functional.
- Secure document viewer for employee documents, company files and payslips. Access is checked using the signed-in user's RLS client before issuing a five-minute private preview link. Download remains a separate short-lived signed action; no public storage or service-key bypass.
- Browser coverage added for employee previews/downloads across all three document categories, admin PDF previews/downloads, cross-organisation viewer denial, active navigation and mobile calendar layout.
- Fixed the owner browser test to wait for its own newly created organisation rather than assuming no existing organisations. Existing user organisations are preserved.

Validation: TypeScript, source checks, all three unit tests and production Webpack build pass. All 12 hosted browser/integration tests passed in 52.0 seconds, no skips. Final desktop and mobile calendar screenshots were visually reviewed. Runtime error/fatal scan returned no records. Existing database counts match the pre-test baseline after cleanup. Temporary Vercel browser authentication state was removed after testing. The local test server was stopped.

Deploy: READY Preview at https://retailflow-mmpwitbf8-mitul428-5381.vercel.app/login, deployment dpl_BgmnfyuhupgheqVNFs9uB2HP4vLP. Next.js / Node 24, build 38 seconds, total deployment approximately 52.6 seconds. Source SHA-256 9a584704deacb5d20c97f5bf272aeba05980a178117eee4850392e0eb7639c6b (32 build files, 129393 bytes; no Git commit). Native API upload excluded environment files, credentials and browser state.

Limits: initials avatars rather than uploaded profile photos; week/agenda views rather than a month grid or drag-and-drop; preview rendering depends on browser PDF/image support, with open-in-new-tab and download alternatives. Preview signed URLs remain usable for up to five minutes after access changes; download URLs for one minute. No database migrations or dependency installation were needed for this refresh.


## Shared team operations and combined payroll release — 28 November 2026

Completed:
- Store Manager accounts can be created in Employees by choosing the account role. Org Admins can create and manage multiple managers. Managers receive an employee profile for their own self-service information.
- Managers can add/edit/delete team shifts, approve other employees' holidays and sickness/absence requests, maintain compliance records, upload/manage non-payslip employee/company documents and publish announcements. They cannot create accounts or change employment records. Their own leave requires Org Admin approval.
- Payslip uploads and combined imports remain Org Admin-only. A manager can view their own assigned payslip but cannot access, change or delete other employees' payslips, including through direct database/storage calls.
- All staff see their organisation's shared weekly rota. Shifts are teal, approved holidays violet, sickness rose and other absences amber, with text labels as well as colour. Calendar projections expose only employee names, dates, shift times/locations and absence category. Private reasons, contact/employment details and payroll files remain restricted.
- Absence requests have pending/approved/rejected/cancelled states and employee cancellation. Sickness and other absence do not deduct holiday allowance.
- Announcements are visible in their own module and as a recent feed on Overview. Org Admins and managers publish/remove them.
- Combined PDF imports extract names per page, suggest only unique full-name matches, and require saved administrator review and confirmation. Duplicate names, multiple matches and scanned/unmatched pages need manual selection or explicit exclusion. Pages assigned to the same employee form one PDF. Employee choices include email to disambiguate names.
- Publishing is blocked while review selections are unsaved. An atomic draft claim prevents duplicate publishes; a transaction creates all document metadata and marks the import published together. Interrupted processing can be recovered after ten minutes; uncertain completion never automatically deletes potentially published files.
- Original combined PDFs and page excerpts are stored in a separate private, Org Admin-only payroll-imports bucket/tables. Employees receive only their own split files in employee-files. Combined sources never appear in employee document listings.
- New role/policies, constrained tenant foreign keys, narrow authenticated calendar/directory RPCs and audit triggers were applied through the approved Supabase migration `20261128231548_team_management_and_payroll.sql`. Existing records were not migrated into demo data. The narrow shared RPCs intentionally use SECURITY DEFINER with empty search paths and explicit active-organisation checks so private employment records need not be exposed through broader table policies.
- Added exact PDF dependencies pdf-lib 1.17.1 and pdfjs-dist 6.5.438. Sandbox registry DNS was blocked (ENOTFOUND); one authorised network installation succeeded, with zero npm audit vulnerabilities. No repeated installation loop or unresolved dependency blocker.

Validation: five unit tests pass, including ambiguous/duplicate/partial name rejection and correct multi-page PDF splitting. TypeScript/source checks and production Webpack build pass. The 18 PostgreSQL assertions were rerun against all 13 RLS-enabled application tables and rolled back successfully. Four new local manager/payroll browser tests passed; the 12 earlier browser workflows also passed locally. All 16 hosted browser/integration tests passed on the final deployment in 1.7 minutes, no skips. This includes manager creation, approvals, announcement visibility, full-team calendar privacy, self-service absence reporting/cancellation, inactive-organisation denial, forbidden manager payroll operations, PDF name extraction, unsaved-review blocking, multi-page employee splitting and employee/source-file privacy. A hosted save/confirmation race was found and corrected: assignment saving disables confirmation until the saved review has returned. Final desktop calendar colours/layout were visually reviewed. Runtime error/fatal scan returned no records. Existing row counts for all 11 tested data tables match the pre-test baseline after fixture cleanup. Temporary browser authentication state was removed and the local server stopped.

Remaining limits: imports accept PDFs up to 4 MiB/200 pages; no OCR or automatic separation of multiple employees on one page. An administrator must check each page against the source and exclude/correct mixed-employee pages. Source PDFs are retained privately; automated retention/purge is not implemented. No store/location entity or per-store access partition is added: managers operate within their assigned organisation. Announcement notifications/delivery receipts, absence notifications and payroll calculations are not included. Existing operational limits and production review requirements still apply.


Final team release deployment: READY Preview, https://retailflow-9st081ag2-mitul428-5381.vercel.app/login; dpl_7KxevWSEeDchKao6cMt9UARxBvA8. Next.js / Node 24 / London, cloud build 34 seconds, total deployment about 44.8 seconds. Source SHA-256 `9bc8c7c098391c05a1eed4745a6a18a080590724ead8ac7b507855c1ae1c63f8` (38 build files, 169250 bytes; no Git commit). Source archive, README, deployment guide and CI Node/build settings updated. CI workflows themselves have not been run on GitHub.

Approved absences are calendar overlays; removing affected shifts or reclassifying overlapping leave remains manual. The latest dashboard Advisor scan predates these changes; a new dashboard advisor review remains an operational follow-up, alongside the existing production/backup/retention work. Current permissions have been validated by live RLS/storage tests and the transactional regression suite.


## Reporting and platform administration release — 29 November 2026

Completed:
- Minimum eight-character passwords with uppercase, lowercase, number and symbol, enforced in application provisioning/reset/change flows and Supabase configuration. Existing passwords are unchanged.
- Per-employee rota colours, colour key, optional own-rota filter and unpaid shift breaks. Holiday/sick/absence overlays retain category colours and text labels.
- Unmatched payslip pages default to exclusion. Matched pages still require administrator review before publication.
- Weekly scheduled and manager-entered actual hours, approval/draft distinction, overlap checks, weekly payroll timesheets and CSV/PDF exports.
- Interactive operations analytics with employee/date/grouping filters, hours and leave metrics, and downloadable reports for Org Admins and Store Managers.
- Org Admin-only reviewed payroll amounts, GBP default, currency segregation, monthly/quarterly/yearly summaries and period comparisons. No pay amounts are inferred from filenames or shift durations.
- Employee ID and email displayed read-only to employees. Training/compliance uploads restricted to Org Admins and Store Managers.
- Super Admin overview uses a narrow aggregate RPC: organisation/admin metadata, employee counts, activation/termination dates, subscription records and visuals. Employee HR, payroll and supplier data remain inaccessible.
- Organisation creation atomically requires an initial Org Admin. Last-active-admin protection applies to active organisations.
- Billing due dates/status and duplicate-protected in-app reminders; targeted platform announcements by organisation and role. No external email reminders or payment processing.
- Private supplier document register with PDF text extraction, suggested supplier/date/cost/renewal fields, mandatory human review and draft/confirmed status. Images/scanned PDFs require manual entry; no OCR or external AI service.
- Distinct organisation gradient banner and consistent navigation/forms/table styling.
- Scanner-safe recovery confirmation, single-use token verification and global sign-out after password reset. Trusted application URL and exact redirects configured; AUTH_EMAIL_READY remains false pending SMTP.
- Approved migration `20261129102754_analytics_timesheets_billing_register.sql` applied successfully, including RLS, storage restrictions, audit triggers and service-only atomic organisation provisioning. Existing five migrations were not rerun.

Validation: all 22 hosted Chromium/integration tests passed in 2.5 minutes, with no skips. Coverage includes account provisioning, role/tenant isolation, private document preview/download, manager operations, combined payslip review/splitting, timesheets, analytics, payroll currency isolation/comparison, supplier extraction/review, Super Admin privacy, billing/targeted notices and one-use recovery tokens. All 22 transactional database assertions passed and rolled back. Eleven unit tests, TypeScript, source lint and production Webpack build passed. Existing row counts were preserved; disposable fixtures removed. No runtime error/fatal logs returned after testing. Temporary protected-preview browser state was removed. No additional dependency installation was needed.

Deployment: READY Preview `dpl_9qDBiJht7Fi2CMqcCyz6PZjdb83R`, Node 24.x, Next.js, London. Source SHA-256 `911e9db27e3986ea56708bb4b7556df5b39a10be486adf6f4037ddedb207d5db` (57 build files, 233817 bytes; no Git commit), total deployment about 53.6 seconds. Documentation/tests are packaged separately from the app build snapshot.

Outstanding: configure SMTP and recovery template, then enable and verify real recovery email delivery using SMTP_SETUP.md. Supplier extraction is heuristic and requires review; renewal reminders are register due dates rather than scheduled external notifications. Timesheets use entered actual hours, not clock-in hardware. Finance uses reviewed amounts, not tax/payroll calculations. Initials avatars remain; photo upload, OCR, drag-and-drop rota, production promotion, Git remote/CI execution, backups/retention and updated database Advisor review remain follow-ups. Historical release notes below/above describe prior verified releases and their former URLs; use the current preview listed at the top.


## SwiftHR rebrand and calendar release - 29 November 2026

Completed:
- Product interface, metadata, setup/recovery screens, platform notices and report footers rebranded to SwiftHR. Existing infrastructure/project identifiers and RETAILFLOW_* environment names are retained to preserve connections.
- Teal sidebar, primary buttons, surfaces and organisation gradients. Organisation name appears prominently in a large bold header, including on mobile.
- Login/landing copy: "Your team. In perfect rhythm." and "Modern workforce & rota management built for retail and hospitality."
- Weekly rota now uses a true 00:00-24:00 Europe/London timeline with a fixed left time scale, sticky day/all-day headings, hourly/half-hour rules, time-positioned employee cards and separate overlap lanes. Overnight shifts continue into the following day, including the previous week's overnight carry-in. The calendar starts near the earliest shift and scrolls vertically/horizontally within its own container.
- Existing employee colours, own-only filter, approved holiday/sickness/absence labels and manager edit actions preserved. Narrow cards wrap full names instead of clipping them.
- Private personal calendar export for the next 90 days. Employees linked to an account can select no reminder or 15/30/60 minutes before. The authenticated endpoint reads only that employee's organisation-scoped shifts through the session/RLS client. No colleague events, public feed, subscription token or OAuth credentials are exposed.
- RFC 5545 calendar export uses stable event IDs, UK daylight-saving rules, overnight end dates, escaped text, UTF-8-safe line folding and optional DISPLAY alarms.

Calendar boundary: .ics is an import snapshot, not automatic synchronisation. Users import it into their calendar application and enable notifications there. Calendar apps can override imported alarms; notification delivery on a user's device has not been verified. Reimport after rota changes, preferably into a separate calendar to avoid duplicates. No employee profile means no personal shift export; Super Admin is forbidden.

Verification: 13 unit tests pass, including calendar alarms, escaping, overnight dates and overlap lane assignment. TypeScript and source checks pass; final cloud Webpack build is READY. All 22 hosted workflows passed on the final exact artifact in 2.3 minutes, with no skips. Final desktop/mobile timetable screenshots were reviewed; employee names wrap correctly. Runtime error/fatal scan returned no records. Existing record counts match the earlier preserved baseline across all 17 checked tables; disposable fixtures were removed. Temporary protected-preview browser state was removed and the local server stopped. The 22 SQL assertions were last run for the earlier schema release; no schema changed in this update. Earlier development checks hit cold-compilation timeouts; a missing reminder-select accessible name was corrected. An intermediate hosted run passed 17 workflows before Vercel protection interrupted the remaining browser contexts while deployments were changing. Final verification uses refreshed private access against a fixed deployment. No database migration or additional dependencies were required.

Final verified release: dpl_3p2bFeXkDDNBK6p4cNSkrFjRvUas, https://retailflow-75ua9d944-mitul428-5381.vercel.app/login. Stable preview alias remains https://retailflow-mitul428-5381.vercel.app/login and was verified to target this deployment. Source SHA-256 af867b8549c149127ad8872d1b6e0534f92128760aa3f1ef3bb819c0754d1d3b (60 build files, 245086 bytes; no Git commit). Cloud deployment took about 55.3 seconds, including queue time.


## Deep Forest and Warm Gold refresh - 29 November 2026

Completed:
- Deep forest #0F3D3E / #11393B navigation and brand surfaces, warm gold #C88A2B primary actions, alabaster #F9F8F6 canvas, white cards and charcoal slate #1E293B text. Semantic leave/status colours and individual employee colours remain distinct.
- Light cream-to-sage organisation header gradient with large bold forest text.
- New original vector SwiftHR S/arrow logo and wordmark, used on login, navigation and setup, with a matching SVG favicon and downloadable SVG asset.
- Login text updated exactly to the requested eyebrow, "HR made simple. Business made better." and connected-platform description.
- Monthly analytics/finance plot labels use Jan26, Feb26 style; monthly comparison selectors and active chart labels use the same format. Weekly, quarterly and annual period keys remain explicit; underlying reporting/export calculations are unchanged.
- Compact seven-column desktop rota without the left time scale or forced horizontal scrolling. Shift labels remain 24-hour, employee names wrap, and approved leave, overnight continuation, own-rota filtering, edit forms and private calendar downloads are retained. Mobile uses a readable single-column agenda.
- Added Print week with compact landscape A4 styling, date range/year, white print background and hidden navigation/edit controls. Sample hosted rota verified as one page. Arbitrarily large teams may paginate; records are not hidden to force a page count.

Validation: 14 unit tests, TypeScript/source checks and local production build passed. Eight local connected browser checks passed, including compact layout width, seven day columns, one-page sample print, calendar privacy, new login text and May27/Jun27 plot labels. Hosted release is READY; all 22 hosted workflows passed in 2.2 minutes, with no skips. Runtime error/fatal scan returned no records. Existing record counts across all 17 checked tables match the preserved baseline after fixture cleanup. Temporary hosting browser state was removed, and the local server stopped. Desktop/mobile/login/header screenshots and the hosted printed PDF were visually reviewed. No new dependencies, database migrations or configuration changes were required.

Final verified release: dpl_FaNN8ot5ZK9AwqszvomxFXSdTq6i, https://retailflow-enhp4asy0-mitul428-5381.vercel.app/login. Stable preview alias verified to point here. Source SHA-256 5ea746a4fc0613ae028827a36e4d1a8dc92d98e6dbd2c2149dc59fc8c93c3fac (63 build files, 250316 bytes; no Git commit). Cloud deployment took approximately 40.7 seconds.


## Midnight Navy and Crisp Teal refresh - 29 November 2026

Completed: midnight ink #0F172A navigation/login/brand surfaces; crisp teal #0D9488 actions, logo, favicon and chart accents; cool off-white #F4F6F9 canvas; #E2E8F0 hairline borders and shadow-free cards. The large organisation title retains a light cool gradient header. Semantic leave colours and employee colours are preserved. Existing copy, compact weekly rota, print layout, Jan26-style monthly chart labels and all workflows are retained. This is a light-mode palette refresh; a dark-mode toggle was not added.

Accessibility: teal primary buttons use navy text (calculated contrast 4.77:1); light wordmarks use a brighter teal against navy. No new dependencies, migrations or environment changes. Source checks, 14 unit tests, TypeScript and local production Webpack build pass. Cloud Preview is READY. All 22 hosted workflows passed in 2.3 minutes, no skips; desktop/login/header/mobile screenshots were reviewed. Runtime error/fatal scan returned no records. The suite completed fixture cleanup, temporary browser state was removed, and no local server was started for this refresh. Previous database assertions remain historical; no schema changed.

Final verified release: dpl_J4DcGkLsZuAeFNczZHjc963kmKRz, https://retailflow-2vb8bw69y-mitul428-5381.vercel.app/login. Source SHA-256 abb62c25f8ac37e1b7df8c1c41d80ee2523d53afd338ee36713788785d082386 (63 files, 251072 bytes). Cloud deployment took approximately 42.4 seconds.


## Screenshot refinements, typography and renewal workflows - 30 November 2026

Completed:
- Self-hosted Plus Jakarta Sans headings/brand and Inter body/UI, with official OFL licences. No browser request to Google Fonts and no new npm dependencies. The initial sandbox DNS restriction was resolved through an authorised asset download.
- Primary actions #10B981, distinct hover/active states, visible secondary/file-picker/menu hover effects and reduced-motion handling. Redesigned lightning/speed icon, SVG logo and favicon.
- Refined light geometric organisation banner; repeated organisation/section kicker labels removed. Welcome appears above Overview; the old welcome panel and team/pending counters are removed.
- Dated/timed announcement cards, multi-card latest feed, optional expiry dates and a management archive. Employee RLS excludes expired notices after the selected London day; managers retain archive access.
- Searchable holiday balance table with allowance, approved usage, remaining days, progress indicators, name sorting and remaining-balance sorting. Existing calendar-day balance rules and privacy scope retained.
- Chart labels angled 45 degrees with wider per-period spacing and internal scrolling. Monthly Jan26-style formatting retained. Weekly rota headings now have a shaded background and a distinct current-day state.
- Drag-and-drop single-file input applied to employee/company documents, payslips, combined PDF imports, compliance evidence and supplier register. File-picker fallback and server signature/type/size validation preserved.
- Supplier extraction broadened from labelled-only fields to prose/numeric/written dates, renewal clauses and notice periods. Title defaults to filename when omitted. Failed extraction no longer abandons an otherwise valid upload; private draft/source review remains available with an explanation. Conflicting dates are cleared for manual review; month-based notice suggestions are flagged.
- Next-renewal dates, automatic in-app due reminders, last-renewed date, dated/time-stamped renewal history and an atomic guarded renewal operation. Duplicate retries do not duplicate history. Employee/foreign-organisation access and anonymous execution remain denied.
- Applied migrations 20261130004500_announcements_and_renewals.sql and 20261130011000_renewal_idempotency.sql. Twenty application tables have RLS. Existing announcement expiry defaults to null; generated reminder dates preserve existing values until reviewed renewal dates are entered.

Validation so far: TypeScript/source checks, production build, 15 unit tests, all 26 rollback-only PostgreSQL assertions and 10 local browser workflows pass. The rollback checks left the existing two organisations/eight accounts intact. Hosted build is READY; all 24 hosted workflows passed in 2.7 minutes with no skips. Runtime error/fatal scan is clear. Counts across all 18 checked tables match the preserved baseline after fixture cleanup, including zero renewal-history fixtures. Temporary preview browser state was removed. Local desktop/overview/balances/chart/login/mobile/rota screenshots were reviewed. The local server was stopped.

Limitations: OCR for scans/photos is not configured; these require manual reviewed dates. PDF suggestions are heuristics, not autonomous legal/contract interpretation. Reminders appear in-app rather than via email/push; SMTP remains unconfigured. Very large datasets may scroll/paginate rather than hiding records.

Final verified release: dpl_CXRGoNvTV54R5s4b71cZD3mF7V96, https://retailflow-gm6qs0z6g-mitul428-5381.vercel.app/login. Source SHA-256 908e89faed4cd3365d508bd895a93016838b2fc131126b68e0cf703a624e9d39 (71 build files, including two binary web fonts; 348049 bytes). Cloud deployment about 48.0 seconds.

## 30 November: combined workspace, mobile dashboard and invitation activation

- Implemented the latest requested combined navigation/panels, visual balances and unified absence requests without replacing the underlying private document, holiday or absence records.
- Added role-filtered quick-access tiles; employee tiles do not expose management tools. Desktop/mobile navigation preserves role checks and legacy links.
- Added inactive onboarding, secure SMTP transport, token hashes, exactly 24-hour expiry, cancellation/resend, one-use claim protection and password-completion activation. Initial organisation administrators follow the same flow. No administrator-entered password is needed for new users.
- Updated browser tests to activate fictional UI-created users, verify replay rejection, cancellation/resend, pending isolation, mobile combined pages and private document/payslip access. Connected test harness now checks 19 table counts before/after fixtures. Fixed and verified the onboarding fixture cleanup order.
- Applied migration 9; 34 SQL checks pass. Production build, source/type checks, 16 units and 25 hosted workflows pass, plus a successful focused hosted cleanup regression. Runtime error scan clear; original row counts restored and preserved.
- Outstanding: configure and verify a real SMTP sender for application invitations and Supabase recovery, then enable their separate flags and resend pending invitations. No actual email delivery or public production rollout is claimed.

## Latest screenshot refinements (30 November 2026)

Implemented in place: account search follows Create employee/administrator; Documents uses two accessible tabs (Company documents and Employee documents, with private payslips retained inside Employee documents); Absences no longer has section-jump buttons or balance search/sort controls; rota's old date-range/navigation bar is removed. Calendar supports mouse drag, touch swipe and keyboard week changes, with compact accessible arrow controls beside the calendar. Normal vertical touch scrolling and pinch zoom remain enabled. No database or permission changes were needed.

Production build, type/source checks and 16 unit tests pass. Focused browser checks confirm the tabs, control removal, account-search placement, desktop dragging, mobile touch swiping and keyboard navigation. Final verification complete: 9 local regression workflows pass, followed by all 25 hosted workflows on the corrected final artifact. All 19 checked table counts are preserved. Runtime error/fatal scan is clear; the stable alias points to the verified deployment. A document-tab return-navigation bug caught during testing was fixed and regression-tested, including refresh persistence and keyboard tab switching.

## Email-delivery diagnosis — 30 November 2026

Following the report of missing account-verification mail, inspected the deployed project's environment-variable metadata without decrypting or displaying credentials. Preview has RETAILFLOW_APP_URL and AUTH_EMAIL_READY, but **no SMTP_HOST / SMTP_USER / SMTP_PASSWORD / SMTP_FROM settings and no INVITATION_EMAIL_READY flag**. The invitation transport therefore returns unsent and leaves delivery pending. The reported recovery notice confirms recovery delivery is disabled. This is an outstanding sender-configuration dependency, not a successful email-delivery test or a reason to bypass account activation.

Required next step: obtain the user's sending domain/address and provider choice, configure verified SMTP securely for application invitations and Supabase recovery, verify an inbox the user controls, enable the separate delivery flags, redeploy, and resend pending invitations. No flags were enabled, no accounts were manually activated, and no external emails were sent during diagnosis. Setup details remain in SMTP_SETUP.md.

## Gmail sender preparation — 1 December 2026

Owner selected primenest.uksales@gmail.com and confirmed control of its Google account. Prepared Preview SMTP host/port/user/from settings for Gmail (smtp.gmail.com, 465 TLS) and explicitly kept invitation sending disabled. The Google App Password must be generated and entered by the owner directly into Vercel's SMTP_PASSWORD secret and Supabase custom SMTP settings; it is not requested in chat. No credential was generated/read/saved by the agent, no external email was sent, and no new deployment or delivery-success claim was made. SMTP_SETUP.md contains the selected settings. Recovery SMTP/template, password entry, delivery testing, flags and redeployment remain outstanding.

## Premium redesign in progress — 1 December 2026

The supplied premium redesign brief supersedes the former navigation-card overview and simplified absence controls. Preserving the existing backend and all records. Saved the previous source archive as artifacts/pre-redesign-source.zip before source changes. Email setup is paused at the owner's request to proceed with the redesign; Gmail credentials were not supplied.

Implemented source so far: reusable premium page/KPI/chart/table/status/empty/loading/notice primitives, native dialog drawers/confirmations, accessible profile tabs; navy grouped/collapsible responsive shell, account menu, real attention counts and authenticated workspace search; operational overview from RLS-authorised data, workforce donut, scheduled/actual chart, weekly rota, attention and audit activity; employee directory with filters and invitation state, creation drawer, eight profile tabs and account actions moved into Account. Existing authentication, data queries and actions retained. Type checks pass for the first foundation increment. Production build and adapted regression tests are underway; no redesign deployment has been made yet.

Still to implement/verify: filing-cabinet search/categories/upload drawers; redesigned absence/calendar/filter workflows; reviewed work patterns and safe leave charging; day/employee rota, templates, copy previous week, draft/publish, overnight/conflict handling; expanded timesheets/analytics/finance/register views; new database migration and security assertions; all browser regressions, responsive visual review, deployment and source packaging. Do not mark this redesign complete based on the foundation alone.

## Premium redesign — migration and calculation verification (1 December 2026)

Implemented shared premium shell/design system and in-place redesigns for Overview, employee directory/eight-tab profiles, filing cabinet, absence dashboard/calendar, day/employee rota, timesheets, analytics, finance and supplier register. Added authenticated workspace search, collapsible grouped navigation, notification/account menus, reusable drawers/confirmations/KPIs/charts/tables/loading states. Kept existing logo, private file preview/download, combined payslip review/splitting, invitations, compliance, announcements, organisation administration and server/RLS role gates.

User approved and applied migration 20261201120000_premium_workforce.sql. Existing records/files retained; historic shifts remain published. New shifts/edits are drafts until published. Added overnight overlap enforcement, explicit recorded-zero actual entries, rota templates/copy/publication, reviewed annual working-day/hour leave policies and charges, narrow operational directory fields and aggregate absence metrics, document classification metadata and separate reviewed contractual notice/cancellation fields. Renewal clears the previous cancellation deadline for review. No existing leave charges were silently recalculated: configure policy/review historical charges in Employment before new approvals. Managers cannot edit entitlement policies or access others’ payroll; Super Admin remains limited to organisation administration and scalar totals.

Executed: 52 rollback-only PostgreSQL assertions passed; transaction rolled back, retaining two organisations and nine accounts observed at verification. Twenty-five public application tables have RLS. All 20 unit tests passed (including overnight hours, recorded zero/missing distinction, complete-week overtime, annualised reviewed supplier costs and cancellation extraction). Type/source checks passed. Production Webpack build passed before the latest minor UI refinements. Connected browser increment: 11/12 passed; upload workflow assertion needed updating because file cells now include filename metadata. All 23 monitored table counts preserved after cleanup. Final build, full browser regressions, new premium workflow, responsive screenshots and hosted deployment remain underway. Current hosted preview is still the previous release until verification/deployment completes.

Operational limits: no SMTP credential supplied; invitations/recovery email delivery stays disabled. PDF extraction remains a heuristic requiring human review; scanned images need manual entry. Leave allowance/accrual/holiday pay must be reviewed for the contract, including irregular/part-year arrangements; app charges configured working days/hours rather than calculating statutory accrual. Employer-cost reporting uses reviewed payroll amounts, not statutory payroll calculation. Overtime uses approved hours above reviewed weekly contract hours and reports no value where contract/approved records are missing; it does not calculate overtime pay.


## Verified premium release — 1 December 2026

Completed the redesign in the existing application and deployed the final artifact. The former in-progress sections above are historical; this section records the final verification boundary.

- Shared premium navy/emerald design system, Inter typography, grouped collapsible sidebar, compact organisation header, authorised organisation controls, global search, notification/account menus, keyboard-accessible tabs, native drawers/confirmations and loading/error/empty states.
- Operational Overview with real role-scoped KPIs, workforce composition, scheduled/approved hours, absence trends, team rota, attention, supplier deadlines and audit activity. No fabricated metrics; unavailable payroll/actuals remain labelled unavailable.
- Employee directory filters, invitation status, avatars and row actions. Eight profile tabs, edit/create drawers and account controls in Account. Identifiers/email remain read-only to employees.
- Digital filing cabinet: two document tabs, private payslips, categories/filters, upload drawers/drop zones, preview/download, ownership/access metadata and confirmation before removal. Existing payroll PDF splitting preserved.
- Absence dashboard/calendar, approvals, private comments, circular balances, reviewed annual work-pattern policies and explicit historical charge reviews. Non-working dates excluded from new charges; original records preserved.
- Day/employee weekly rota, stable employee colours, templates, copy prior published week, drafts/publication, overnight/break handling, conflict checks/acknowledgement, coverage/hour totals, printing, personal published-shift ICS, mouse/touch/keyboard navigation.
- Payroll-preparation timesheets with actual/draft/approved/zero/missing distinctions, approval workflow, overtime/variance, employee summaries, daily detail and CSV/PDF exports.
- Date/employee/location workforce analytics and Org Admin-only reviewed payroll finance with monthly/quarterly/yearly comparisons, employer-cost breakdown, employee costs and contextual cost/hour ratio. Paginated operational reporting avoids silent API-page truncation and rejects partial failed reads.
- Supplier categories, confirmed annualised recurring costs, reviewed notice/cancellation fields, source preview, renewal timeline/history/reminders and exports. Existing extraction stays subject to human review.
- Retained authentication, account activation/invitations, role restrictions, tenant isolation, private storage, compliance, announcements, organisation administration and audit logging. No additional dependencies installed.

Validation actually executed: local and cloud production Webpack builds pass; full TypeScript and source-boundary checks pass; 22 unit tests pass; 52 rollback-only PostgreSQL assertions pass. On the final hosted artifact, 25/26 workflows passed in the full run; the remaining full onboarding/mobile workflow passed on focused retest after moving the touch point off Vercel's feedback overlay. Thus all 26 hosted workflows are verified, with no remaining failing workflow. An additional finance layout regression passed with sidebar/content geometry checks and a transition-free screenshot. Desktop and mobile screenshots reviewed; mobile route checks wait for streamed page content. Original counts across all 23 monitored tables matched after every final fixture cleanup. Runtime error/fatal scan clear; stable alias resolves to the final deployment. Temporary browser access state removed; local server stopped.

Final deployment: dpl_EAQLVV3fWPsSnTxHzeLFnJX2HrMa (READY), https://retailflow-gfa7o51je-mitul428-5381.vercel.app/login. Stable preview: https://retailflow-mitul428-5381.vercel.app/login. Source SHA-256 d1b716efbab51745466d8acfb70d04264eb11fd6bfb4e0d35fc31bf7f89e4eb2; 103 build files, 504045 bytes. Vercel protection remains enabled; authenticate to the owning Vercel workspace if prompted. No public production promotion is claimed.

Outstanding operational setup / limits: SMTP secret and verified delivery remain outstanding for invitations and password recovery; both email flags stay disabled. Org Admin must review annual leave policies and historic charges before new leave approvals. Statutory accrual/pro-rating, irregular/part-year arrangements, holiday pay and payroll calculations require appropriate review; these are reporting/configuration tools. Scanned documents need manual review (no OCR). Calendar integration is a private ICS snapshot, not live sync. Operational report collection has a 100,000-row safety bound; choose shorter ranges for larger histories. General lists/searches retain API limits; enterprise-scale list pagination is a future improvement. Source archive and deployment instructions supplied; existing records and infrastructure identifiers preserved.


## Screenshot refinements — 1 December 2026 (in progress)

Implementing the requested screenshot direction in place: larger Inter typography, welcome/storefront banner, clickable pastel overview tiles, weekly/monthly scheduled-hours area chart, Org Admin-only monthly stacked employer-cost chart with year/month-range selectors, lower attention/deadline panels, employee profile summary/pill tabs, Swift Emerald #10B981 primary buttons and white login headline. Existing fields, account tab and permissions retained. The chart totals use reviewed payroll data and gross + employer NI + employer pension only, separated by currency. No database migration or access expansion is required. Type check passes; build/browser verification and preview update are underway.


## Screenshot refinements verified and deployed — 1 December 2026

Completed all five requested changes in place. Overview now has a large time-aware greeting, a light storefront banner, clickable pastel role-scoped tiles, department composition, weekly/monthly scheduled-hours area plot, compact team rota, lower attention/supplier deadline panels and pastel quick actions. Org Admins also see a reviewed monthly employer-cost plot; Store Managers and Employees do not receive payroll amounts. Figures are real authorised data; no reference-image counts or percentage changes were fabricated.

Added blue/green/orange stacked employer-cost charts to Finance and Org Admin Overview, with available-year and first/last-month selectors. Totals include gross pay, employer NI and employer pension only, with currencies separated. Existing report filters, comparisons, records and exports remain available. Employee profiles now use a larger avatar/name header, active status, organisation label, pill tabs and a three-part weekly-hours/reviewed-leave/documents summary. All eight tabs, full read-only employee identifiers/email and account controls are retained. Unconfigured leave remains explicitly marked for review.

Applied larger Inter hierarchy across the workspace, Swift Emerald #10B981 primary actions with hover states, and a high-contrast white login headline. Corrected a legacy welcome-label CSS override that initially reduced the greeting size; limited long organisation headings to two lines and disabled sidebar width transitions to prevent transient clipping during captures. Desktop profile/login/finance/overview and mobile screenshots reviewed. No database changes, new permissions or dependencies were needed.

Executed validation: production Webpack build, TypeScript and source checks passed; 22 unit tests passed. Full hosted feature regression: 26/26 passed with no skips in 4.9 minutes on dpl_DMdWCgteRnpvL4orySfmqEkhRmrn. Following the final CSS-only corrections, six focused hosted checks passed on the final deployment in 1.9 minutes, including profile summary, greeting size, weekly/monthly switch, employer-cost year/month controls, login contrast, mobile overflow/navigation and onboarding. All 23 monitored table counts were preserved after cleanup. Runtime error/fatal scan clear; stable alias verified. Temporary preview browser state removed. Existing 52 SQL assertions remain the latest database verification; the schema was unchanged by this refinement.

Final deployment: dpl_EH62o6vb1qaRWhdggrQkuj5x9ukW (READY), https://retailflow-r9gh9e7iz-mitul428-5381.vercel.app/login. Stable preview: https://retailflow-mitul428-5381.vercel.app/login. Source SHA-256 5173ac4fbe1e52b7ee48d91d1d26908bb5513567619453bba69c9168a92196e0; 104 build files, 520741 bytes. Previous verified source preserved at artifacts/pre-reference-source.zip; updated source archive at artifacts/swifthr-source.zip.

Operational limitations are unchanged: SMTP delivery still awaits the owner's secret/verification; leave policies and legacy charges require review; scanned documents need manual extraction; finance is reviewed reporting rather than statutory payroll calculation; personal calendar export is a snapshot. No unresolved issue identified in the requested screenshot refinements.

## PowerPoint refinement verified and deployed — 1 December 2026

Implemented all three slides from Presentation1.pptx in the existing application:

- Compact, aligned, clickable pastel Overview tiles, with count/percentage indicators from authorised records. Account/file additions are labelled as additions this month. Scheduled hours compare complete rota weeks (including manager-visible drafts); On leave compares today with the same day last week. Missing or zero non-comparable baselines are labelled, never estimated. Compliance with no records uses a compact unavailable value.
- Recent requests panel with accessible Absences/Documents tabs, real status/date/name rows, authorised document preview links and manager/admin approval/rejection through existing server actions. Private reasons are not selected or shown on Overview.
- Icon-based, role-filtered Quick actions matching the reference direction. The document tile navigates to the existing secure document workspace. Recent requests, Quick actions and Insights form a responsive row on wide screens and stack on phones.
- Insights selectable for the last 1/3/6 complete calendar months, compared with the preceding equal number of months. Absence rate and sickness/other-absence hours use the existing organisation-scoped work-pattern aggregate RPC, explain configured/unconfigured coverage and exclude holiday. Reviewed GBP gross pay + employer NI + pension is fetched/rendered only for Org Admins. Missing policies/payroll/baselines remain explicit.
- Consistent 24px dashboard section spacing (20px on phones), including the former gap-free employer-cost/rota boundary. Corrected the outer grid's intrinsic-width expansion; charts/calendars retain internal scrolling.
- Standard employee information typography: 24px desktop / 22px mobile name, 13px tabs/labels and 14px information text; 16px mobile form inputs retain phone usability. Smaller avatar and summary figures, all eight tabs, full read-only identifiers/email, fields and permissions retained.

Validation executed on the final source/artifact: production Webpack build, TypeScript and source-boundary checks passed; 24 unit tests passed. A focused local connected workflow passed (42.7s), checking a seeded real +100% hours comparison, database-persisted dashboard rejection, recent-document tabs, Insights periods, profile font sizes and nine mobile routes. Desktop dashboard/profile and mobile profile/overview captures reviewed.

Hosted regression on dpl_BvUfwpzTWWKM71r1MLU4ZZUKfKuv: 25/26 passed in the full 6.1-minute run. The remaining test used the superseded Quick actions region/Open documents label. Updated that test to the new labelled navigation/Upload document tile and added an actual tile-navigation check; the complete onboarding/mobile workflow passed on focused retest (50.4s) against the same deployment. All 26 workflows are therefore verified, with no remaining failing workflow. Runtime error/fatal scan clear. All 23 monitored table counts matched after cleanup of each completed run. Temporary preview browser state removed; local server stopped. Existing 52 rollback-only SQL assertions remain the latest database verification; no schema or permission changes were needed.

Final Preview: dpl_BvUfwpzTWWKM71r1MLU4ZZUKfKuv (READY), https://retailflow-6q6mn5sre-mitul428-5381.vercel.app/login. Stable preview: https://retailflow-mitul428-5381.vercel.app/login. Source SHA-256 91a22a6795a3947946f94b40e7865411f996dde67939db327f95cd31931a15b4; 106 build files, 540220 bytes. Previous source preserved at artifacts/pre-presentation-source.zip; updated source archive at artifacts/swifthr-source.zip. Vercel protection retained; no public production promotion.

No outstanding work identified for these PowerPoint/font changes. Existing operational setup remains separate: SMTP secret/verified delivery is still required for invitation/recovery email; reviewed leave policies and legacy charges remain required; scanned documents need manual review; finance is reviewed reporting and calendar export is a snapshot. No additional dependencies were installed.

## Announcements, employee self-service and requested test data verified — 1 December 2026

Completed in the existing application:

- Removed Recent activity from Overview. Latest announcements now occupies that space beside Upcoming supplier deadlines; employees also see the feed in their Overview. The former footer duplicate is removed. Active dates, expiry, View all and existing organisation policies are retained; an empty state is shown when needed.
- Requests, Quick actions and Insights use equal-width desktop grid tracks with aligned headers/heights. Requests/Quick actions geometry is browser-asserted. Responsive stacking and chart/calendar scrolling remain intact.
- Removed the requested Insights explanatory paragraph; charts, selectors and underlying calculations are retained.
- Added My record to Employee/Store Manager navigation and the account menu. The authenticated route resolves only the signed-in user’s employee ID, then opens the existing eight-tab profile with standard typography, summary, personal information, files/payslips/history and read-only identifiers/email. No employee selection parameter or new employee-data permissions were introduced.
- Disabled Vercel preview/production feedback toolbar settings while retaining deployment protection. Browser checks show zero feedback elements and no feedback assets on the new preview.
- Corrected dashboard decisions for a Store Manager’s own pending time away: those approval/rejection controls are hidden and show Org Admin review. RLS already prevented self-approval; the new browser regression verifies both backend prevention and successful Org Admin approval.

At the user's explicit request, added persistent fictional testing data to the current Talbot Local organisation (no new organisation created): one Store Manager and four employees; 101 published/draft shifts over five weeks; 50 actual-hours entries; 30 illustrative GBP payroll entries across six completed months; 36 PDFs including 30 private payslips, five personal employment records and one company handbook; three holidays, three absences, ten compliance records, configured fictional working-hour policies and two announcements. Names/documents include Test/TEST and addresses use example.invalid. Active test accounts allow immediate manual login; normal onboarding remains unchanged. Use the existing Org Admin account for payroll finance; no new Org Admin or Super Admin was created. Illustrative pay/allowances are testing values, not statutory calculations or real contract reviews.

All records that existed before seeding were checked by content hash across 23 monitored tables and preserved. The ignored manifest records the additions for later targeted retirement. Independently generated passwords and the five account details are mode-0600 files at artifacts/swifthr-test-logins.txt/.json, excluded from deployment/source packages and never printed to logs. No existing passwords changed or actual emails sent. Two preflight checks caught billing/invitation primary-key differences and stopped before creating records; successful creation occurred only after those checks were corrected.

Validation actually executed: production Webpack build, type/source checks, 24 unit tests, one focused local workflow (55.6s), all 13 selected hosted regressions on candidate dpl_GF6tiBKNKoueRvveXiqz75HDUjQ7 (3.3m), and five final hosted checks on dpl_3pwfgqPTXaFvi7NRpzbxLQZUksVo (55.3s). Hosted candidate checks logged in all five persistent test users, confirmed their own records, six private payslips each, documents/mobile access and finance denial; existing Org Admin/manager/Super Admin reporting, reminders, announcements and onboarding passed. Final checks cover the manager self-review correction, real dashboard changes, exact card geometry, nine mobile routes, anonymous protection and toolbar absence. Desktop/mobile screenshots reviewed. All 23 monitored table counts matched after every completed disposable-fixture run, retaining the requested test additions. Final runtime error/fatal scan clear; stable alias verified. Temporary preview cookie removed and local server stopped. Existing 52 SQL security assertions remain the latest database verification; no schema/RLS migration was needed.

Final Preview: dpl_3pwfgqPTXaFvi7NRpzbxLQZUksVo (READY), https://retailflow-ofuljzk64-mitul428-5381.vercel.app/login. Stable preview: https://retailflow-mitul428-5381.vercel.app/login. Source SHA-256 8b7954213e1394f28a3c8b0127542088355bb10a8e306f7fb84499fbf296d200; 107 build files, 541692 bytes. Prior source at artifacts/pre-announcement-profile-source.zip; final source archive at artifacts/swifthr-source.zip (credentials/test records excluded). No public production promotion.

No outstanding work identified for this request. Existing operational setup remains separate: SMTP secret/verified delivery is still needed for normal invitation/recovery emails; actual staff leave policies/historic charges require review; OCR is unconfigured; finance is reviewed reporting and personal calendar export is a snapshot. The requested persistent testing records intentionally remain until the owner deactivates/retires them.

## 2 December: invoices/VAT, published-rota payroll and interface revision (in progress)

New request received for scanned invoices and quarterly VAT estimates/takings, restricted Timesheets/Finance, payroll from published rota hours and payslip extraction, configurable rota weeks/print layout, hourly rates, date formatting, dashboard refinements and outside-click menus. Existing verified source backed up as artifacts/pre-vat-payroll-source.zip. Inspecting current schema and preparing additive migration and security tests before applying changes. Existing data and test accounts remain preserved; no new database changes have been applied yet. VAT estimates will use reviewed source invoices and uploaded rate-split takings, with no HMRC submission claim. Published rota payroll snapshots will be separate from attendance actuals, and republishing will replace only the selected date window.

### 2 December revision: source implementation and migration preflight

Implemented in the existing source (not yet deployed): Invoices navigation, camera/browse/drop uploads with browser-local image/scanned-PDF OCR; reviewed invoice/credit-note fields and VAT eligibility; Org Admin-only invoice-date VAT estimates, rate-split takings, period coverage checks, saved comparisons and downloadable invoice tables. Missing/ambiguous/negative extraction values require manual source review. VAT uses inclusive 20/120 and 5/105 fractions, excludes unreviewed/non-GBP input invoices and deducts eligible credit notes; special schemes and HMRC submission are outside this estimate feature.

Added configurable rota week starts, publication-generated approved payroll snapshots, replacement on republish, hourly-pay/contract details, seven-column payroll summary with individual/all approval and calculated pay, separate attendance comparison, and schedule-only A4 landscape printing. Timesheets, Finance, payroll snapshots and raw attendance are restricted to Org Admins in the proposed database policies and source. Managers retain operational aggregates, invoice handling and rota publishing. Payslip uploads queue extracted amounts for Org Admin confirmation/linking to existing payments; the former manual payroll-entry button is removed. Existing payroll/attendance/supplier records are preserved.

Updated compact dashboard cards with internal scrolling, platform dashboard tiles, employer-cost date/comparison selectors, outside-click dismissal, angled chart labels, UK date controls and standard employee profile details. Added pinned tesseract.js 7.0.0 and a same-origin version-matched PDF worker generated by postinstall. OCR images stay in the browser; its worker/WASM/language assets require network access. Actual browser OCR validation remains pending.

Executed checks so far: production Webpack build passed (including TypeScript); source-boundary checks passed; 31 unit tests passed. The prepared migration plus 73 PostgreSQL security/calculation assertions passed in one rollback-only SQL Editor transaction: invoice eligibility/invalidation, VAT credits/period coverage, approved overnight rota hours, republish replacement, arbitrary week starts, attendance preservation, payslip idempotency, cross-organisation isolation and manager/employee/Super Admin restrictions. The transaction rolled back; original 2 organisations and 14 accounts remained. An initial browser-control failure was resolved using the in-app Supabase SQL Editor. Native Chrome control remains unavailable.

Migration `20261202150000_invoices_vat_payroll.sql` is NOT applied. Awaiting the user's action-time confirmation for the new database permissions. New browser workflows and updated regressions are prepared but cannot exercise these new tables until that migration is applied. The hosted preview remains the last verified deployment dpl_3pwfgqPTXaFvi7NRpzbxLQZUksVo; no new deployment or successful new-feature browser test is claimed. SMTP/email remains separately unconfigured. No live employee data or credentials have been changed.

Final local check before migration approval: rebuilt the production artifact successfully after the date/finance refinements; TypeScript and source checks pass. Public authentication/recovery Playwright regression passed (1/1, 10.2 seconds). Connected invoice/OCR, VAT, rota/payroll, payslip and final hosted regressions remain pending schema application. Updated source archive contains implementation, migration, tests and deployment instructions; credentials and fixture manifests are excluded.

### Approved migration applied — 2 December 2026

User explicitly approved “Apply the verified migration.” Applied `20261202150000_invoices_vat_payroll.sql` successfully through the existing Supabase project SQL Editor. Re-ran all 73 PostgreSQL assertions against the committed schema; all passed with disposable fixtures rolled back. Existing 2 organisations and 14 profiles remained. Connected browser tests and the updated hosted preview are now in progress; earlier pending-approval notes describe the prior state.

### Connected workflow progress — 2 December

Browser verification now confirms: camera-style image selection with local OCR extracts invoice ID/date/net/VAT/total; manager invoice access and VAT/Finance/Timesheets denial; takings PDF reading, invoice eligibility, expected VAT estimate/save/export and mobile overflow; configurable Thursday rota weeks, overnight net hours, revoke/approve-all, actual attendance separation, UI shift edit and republish replacement, payroll export and one-page schedule-only print; payslip upload extraction, amount confirmation, employer-cost date comparison and employee Timesheets-tab denial. All four new workflows passed across focused local runs. All 28 monitored table counts were restored after completed fixture runs. An interrupted rota test fixture was explicitly removed and counts restored; persistent requested test accounts were retained. Test-only selector/date-format expectations and cleanup order were updated. Final build also fixes an observed React SVG-title hydration warning and adds PDF-worker tracing for all upload/import routes. Hosted regression testing is still in progress, not yet claimed complete.

### Final reliability corrections — 2 December

Hosted full run on dpl_6NrwdpSJxpUbEt62BdEVgPipxnb1: 25 passed; three test failures and four serial follow-ups not run. Corrected stale test selectors for the additional camera input/hidden print markup and waited for takings saves before navigation. Focused hosted rerun: all four new invoice/VAT/rota/payslip workflows and all four team-management/import workflows passed. An independently run legacy workflow needed its own foreign-document fixture, which is now supplied without depending on an earlier test. Existing data counts remained preserved across all completed runs.

A stronger long-request-list check found the scroll viewport extending 33px beyond its fixed card. Corrected card flex sizing and kept internal scroll areas bounded; final hosted verification pending. An observed React SVG-title hydration warning was corrected. Exact payroll pay now reconstructs whole minutes from the existing two-decimal approved-hours representation before applying the hourly rate; a new unit invariant covers every minute from zero to 48 hours, plus penny-level examples. The optional database precision widening was rejected by automatic approval review as outside the earlier migration approval, so it was cancelled, discarded and not applied. The existing schema is sufficient for whole-minute reconstruction; no additional database change or permission expansion is required. All 32 unit tests and the updated 74 rollback-only database assertions pass on the approved live schema; 2 organisations and 14 profiles remain.

### Final hosted verification complete — 2 December 2026

Final deployment `dpl_6owfGVCDQgqtHuy7zVoB1P1W399u` is READY and the stable preview alias resolves to it. Build source SHA-256 `e41f774032f357d6d7b6d1842dd9fd920beca4caaa3f10df2b23c475ccc59019` (126 files, 612822 bytes), rechecked against local build sources. Final hosted run: **16 passed, zero skips/failures, 2.7 minutes**. This includes all four new invoice/VAT/rota/payslip workflows, all eight isolation/private-file/integrated workflows, all three public login/protection checks and the premium work-pattern/overnight/mobile/dashboard workflow. The earlier full candidate run and focused corrections remain recorded above; no unexecuted clean full-32 final run is claimed.

Confirmed live: browser-local image OCR populated fictional invoice ID/date/VAT; reviewed takings plus input invoice produced the expected £185 estimate and export; managers cannot read VAT/Timesheets/Finance or private payroll tables. Publishing/revoking/approving/republishing the selected Thursday-start week produced correct replacement payroll totals while preserving zero attendance. Added a one-minute shift at £12.50/hour and verified £106.46 cumulative pay. Payslip review produced the expected £1,350 employer cost, with employee Timesheets denial. Print produced one landscape A4 schedule page. Cross-tenant reads/writes/storage, role escalation, disabled organisations, previews/downloads and employee/admin workflows passed.

A long pending-request list now scrolls within its fixed dashboard card; Requests/Quick actions geometry, bounded scroll viewport and account-menu outside-click dismissal pass. All nine tested mobile modules avoid viewport overflow. Desktop dashboard and mobile VAT screenshots reviewed. No error/fatal runtime records were returned by the final 15-minute scan. All **28 monitored table counts** match before/after; original **2 organisations, 14 profiles and 11 employees**, including requested persistent fictional data, remain. Disposable fixtures were removed. Private preview test cookies removed and temporary local SQL-source server stopped.

README/DEPLOYMENT and `artifacts/vercel-deployment.json` updated; source-only archive regenerated, excluding credentials, environment files, browser state and fixture records. No additional migration or approval remains pending for this revision. Operational follow-ups in Current state still apply, especially verified SMTP for invitation/recovery inbox delivery.

## Rota defaults, time-away payroll and payslip simplification — 2 December (in progress)

Prepared in existing source: compact weekday controls and organisation defaults; fingerprint-based publication no-op (including deletion detection); revised seven-column payroll summary with labelled time away, Total hours and separated approval controls; Org Admin per-date paid holiday/unpaid decisions and explicit sick/other absence amounts; attendance totals without record/approve toolbar buttons; one single/combined payslip upload; automatic complete payslip finance posting and source-document correction for missing/ambiguous fields; monthly employer cost From/To only.

New additive migration `20261202190000_rota_defaults_leave_pay.sql` is prepared, not applied. A rollback-only transaction of this migration plus **91 PostgreSQL assertions passed**; original 2 organisations and 14 profiles remained. Tests confirm persisted organisation weekday, employee/manager financial restrictions, unchanged publication timestamp/snapshots, changed/deleted shift detection, paid holiday rate snapshot, explicit sick pay, cancellation invalidation, automatic payslip idempotency and private function grants. Existing data was not committed or changed by this preflight. Persistent application of new protected payroll records/RPCs requires action-time browser confirmation. Hosted preview is still the prior verified release until that approval and connected tests.

Additional preparation: production Webpack build and TypeScript pass; source checks report 112 TS/TSX files with zero errors; 32 unit tests pass. New connected tests cover organisation defaults across rota/timesheets, unchanged publication no-op, 8 approved shift hours + 24 time-away hours = 32 total, £100 shift pay + £100 paid holiday + £35.50 sick pay = £235.50, unpaid/cancelled leave, 7 actual + 24 away = 31 comparison hours, manager payroll denial and mobile overflow. Updated payslip tests cover single/combined entry through the same upload button and automatic loading of a previously uploaded unread PDF without duplication. These new connected checks are prepared but not yet executed against the new schema. No dependency installation was needed.

Final prepared artifact: production Webpack build/TypeScript pass; source-boundary checks pass for 113 TS/TSX files. Build sources: 129 files, 624660 bytes; SHA-256 `dde65e2ac1a74d57b1eb7fa07e5d9659ef164a4e11efa45f5db64a4048e0aa60`. New schema is still **NOT applied** and this source is **NOT deployed**. Awaiting the approval-card response; after approval, apply the verified migration, re-run SQL assertions, execute connected browser workflows and deploy/test the hosted preview. Existing hosted source remains the prior verified release. The schema/migration, source changes and new tests are concrete and reviewable locally.

### Approved follow-up migration applied — 2 December

The user explicitly approved “Apply the verified migration.” Applied `20261202190000_rota_defaults_leave_pay.sql` successfully in the existing Supabase SQL Editor; result: Success, no rows returned. The committed-schema SQL regression, connected browser tests and new preview are now in progress. Prior pending-approval notes describe the earlier state.

Committed-schema verification: all **91 SQL assertions passed** after application, with test fixtures rolled back and original 2 organisations/14 profiles retained. First local browser run: all four invoice/VAT/rota/payslip workflows passed, including automatic import of an existing unread payslip and idempotency. The new paid-leave test fixture omitted the required job_title field; its setup was corrected, all 29 monitored counts were preserved, and its two workflows are being rerun. No application change was required for that fixture error.

Both new paid-leave browser workflows passed locally (23.8s); all 29 monitored table counts preserved. All six new/updated invoice/VAT/rota/payslip/paid-leave workflows have now passed across the focused local runs. Desktop/mobile timesheet screenshots reviewed. Desktop review found the approval column pushed beyond the visible table at a 1280px viewport; added a fixed, wrapping seven-column layout and a desktop no-horizontal-scroll assertion. This layout-only refinement is included in the final Preview candidate; hosted verification is pending.

Final local source (including unchanged-shift save preservation and the fitted desktop table) passed production build, TypeScript and source checks. Both paid-leave browser workflows passed again (26.9s), including no-op saves and no desktop table overflow. All 29 table counts preserved. Final READY Preview candidate: `dpl_7AuHYjPzmRzyCbzFLvgCTr239Gyj`, source SHA-256 `3c028f79ab6e7cc9a279d3a8dfe923d9136abc4734efd26b98cd04f459aaf17d` (129 files, 626065 bytes). A temporary preview access attempt made while an earlier candidate was building was not accepted; final access is being prepared only after READY. Deployment protection remains enabled.

Automatic-import date hardening: a new unit regression reproduced a PDF with two conflicting payment dates being reduced to the first date. Updated extraction to require one consistent, valid payment date across all pay-date labels; conflicting/invalid dates stay incomplete for Documents correction. All **33 unit tests pass**. Added an end-to-end ambiguous-date source to the final payslip regression. This application-only fix needs no migration or permission change. The full hosted run continues on the prior candidate; final source will receive focused hosted retests after this correction.

Complete hosted candidate run (`dpl_7AuHYjPzmRzyCbzFLvgCTr239Gyj`): **33 passed, 1 failed, no skips, 9.5 minutes**. The combined-upload test could not resolve the exact upload-type label because the enclosing label also included option text. Added an explicit accessible name on that select. All 29 monitored table counts were preserved. The payment-date ambiguity fix and select-label correction will be deployed together and tested with focused hosted workflows; no additional database changes are needed.

Final focused run: all six invoice/VAT/rota/payslip/paid-leave workflows passed, including conflicting payment dates being excluded from Finance. The team serial group stopped while its first create-account save was still pending at the old 15-second assertion; increased only that remote-save assertion to 60 seconds, without changing application code. A targeted auth check found no orphan account from the interrupted fictional fixture. Team rerun: first three workflows passed; the combined-upload test then hit an ambiguous global file-input selector because Documents contains other closed upload dialogs. Scoped that selector to the active Upload payslips dialog. All completed runs preserved all 29 table counts. Final team/import verification is being rerun; no further deployment is needed for these test-only fixes.

### Final follow-up release verified — 2 December 2026

Applied the approved migration and deployed the completed revision. Final artifact `dpl_FijMQX1s6y1aQvPf77CZ9frn7qD8` is READY; stable alias resolves to it. Source SHA-256 `576046369ec20cdf92387be07a0a0108cf52aff4ce4ed9c4e5c29391e9e62962` (129 files, 626173 bytes). Native hosted build, local production build/TypeScript/source checks, **33 unit tests** and **91 committed-schema rollback-only SQL assertions** pass.

Final affected-workflow coverage is **10 unique workflows passed across focused runs**: all six invoice/VAT/rota/payslip/paid-leave checks passed on this artifact, and the final four team/import checks passed together (59.6s, no skips/failures). The preceding complete candidate run was 33 passed/1 failed (9.5m); its upload-mode accessibility label is fixed. The first final-focused team attempt hit an in-progress save at the old assertion limit; a later attempt exposed the global file-selector ambiguity after moving the import onto Documents. Only test waits/scoping changed for these retries, and the final group passed. No clean single full-34 run on the final artifact is claimed. All existing 34 workflow stories have successful coverage across the full candidate and final focused checks.

Verified: organisation default weekday applies to rota/timesheets; narrow selectors; unchanged publication and unchanged edit-save do not rewrite payroll; shift edits/deletions remain publishable; labelled holiday/sickness/other hours and Total hours; paid holiday at captured rate plus explicit sick pay; unpaid/cancelled absence earns no pay; attendance Total hours and removed toolbar controls; scoped approval spacing and desktop table fit; one single/combined upload; employee-matched private page splitting and automatic exclusion of unmatched pages; automatic new/existing payslip finance posting with duplicate prevention; conflicting payment dates remain excluded for source correction; removed Finance upload/review controls and monthly comparison dates. Desktop/mobile timesheet screenshots reviewed, with no page overflow.

All **29 monitored table counts** preserved after completed runs, retaining original **2 organisations, 14 profiles and 11 employees**, including the requested persistent fictional data. The specific interrupted fixture had no orphan auth account. No error/fatal runtime records returned in the final 15-minute scan. Temporary private preview browser state removed; local servers stopped. README/DEPLOYMENT and deployment metadata updated; source archive regenerated and checked for credentials. No migration/approval remains pending for this revision. Existing operational follow-ups (including SMTP) remain as recorded in Current state.

## 0.3.0 — invoices, 2FA, reading and website contact

Implemented robust invoice header/total matching, spatial PDF rows, mixed VAT breakdowns, source warnings and re-reading existing invoices. No invoice content is sent to a new external AI provider. Deletion is recoverable and scoped by role and organisation. All authenticated database access requires AAL2; mandatory TOTP setup/challenge is outside the protected portal. Required document pages are rendered and saved sequentially, with per-person Incomplete/Completed status. Added public contact submission, saved enquiries, demo/pricing routing, six visual feature panels and approved review excerpts.

Validation: production build and TypeScript passed; all 14 migrations compile in local PostgreSQL. Local RLS tests cover AAL1 denial, cross-organisation isolation, page-skip/receipt-forgery denial, restore and contact rate limiting. Connected staging tests verified TOTP enrollment, AAL2 access, completion receipts and soft deletion/restore. Browser checks verified TOTP challenge, page-by-page PDF completion, persisted team statuses, deletion/restore and 393px public layouts. The final browser upload picker was interrupted by the tool and was not counted as a completed invoice upload test. Disposable staging fixtures were removed. Production rollout status is recorded privately in artifacts.
