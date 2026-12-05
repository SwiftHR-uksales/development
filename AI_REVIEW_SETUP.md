# Optional AI review (disabled)

No AI provider has been activated and no model requests have been sent by this change. The model review buttons return a configuration message while disabled. Existing extraction and all payroll/VAT arithmetic continue without a model.

Before activation, approve the provider and data processing terms, choose a current lightweight model with structured-output support, and agree a usage budget. Verify its current availability in the Vercel AI Gateway catalogue. Configure an enforceable Gateway spending limit before enabling requests. Do not infer a model name or price from this document.

Set `SWIFTHR_AI_MODEL` to the approved Gateway `provider/model` identifier. Configure a restricted `AI_GATEWAY_API_KEY` as a server-only secret or explicitly approved Vercel OIDC credentials. Set `SWIFTHR_AI_ENABLED=true` only after approval, then redeploy staging first. No credentials or enablement flags are included in source.

Only Organisation Admins can request model reviews. Invoice reviews send the selected document's stored text excerpt and extracted fields. Payroll reviews send monthly gross + employer NI + pension totals, grouped separately by currency. Analytics reviews send monthly approved normal + explicit overtime hours. Employee names and identifiers are excluded from the aggregate requests. Payroll/analytics inputs over 1,000 source rows are rejected rather than silently truncated. Invoice text is bounded to 12,000 characters. Images/PDF bytes are not sent by this optional integration.

The application permits three review attempts per Org Admin per hour, limits output to 1,200 tokens, uses no automatic retries and times out after 25 seconds. These controls bound individual requests but are not a substitute for a provider spending limit. Model results are advisory and ephemeral, with no writes to extracted invoice fields, payroll amounts, VAT estimates, employment decisions or approvals. Predictions and narrative outlook are uncertain and require sufficient reviewed historical data. A model does not guarantee improved extraction accuracy; benchmark difficult supplier layouts before choosing one.

Staging's SMTP flags remain disabled. Website acknowledgement delivery must be tested against an authorised test mailbox after staging SMTP is separately configured, or as part of an explicitly approved production rollout. The enquiry remains durably saved if either email fails; enquiry administration shows each email's status separately.
