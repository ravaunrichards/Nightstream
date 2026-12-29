# Age assurance and privacy release gate

## Implemented provider adapter

Nightstream now includes a server-side Yoti Age Verification Service adapter in the canonical TIKORA repository:

- The age-assurance Edge Function creates an OVER 18 session using Yoti Doc Scan.
- Document authenticity checks use AUTO and passive liveness.
- The browser is redirected to Yoti's hosted age-verification UI; the browser never receives the provider API key.
- The callback refreshes the result server-side using the Yoti session ID and a per-session random reference.
- Signed Yoti notifications are verified with RSA-PSS/SHA-256 and the provider's published public key.
- Event sequence numbers prevent stale/replayed notifications from replacing a newer decision.
- Only a successful DOC_SCAN decision can become verified. Pending, failed, unknown, or unverifiable states remain blocked.
- No identity documents, selfies, dates of birth, or raw provider payloads are stored in Nightstream application tables.

Official references:
- https://developers.yoti.com/age-verification/create-a-session
- https://developers.yoti.com/age-verification/results
- https://developers.yoti.com/age-verification/notifications
- https://developers.yoti.com/age-verification/doc-scan
- https://developers.yoti.com/identity-verification/supported-documents

Yoti's published documentation describes Doc Scan support for more than 200 countries and territories and lists Jamaica in its supported-document table. This is provider-published coverage, not confirmation that the Nightstream operator has completed Yoti onboarding, contract approval, or every jurisdiction-specific legal review.

## Required server-side configuration

Configure these as Supabase Edge Function secrets in the existing TIKORA Supabase project, never as Vite variables:

- YOTI_AGE_API_KEY
- YOTI_AGE_SDK_ID
- NIGHTSTREAM_APP_URL (the deployed Nightstream frontend origin)
- NIGHTSTREAM_AGE_VERIFICATION_VALIDITY_DAYS (1–365; default 365)
- NIGHTSTREAM_JURISDICTION_POLICY_APPROVED=true
- NIGHTSTREAM_ALLOWED_JURISDICTIONS=GLOBAL

The final two settings are a deliberate owner/legal approval gate. This adapter currently supports an owner-approved GLOBAL policy; it does not infer a user's physical jurisdiction from an IP address. If the operator wants country-specific allow/deny rules, a trusted server-side geolocation source and a jurisdiction policy table must be added before launch. Do not enable them until the operator has approved the actual jurisdictions, provider terms, and data-processing arrangement. If credentials or policy approval are absent, every non-administrator remains locked. The TIKORA super_admin owner retains Nightstream access at all times.

## Jamaica data protection review

Before sending identity-document or biometric information to a third party, obtain local legal/privacy review and confirm the controller's obligations with the Office of the Information Commissioner (OIC). The Jamaica Data Protection Act, 2020 defines biometric data to include facial images and other identifying physical, physiological or behavioural characteristics, and includes biometric data in sensitive personal data. The OIC's current guidance states that data controllers processing personal data must register unless an exception applies; a DPO is required for controllers processing sensitive personal data, conviction data, or personal data on a large scale, or where the Commissioner gives notice. OIC guidance also requires an annual DPIA submission within the first 90 days of each calendar year and breach notification to the Commissioner within 72 hours of awareness. The exact application to Nightstream must be confirmed with qualified Jamaican counsel and the OIC.

Official Act:
https://www.oic.gov.jm/sites/default/files/page-files/The-Data-Protection-Act-2020-No.-7%20%28WebCompressed%29_0.pdf

This document is an engineering release checklist, not legal advice. Confirm lawful basis, privacy notice, cross-border transfers, retention, data-subject rights, incident response, and OIC registration/DPO requirements before provider activation.

## Required before enabling ordinary accounts

1. Complete Yoti business onboarding and configure the production Age Verification service for an 18+ threshold.
2. Confirm Jamaica document support, the selected methods, and all intended operating jurisdictions with Yoti.
3. Complete the Jamaican privacy/legal review and approve the jurisdiction policy.
4. Configure the server-side secrets above.
5. Run signed-webhook, replay, expiry, failure, and jurisdiction-policy tests in the provider sandbox.
6. Complete real test accounts for pass, fail, pending, expired, and provider outage paths.
7. Verify that non-admin accounts remain locked until the signed 18+ result is recorded and that the owner administrator retains access.
8. Keep production access fail-closed if provider or jurisdiction checks are unavailable.
