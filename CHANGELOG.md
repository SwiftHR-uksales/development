# 0.4.0 — staging candidate

- Explicit additional overtime hours and separate hourly rates captured when publishing rotas; payroll totals and exports include overtime without double-counting payslip gross.
- Per-user in-app notifications for document/payslip assignments, compliance tasks, absence decisions, published rota changes and announcements, with read tracking.
- Website contact acknowledgement emails, tracked independently of the internal sales notification.
- Removed chart Previous/Next controls while retaining hover, touch and keyboard selection.
- Optional model review of invoice text and anonymised monthly payroll/hours totals; disabled pending provider/data-sharing/budget approval. Models never write payroll or approve records.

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
