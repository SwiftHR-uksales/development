# SwiftHR

HR made simple. Business made better.

Version 0.3.0 adds mandatory authenticator-app 2FA, recoverable upload deletion, tracked compliance reading, expanded invoice extraction and a public contact form with a visual platform tour and approved client-review excerpts. See [RELEASE_PLAN.md](RELEASE_PLAN.md) for version control, deployment, hosting budget and employee-band pricing proposals.

Next.js, TypeScript, Tailwind and shadcn-style UI components backed by Supabase Authentication, PostgreSQL row-level security and private file storage.

The repository contains working frontend and backend workflows backed by persistent Supabase storage. See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for executed verification results and operational limits for the current release. The status file records the exact hosted artifact, executed checks and any pending operational setup.

## Test in your browser without running a server on your Mac

Open [SwiftHR Preview](https://retailflow-mitul428-5381.vercel.app/login). Vercel may first ask you to authenticate to the owning workspace. Then sign in with the single Super Admin credentials saved privately in this workspace.

Follow [DEPLOYMENT.md](DEPLOYMENT.md). Build and host the application in the cloud, apply the included SQL migrations in the Supabase web dashboard, and create the initial Super Admin through the protected `/setup` page. The single Super Admin is already provisioned; your existing organisations and accounts are preserved. Authorised tests create and remove only isolated fictional fixtures.

Holiday and Other absence requests require Total hours. Entered hours drive partial-day leave deductions and payroll hours; managers review requests, and Org Admin reviews pay. Multi-date requests distribute hours across configured working dates, with a daily breakdown in Absences.

## Architecture

- `app/login`: one login page for every role.
- `app/portal/layout.tsx`: authenticated, role-aware workspace shell.
- `app/portal/[section]`: overview, organisation administration and core HR modules.
- `app/portal/employees/[id]`: personal and employment records with change history.
- `app/setup`: one-time, token-protected Super Admin bootstrap.
- `lib/auth.ts`, `lib/supabase.ts`: server-only authentication and database clients.
- `lib/actions.ts`: validated server actions with explicit role checks. Normal HR operations use the user's session and RLS; service credentials are restricted to account provisioning and management.
- `lib/payroll-actions.ts`, `lib/payroll-pdf.mjs`: reviewed combined-PDF imports with per-employee splitting and private source storage.
- `components/premium`: shared shell, drawers, profiles, operational charts and workforce forms.
- `lib/workforce-actions.ts`, `lib/report-data.ts`, `lib/pagination.mjs`: guarded workforce actions and paginated RLS-scoped reporting.
- `components/team-sections.tsx`: preserved announcements and legacy workflow integrations.
- `lib/rules.mjs`: dependency-free rules shared with unit tests.
- `proxy.ts`: session cookie refresh for protected routes.
- `supabase/migrations`: schema, constraints, tenant policies, audit triggers and private storage policies.
- `tests`: Node unit tests and opt-in Playwright staging/browser coverage.
- `.github/workflows`: cloud verification and staging tests.

## Commands (cloud terminal or CI)

Use Node 24. The generated `package-lock.json` is included. Commit it and use `npm ci` for clean installations.

```sh
npm ci
npm run lint
npm run typecheck
npm run test:unit
npm run build -- --webpack
```

`lint` performs TypeScript syntax and client/server boundary checks; it is not ESLint. `typecheck` is the full dependency-resolved TypeScript check. `npm test` requires a running deployed app, Playwright Chromium, and optionally isolated staging credentials described in DEPLOYMENT.md.

For developers who explicitly choose local development, `npm run dev` starts Next.js. Local development is not required for the browser-only deployment path.

## Security model

An active database profile determines authority. Organisation and employee scopes are derived server-side; RLS enforces them independently of the UI. Disabled organisations and accounts lose database access, including with previously issued sessions. The Super Admin manages organisations and organisation admins; employee HR records are not exposed to the Super Admin. All staff can see a narrow shared calendar projection; personal/employment details and private absence reasons remain restricted. Store Managers retain rota, absence, compliance, announcements and invoice operations. Timesheets, Finance and VAT returns are Org Admin-only; employees and managers cannot read payroll snapshots or raw attendance rows. Files are private, with authorised short-lived signed URLs for previews and downloads. Existing signed URLs can remain usable until expiry after an account is disabled.

Do not expose the service-role key in `NEXT_PUBLIC_*` variables, source control, browser code, or chat. Disable public Supabase signups. Initial setup accepts a high-entropy server-side token and creates exactly one Super Admin, with a database uniqueness guard. The existing project has already been bootstrapped and its setup token removed. The private local credentials file and .env.local are ignored and excluded from source archives.


## SwiftHR calendar integration

Weekly Rota uses seven compact day columns that fit the desktop page width, with 24-hour shift labels, employee colours, all-day leave and overnight continuations. Mobile uses an agenda. Print week offers a compact landscape layout; large teams can still paginate rather than dropping records. Organisation names are prominent in light gradient headers. The interface uses navy (#101C30), emerald (#10B981), Swift Emerald actions (#10B981), cool off-white (#F4F6F9), and light slate borders (#E1E7EF). Cards use borders rather than shadows.

Employees with a linked employee profile can open **Add my shifts to a calendar**, select no reminder or 15/30/60 minutes before, and download their next 90 days as a private `.ics` file. Import it into Apple Calendar, Google Calendar or Outlook and allow that app's notifications. This is a snapshot, not a live subscription. Reimport after schedule changes; a separate calendar makes replacing imports easier and helps avoid duplicates. Calendar applications may override imported reminders. No public feed, calendar OAuth access or automatic sync is configured.

Existing infrastructure identifiers, environment variable names and preview URLs retain the RetailFlow technical name to preserve connections; the product interface is SwiftHR.


## Brand assets

The original SwiftHR vector logo is available at `public/brand/swifthr-logo.svg`, with a matching app icon in `app/icon.svg`. The reusable Brand component supplies light/dark wordmarks. The mark uses the existing SwiftHR lightning symbol; no third-party brand assets are used.


## Interface and document renewals

Operational headings and body/UI use self-hosted Inter; existing branding assets are preserved. Font files and OFL licences are under public/fonts. Brand accents use #10B981 and primary actions use #10B981 with distinct hover/active states; reduced-motion preferences are respected. Upload forms accept a single document by drag-and-drop or the file picker, retaining server validation and role restrictions.

Organisation announcements show publication date/time and can expire at the end of a chosen Europe/London date. Expired notices are hidden by database policies from employees and retained in a management archive.

Document Register detects labelled and prose dates from text-based PDFs, including numeric UK dates, written dates, renewal clauses, costs and notice periods. Suggestions remain drafts until reviewed. Unreadable/scanned files remain available for manual date entry; OCR is not configured. Conflicting dates and month-based notice periods require review. Reviewed renewal deadlines drive in-app reminders on Overview and Document Register. Managers/Admins can log a renewal, retain dated history and move the next reminder atomically; retries are idempotent. Reminders are in-app, with no scheduled email/push delivery.

## Combined workspace and onboarding

Documents has two tabs: Company documents and Employee documents. Employee documents includes personal files and private payslips. Absences brings holiday balances, sickness and other absence requests into one page. Overview offers a role-scoped operational dashboard and quick actions. Responsive layouts support phone-sized screens. The weekly rota supports swipe, mouse drag and keyboard week navigation.

New users remain inactive until they set their own password using a single-use invitation that expires 24 hours after issue. Administrators can cancel and resend invitations. Configure the application SMTP sender for invitations and Supabase SMTP for recovery before enabling email delivery; see [SMTP_SETUP.md](SMTP_SETUP.md). The current preview has no verified SMTP sender, so new accounts remain pending until delivery is configured and invitations resent. Existing accounts continue working.

## Premium workforce workspace (December 2026)

The current redesign uses Inter throughout the operational UI, grouped navy navigation (#101C30), emerald brand (#10B981), Swift Emerald actions (#10B981) and a cool off-white canvas. Overview is now an operational dashboard rather than a navigation tile grid. Org Admin profiles have eight tabs; employee and manager profiles omit the restricted Timesheets tab. Account controls live in Account. Documents remains a two-tab filing cabinet with private payslips inside Employee documents. All server actions and queries retain role and organisation checks.

Org Admins configure each employee's annual **reviewed work-pattern leave policy** in Employment: select days/hours, enter the reviewed allowance and paid hours for Monday–Sunday (zero for non-working days). Existing calendar-day leave records remain unchanged; review historic charges explicitly. New requests charge configured working days/hours, excluding non-working dates. Unconfigured or unreviewed balances show unavailable. This is not statutory entitlement/accrual/holiday-pay calculation; review irregular-hours and part-year arrangements separately.

New/edited shifts are drafts. Managers/Admins can use templates, copy the prior published week, review overlaps/absence warnings and publish. Overnight shifts are supported, with unpaid breaks and next-day overlap checks. Existing shifts remain published. Personal calendar snapshots contain published shifts only. Org Admin Timesheets distinguish approved published-schedule payroll hours from separately recorded attendance, including explicit zero attendance. Overtime compares approved attendance with recorded weekly contractual hours; analytics excludes partial weeks from overtime assessment.

Legacy supplier agreements remain accessible from Invoices and separate reminder lead time, reviewed contractual notice days and explicit cancellation deadline. Review extracted suggestions against the source. Renewal clears the previous cancellation deadline for a fresh review. Annualised values include only confirmed recurring amounts and remain separated by currency. Finance is Org Admin-only and totals gross pay plus employer NI/pension, without adding employee deductions twice.

Operational report reads paginate beyond the API page size and reject a failed partial read. Reports have a 100,000-row safety bound; use shorter date ranges for larger histories. Lists and searches retain their displayed filters and API limits.

The screenshot refinement adds clickable pastel Overview tiles, a welcome/storefront banner, selectable weekly/monthly scheduled-hours trends, Org Admin-only stacked monthly employer costs with from/to and comparison-date selectors, profile summaries/pill tabs and high-contrast white login headlines. Primary actions use Swift Emerald #10B981.


The PowerPoint refinement adds compact aligned metric tiles with real change indicators, Recent requests (absence decisions and authorised document links), icon-based Quick actions and Insights for the last 1/3/6 complete months. Missing comparison baselines are labelled, not estimated. Insights exclude holiday from sickness/other-absence hours, explain work-pattern coverage and show reviewed GBP payroll only to Org Admins. Employee information uses standard scoped typography (24px name, 13–14px information and controls), with responsive layouts and horizontally scrollable profile tabs. Dashboard sections use consistent spacing.


The latest dashboard places Latest announcements beside supplier deadlines, replaces the old activity feed, aligns Requests and Quick actions, and removes the Insights footer paragraph. Employees/Store Managers can use My record in the sidebar/account menu to open only their own existing employee profile. Vercel feedback toolbar is disabled at project settings; deployment protection remains enabled.

Persistent fictional testing data was explicitly requested and added to Talbot Local: one Store Manager and four employees, schedules, actual hours, illustrative GBP payroll, private PDF payslips/contracts, leave, compliance and announcements. These records are marked TEST and are separate from disposable automated fixtures. The ignored manifest and mode-0600 login files are in artifacts; neither credentials nor data are bundled/deployed. Existing Org Admin credentials are not copied or changed. Normal invitation/recovery delivery remains subject to SMTP setup. The seed script requires explicit organisation ID/name and refuses duplicate setup; it never runs automatically.


### Invoices, VAT and approved rota payroll revision

The 2 December source adds scanned invoice uploads with browser-local OCR, Org Admin VAT estimates from reviewed invoice-date purchases and rate-split takings, publication-approved rota payroll hours, employee hourly rates, payslip extraction/review and stricter Timesheets/Finance permissions. The approved additive migration is applied to the existing project. Republish a week to populate its payroll snapshot; attendance actuals remain separate. Set hourly pay in employee Employment. Pay calculations recover whole approved minutes before applying the hourly rate. Existing data remains preserved. See IMPLEMENTATION_STATUS.md for executed checks and DEPLOYMENT.md for fresh-project migration instructions.


### Rota and leave-pay simplification

The follow-up revision adds organisation-wide week-start defaults, a disabled publication action when the rota is unchanged, and weekly payroll Total hours (approved rota hours plus labelled approved time away). Org Admins approve paid/unpaid holiday and enter explicit sick-pay amounts in Weekly timesheets → Review time away pay. Attendance totals remain separate. Documents has one single/combined payslip upload; complete labelled amounts automatically enter Finance, with ambiguous/missing source details handled on the payslip document page. Monthly employer costs uses From/To dates only.

This source requires `20261202190000_rota_defaults_leave_pay.sql`, now applied to the existing project after explicit approval and verified by 91 rollback-only SQL assertions. Do not deploy it against the preceding schema. See the latest IMPLEMENTATION_STATUS.md entry for verification/deployment state.

Week-start defaults: select Week starts and use Set organisation default in Weekly Rota or Timesheets. Paid time away: open Weekly timesheets → Review time away pay beside the employee; approve each date’s hours and paid/unpaid decision, with an explicit sick-pay amount. Documents → Upload payslips now offers single employee and combined PDF modes in one place. Payroll finance reads complete amounts automatically; use the individual payslip’s Payroll details to correct missing/conflicting source fields.

## Security and document release (0.3.0)

Apply `20261203220000_security_documents_contact.sql` after deploying the matching application. All roles must enroll an authenticator and verify a six-digit code before opening the portal. AAL2 is enforced in server authorization, table/storage RLS and authenticated security-definer RPCs. Account recovery for a lost authenticator requires identity verification through the platform operator; password reset alone does not bypass 2FA.

Policies, training and right-to-work uploads require reading by their assigned recipients. The in-app PDF/image viewer records pages in order and marks completion only after the last page end is displayed. Opening a download does not complete reading, and this status records access rather than comprehension. Managers can mark other existing documents as required reading.

Delete moves invoices, agreements, takings reports, employee/company documents, payslips and combined import sources into recoverable Deleted files. Published payroll records and saved VAT snapshots remain historical records. Restoring a purchase requires a new recoverable-VAT review. Files remain in private storage for restoration.

The Contact us form stores enquiries before attempting SMTP delivery to `swifthr.uksales@gmail.com`; Super Admin can review them in Website enquiries even if email delivery fails. It uses a honeypot and persistent per-IP rate limiting.

Run `npm run test:database` for isolated PostgreSQL migration/RLS checks. `scripts/verify-connected-security.mjs` is hard restricted to staging and creates disposable `example.invalid` fixtures; use `--cleanup` after browser checks. Never run these mutation checks against production. Broader connected browser tests use authenticator setup helpers only for disposable staging fixtures.
