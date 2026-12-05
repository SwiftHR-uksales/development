# 0.4.2 — automatic weekly overtime

- Calculate overtime against captured weekly contract hours, including approved paid holiday, sickness and other paid absence hours in the threshold. Only worked hours receive overtime pay; reviewed leave payments stay separate.
- Remove overtime hours and recording modes from shift creation and editing. Shift start/end times and unpaid breaks describe all worked hours.
- Recalculate on publishing, payroll approval/revocation and leave-pay review/withdrawal; preserve total worked hours and captured rates. Flag missing contracts/rates for review.
- Finance estimates and exports use the same weekly calculation, including complete weeks at date-filter boundaries. Payslip gross is never increased again.
- Preserve legacy additional-hours shifts for review before republishing; copy only timed hours into new weeks.

# 0.4.1 — inclusive payroll hours and readable layouts

- Approved hours now include overtime exactly once, with overtime hours and captured rates in brackets. Removed the separate overtime column from payroll, attendance and exports.
- Added dated shift breakdowns to distinguish a single shift from the weekly total; preserved publication snapshots and reviewed leave-pay rules.
- Fixed compressed approval columns and wrapped currency values in employer-cost donuts.

# 0.4.0 — staging candidate

- Explicit overtime hours (included within shift times or additional) and separate hourly rates captured when publishing rotas; payroll totals and exports include overtime without double-counting payslip gross.
- Per-user in-app notifications for document/payslip assignments, compliance tasks, absence decisions, published rota changes and announcements, with read tracking.
- Website contact acknowledgement emails, tracked independently of the internal sales notification.
- Removed chart Previous/Next controls while retaining hover, touch and keyboard selection.
- Local source-based invoice checks and historical monthly payroll/hours trend estimates. No external model or data sharing.

# SwiftHR releases

## 0.2.1 — Domain connection preparation

- Routes swifthr.uk website visitors to app.swifthr.uk for portal login, activation and recovery; app root opens the portal. Preview/local origins retain their existing routes.
- Adds domain-specific launch and DNS connection notes. Production DNS/backend and repository access remain configuration steps.

## 0.2.0 — 3 December 2026

- Attendance comparison uses approved published rota hours, approved time away and their total. Historical attendance entries are retained.
- Charts support touch, hover, keyboard selection and point navigation; composition legends and holiday balance diagrams expose details.
- Invoice scanning uses same-origin OCR workers and a checksum-verified English model. Scanned images and image-only PDFs populate the review form. Failed reading offers retry instead of silently opening blank fields.
- Invoice extraction handles more common headings, adjacent label/value lines, dates and amount labels. Values remain suggestions for source review.
- Mobile upload controls, navigation, header spacing, charts and form widths refined.
- Public marketing homepage, interactive illustrative product tour, organisation-based pricing proposals and authorised public sales contact.
- Versioned source, pinned CI actions and documented staging/production release process.

## 0.1.0 — Existing platform baseline

The working platform before this release, including organisation isolation, reviewed leave, rota publication, payroll summaries, private documents, invoices and VAT estimates. The baseline is preserved separately from the new changes; no existing history was discarded.
