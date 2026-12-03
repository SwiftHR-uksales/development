# Password recovery email setup

The recovery screens, single-use token verification and eight-character password validation are implemented. Staff email delivery remains disabled until a verified SMTP sender is configured. Supabase's default sender is restricted to authorised project addresses and is unsuitable for general employee recovery.

1. Choose an email provider with SMTP support and verify a sender domain/address in its dashboard. Keep SMTP credentials in your password manager; do not paste them into chat, source files or Git.
2. In Supabase → Authentication → Email → SMTP settings, enable custom SMTP and enter the provider's host, port, username, password, sender address and sender name. Follow its TLS guidance. Enter credentials yourself in the dashboard.
3. Set Supabase's Site URL to the stable SwiftHR host. Add exact redirect URLs for `/auth/confirm` and `/reset-password` on that same host. Do not use wildcard redirects.
4. In the **Reset password** email template, use a link with the token hash:

```html
<h2>Reset your SwiftHR password</h2>
<p>Use this single-use link to choose a new password.</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a></p>
<p>If you did not request this, ignore the email.</p>
```

The app first asks the user to continue, then verifies the token in a POST action. Email-link scanners opening the initial GET page do not consume the token. No token is sent to an analytics service.

5. Set `RETAILFLOW_APP_URL` to the same stable host in Vercel Preview/Production as appropriate. Set `AUTH_EMAIL_READY=true` only after verifying sender delivery, then redeploy. Neither setting is an SMTP password; the actual SMTP credentials stay in Supabase.
6. Test a disposable fictional employee account using an inbox you control. Request recovery, follow the email, choose a compliant password, and confirm old credentials fail. Do not send test emails to employee addresses you do not control. Check expired/reused-link behaviour and provider rate limits.

New passwords require at least eight characters, including uppercase, lowercase, a number and a non-whitespace symbol. Existing users keep their existing passwords until they choose to change them. Password updates and recovery remain handled by Supabase Authentication.

Payment reminders and platform announcements are currently in-app messages. They do not send external email or collect subscription payments. Adding those email channels requires a separate explicit delivery workflow.

Official references: [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [password recovery](https://supabase.com/docs/guides/auth/passwords), [email templates](https://supabase.com/docs/guides/auth/auth-email-templates).

## New-account invitation emails (24-hour activation)

New organisation administrators, store managers and employees are now created **inactive**. They set their own password using an application invitation, and only then become active. Existing accounts are unaffected. Administrators can cancel or resend a pending invitation from the account table. Resending invalidates the previous link.

Invitation email is sent by SwiftHR through SMTP, separately from Supabase password-recovery email. This allows invitations to expire exactly 24 hours after issue without extending recovery-token lifetimes. Do not change Supabase's global OTP expiry to implement invitations.

1. Verify your sender with an SMTP provider. Use a stable, recipient-accessible HTTPS deployment for `RETAILFLOW_APP_URL`. A Vercel deployment protected by workspace sign-in is suitable for owner testing but not general staff onboarding.
2. Add these **server-only** environment variables securely in the deployment settings (never `NEXT_PUBLIC_*`):

   - `SMTP_HOST`: provider SMTP hostname
   - `SMTP_PORT`: `587` (STARTTLS) or `465` (TLS)
   - `SMTP_USER` and `SMTP_PASSWORD`: provider credentials
   - `SMTP_FROM`: verified sender, for example `SwiftHR <no-reply@your-domain.example>`
   - `INVITATION_EMAIL_READY=true`: enable only after configuring the above

3. Redeploy, then resend a pending invitation for a fictional test user using an inbox you control. Verify delivery, sender identity, password setup, login and one-time use. Confirm cancellation and resend invalidate old links. Provider acceptance does not prove inbox delivery; check spam handling and provider logs.
4. Configure Supabase SMTP separately using the recovery steps above. `AUTH_EMAIL_READY` controls recovery; `INVITATION_EMAIL_READY` controls onboarding. Neither flag should be enabled before its sender works.

Without SMTP, account creation still saves an inactive pending account and clearly reports that delivery needs setup. No shared temporary password or activation link is displayed in the account table. Invitations contain a 256-bit random token in the URL fragment, store only its SHA-256 hash, expire after 24 hours, and are consumed only after successful password setup. Opening a link does not activate an account. Cancellation, expiry, inactive organisations and pending-profile data access are enforced on the server/database. Existing users are not bulk emailed.

Current environment: SMTP credentials have **not** been supplied; real invitation and recovery delivery remain unverified and disabled. Browser tests exercise the complete password/activation flow with known tokens for disposable `@example.invalid` users, without sending email.

## Selected Gmail sender — 1 December 2026

The owner selected `primenest.uksales@gmail.com` and confirmed access to its Google security settings.

Use these settings for application invitations (Vercel Preview) and custom SMTP recovery (Supabase):

| Setting | Value |
| --- | --- |
| SMTP host | `smtp.gmail.com` |
| SMTP port | `465` (implicit TLS) |
| SMTP username | `primenest.uksales@gmail.com` |
| Sender email | `primenest.uksales@gmail.com` |
| Sender name | `SwiftHR` |
| Application SMTP_FROM | `SwiftHR <primenest.uksales@gmail.com>` |
| Password | A Google App Password, entered directly into secret settings by the owner |

The owner must enable 2-Step Verification if needed and generate an App Password in the correct Google account. Keep it in a password manager; never paste it into chat or source. Enter it as a Vercel Preview Secret named SMTP_PASSWORD and in the Supabase custom SMTP password field. Do not enable delivery flags before the sender is configured and tested. Real email delivery is not yet verified.

Google references: https://support.google.com/mail/answer/185833 and https://developers.google.com/workspace/gmail/imap/imap-smtp .
