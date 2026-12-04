# SwiftHR staging and production

Current setup: 4 December 2026. This is the current environment guide; older preview URLs and setup notes in DEPLOYMENT.md and RELEASE_PLAN.md describe earlier deployment stages.

| Environment | Stable login | Git branch | Supabase project |
| --- | --- | --- | --- |
| Staging | https://retailflow-git-codex-staging-mitul428-5381.vercel.app/login | `codex/staging` | `gffjhjaomxtujpgxyvrd` |
| Production | https://app.swifthr.uk/login | `main` | `eeytmnhiatnsokgcjeuk` |

The public marketing website remains https://swifthr.uk. Staging is a Vercel Preview deployment of the same Next.js project, with its own database, authentication accounts and private storage. It does not copy production customer records. Vercel may require the project owner's Vercel sign-in before showing the SwiftHR login.

Use the stable staging branch URL, not a deployment-specific URL or the project's generic `retailflow-mitul428-5381.vercel.app` alias. Vercel can move the generic alias between deployments.

## Testing accounts and data

The existing staging workspace retains five persistent fictional test accounts (one Store Manager and four employees), plus schedules, leave, payroll and sample documents. Their private local login file is `artifacts/swifthr-test-logins.txt`; the staging Super Admin login is in `.super-admin-credentials`. Both are ignored by Git and must never be published. Production credentials are separate.

Authenticator-app 2FA is required in staging as well as production. Each person completes their own authenticator setup at first login. Do not disable MFA or reuse production recovery secrets for test access. The five fictional addresses use `example.invalid` and cannot receive email.

Staging invitation and password-recovery email readiness flags remain false until a separate staging sender is configured and verified. Existing active test accounts can sign in with their saved passwords. This setup does not validate new-account email delivery in staging.

## Adding and testing features

1. Start a `codex/<feature>` branch from the latest `codex/staging` revision.
2. Commit source changes, tests and any new timestamped SQL migration. Never commit environment files, credentials, generated output or test data.
3. Run Verify SwiftHR checks. Open a PR into `codex/staging` and review the changes.
4. Apply new migrations to the staging database only, in a reviewed compatible order. Migrations are not applied automatically by a Vercel deployment. Preserve persistent fictional accounts; disposable automated fixtures must be isolated and cleaned up.
5. Merge into `codex/staging`. The Vercel Git integration rebuilds the branch with Preview variables and updates the stable staging URL. Wait for READY and test the complete affected flow using fictional records.
6. Fix and repeat on staging until the candidate is ready. Record the tested commit and migration versions.

The repository must remain accessible to the connected Vercel integration. On the current Hobby setup, native deployment from a private GitHub organisation repository is blocked. Do not change repository visibility or hosting plans automatically. If visibility changes, stop and choose an explicitly approved source-upload or CI deployment route.

## Releasing to production

A staging deployment never promotes itself to production. Open a PR from the tested staging branch into `main`. Review the exact diff and CI results, migration compatibility and any production configuration changes. Obtain approval for the production rollout before merging. Merging `main` triggers the production build using Production variables; it is a distinct build, not the Preview artifact.

Apply reviewed production migrations once, in the release's planned order, verify role access and critical workflows, and record the production deployment ID, source commit and migration versions. Verify the aliases `app.swifthr.uk`, `swifthr.uk` and `www.swifthr.uk` still point at the intended production deployment. Retain the previous compatible deployment for rollback. Application rollback does not roll back database, authentication or storage changes.

## Configuration boundary

Preview defaults use the staging Supabase URL/client key/server key. The `codex/staging` branch additionally sets `RETAILFLOW_APP_URL` to its exact stable HTTPS origin. Staging Supabase's Site URL and exact `/auth/confirm` and `/reset-password` allow-list entries use that same staging origin. Do not allow staging auth callbacks to return to production.

Production variables and production Supabase callbacks remain separate. Keep server credentials sensitive and never expose them through `NEXT_PUBLIC_*`, source control, logs, examples or browser output. Inspect the target environment before changing any variable.
