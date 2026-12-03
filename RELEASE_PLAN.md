# SwiftHR launch and versioned releases

Prepared 3 December 2026. This is a launch plan; no paid upgrades, domain purchases, production release or subscription billing have been performed.

## Recommended deployment

Keep Next.js on Vercel and PostgreSQL, Authentication and private document storage on Supabase in London. Use a private GitHub repository as the source of truth. The marketing website is now the public `/` route; the shared login stays at `/login`, and all portal routes retain their server-side authentication, organisation isolation and role checks.

Use the same codebase initially. Point a chosen brand domain at production when ready. A future `app.<domain>` split is optional; it adds cookie/redirect and deployment configuration and is not needed for launch. The user supplied swifthr.uk and the current private repository https://github.com/SwiftHR-uksales/development. Custom domains are registered on Vercel, with valid apex/www IONOS A records; app DNS and the Vercel Hobby/private-organisation hosting restriction remain pending; see DOMAIN_SETUP.md.

Maintain distinct environments:

| Environment | Code | Database and files | Audience |
| --- | --- | --- | --- |
| Local / CI | feature branches | Disposable or unconfigured tests | Development |
| Staging / Preview | reviewed candidate commit | Existing fictional-data project | Protected testing |
| Production | approved release tag and commit | Separate production Supabase project | Public marketing; authenticated portal |

Do not point unreviewed PR previews at production data. Keep the current preview protected. Production marketing becomes public only with the intended production launch; portal authentication stays enforced. Copy schema migrations to a fresh production project in order, create only the owner account, and onboard organisations through the real interface. Do not copy fictional fixture data or private test credentials into production.

## Version control and releases

The original repository had no commits or remote. The working pre-change snapshot is now preserved as baseline commit `e09b78e` on `main`, tagged `v0.1.0`. Version 0.2.0 is on `codex/interactive-scanning-release`, with local tag `v0.2.0`. Verified runtime source commit: `7c0def66e2f5415334ae3da5529a445935821e5f`. The tag also includes documentation and test/helper verification updates; its deployment-input hash matches the tested artifact. The current private GitHub destination is SwiftHR-uksales/development; the earlier platform import remains retained. Its initial README history is retained, and the preserved revisions are imported with matching source tree hashes; see GITHUB_IMPORT.md. Command-line credentials remain unconfigured. Vercel Git is connected to development but rejects private organisation repositories on Hobby; the user declined Pro.

Use semantic versions: patch for fixes, minor for compatible features, major for breaking changes. Package version, CHANGELOG and release tag must agree. Never amend an already shipped SQL migration; add a new timestamped migration.

Recommended branches: protected `main` for production candidates and short-lived `codex/...` feature branches. Require a pull request, passing Verify SwiftHR checks and owner review. Pin action revisions; dependencies use the lockfile and `npm ci`.

For each release:

1. Implement on a feature branch and update CHANGELOG and IMPLEMENTATION_STATUS.
2. Run source checks, TypeScript, unit tests, production build and relevant browser workflows.
3. Let the Git-connected Vercel project create a protected preview. Run connected fixture tests only against staging, using a protected GitHub `staging` environment. Do not place production secrets in PR workflows or upload private traces/browser state.
4. Apply new additive migrations to staging first and test tenant isolation. Confirm a production backup and migration compatibility before applying production changes. This release adds no migration.
5. Review the candidate, merge the exact tested changes, tag the release and record commit, migration versions and deployment ID. Configure Vercel Deployment Checks so a green build alone does not bypass required checks.
6. Create a staged production deployment with production variables and without assigning domains. Validate it against production-safe read-only checks, then promote that staged production deployment. Do not assume a tested Preview is the identical build after promotion: production variables cause a rebuild.
7. Verify login, role routing, document permissions, SMTP delivery and critical workflows. Monitor runtime errors. Retain the previous production deployment ID.

Rollback: restore the previous compatible application deployment. Database changes need their own reviewed forward fix or tested restore; rolling back Vercel does not roll back PostgreSQL, auth or storage. Re-enable normal domain assignment deliberately after a rollback.

## Initial hosting budget

Prices checked on official pages on 3 December 2026, in USD before taxes and usage. Vercel Pro is $20/month on its pricing page; Supabase Pro starts at $25/month including one project, with additional projects from $10/month. A single paid Vercel setup with production and a second small Supabase staging project therefore starts around $55/month before additional usage, email, domains and monitoring. This is a planning floor, not a quote or cap. Confirm the live calculator and seat/compute requirements before buying.

Sources: [Vercel pricing](https://vercel.com/pricing), [Supabase pricing](https://supabase.com/pricing), [Vercel Hobby plan scope](https://vercel.com/docs/plans/hobby), [Supabase database backup scope](https://supabase.com/docs/guides/platform/backups). Use a commercial Vercel plan for a business launch and configure spend alerts. Review database and private-file backup/restore separately; database backups alone do not establish a file restore plan.

SMTP remains a launch dependency. Configure verified sending-domain/provider credentials securely for app invitations and Supabase recovery. The authorised public sales contact is **swifthr.uksales@gmail.com**; displaying it does not configure SMTP or send test messages. Complete privacy notice, terms, support process and retention policy with the business before accepting real HR data.

## Customer pricing proposal — employee bands

Per organisation, monthly GBP guide prices, not active subscription billing:

| Plan | Active employees | Proposed monthly price |
| --- | --- | --- |
| Starter | Up to 10 | £29 |
| Growth | Up to 30 | £69 |
| Business | Up to 75 | £129 |
| Larger teams | Above 75 | Tailored quote |

Count active employment accounts, including store managers; exclude platform Super Admin and admin-only accounts without employment. Define how reactivation and month-end counts affect a band before billing. Keep all essential HR, leave, rota and private-file workflows available; differentiate advanced reporting/invoice features and onboarding only after real plan gates exist. The current application does not enforce commercial plan limits or collect payments.

Offer one or two paid design-partner organisations first; assess onboarding effort, support cost, document volume and retention before promising annual discounts or unlimited scanning. Invoice OCR is currently on-device, without per-page AI fees; it still consumes bandwidth and varies with scan quality. A managed invoice extraction service could improve difficult documents later, but needs a reviewed provider/data policy and usage budget.

As a market reference, Deputy's UK page currently lists per-user plans at £3.25 / £4.25 / £6.50, with billing terms and tax caveats on that page. These are not equivalent feature bundles: [Deputy UK pricing](https://www.deputy.com/gb/pricing). The proposed SwiftHR bands should be validated with customers rather than treated as final market evidence.

## Marketing website

Implemented in this release: `/`, features, role explanation, interactive fictional product tour, guide-price employee bands, FAQ, sign-in links and mailto demo enquiries to the authorised public address. No customer testimonials, certifications or customer counts are invented. The site describes VAT estimates and payroll organisation accurately; it does not claim statutory payroll or HMRC filing.

The current protected Preview is suitable for reviewing the marketing page. A custom-domain public launch, analytics/consent setup, production legal pages and live subscription checkout remain launch work.

## Verified release record

Version 0.2.0: protected Preview `dpl_JComiZEshSUTGk8pX4wgiVHJeH5o`, [marketing preview](https://retailflow-mitul428-5381.vercel.app/) and [portal login](https://retailflow-mitul428-5381.vercel.app/login). Runtime-source SHA-256: `54cf48b52a38291da530bc6c6117b47346af25f5b2842e92da1812fb67bbe49e`. Production build, TypeScript/source checks, 37 unit tests and all 10 affected hosted workflow stories are verified; see IMPLEMENTATION_STATUS for exact run scope and corrected test-only issues. No new migration. GitHub CI has been prepared but has not run because no remote repository is linked.

## Branded-domain connection preparation

The v0.2.1 patch is prepared on codex/domain-repository-setup. Local origin points to SwiftHR-uksales/development; the earlier platform remote is retained. The reconnected SwiftHR-UK identity can access the private repository, and the preserved revisions have been imported through the connector. Vercel owns the project associations for swifthr.uk, www.swifthr.uk and app.swifthr.uk. Apex/www DNS is valid; app DNS remains pending. Production backend variables have not been configured or copied from staging. See DOMAIN_SETUP.md for the exact remaining steps and DNS values; do not treat Vercel ownership verification as a live HTTPS deployment.
