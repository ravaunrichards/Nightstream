# Age assurance and privacy release gate

## Current state
Nightstream fails closed for every non-owner-administrator account until a trusted provider returns a current 18+ decision and the server approves the user's jurisdiction. No provider has been contracted or configured. Do not insert a manually asserted verified record or use a browser DOB/checkbox as proof.

## Candidate provider for owner review: Veriff Age Validation
Veriff publicly documents an Age Validation product that checks the date of birth from an identity document against a configurable minimum threshold, including 18, and returns a pass/fail decision. Its product page states coverage of identity documents in 230+ countries and territories and says the provider returns a decision to reduce the platform's own storage of minor data.

Official references:
- https://www.veriff.com/product/age-validation
- https://devdocs.veriff.com/docs/how-to-generate-sessions-manually
- https://devdocs.veriff.com/docs/webhooks-guide
- https://devdocs.veriff.com/docs/hmac-authentication-and-endpoint-security

If selected, the Veriff customer integration must be configured specifically for Age Validation with the minimum age set to 18. Veriff's published supported-document list explicitly lists Jamaica for passports, national ID cards, and driver's licences; this is document coverage, not confirmation that a customer account or every jurisdiction has been approved. A generic identity-verification approval must never be treated as proof of 18+ unless the provider product configuration confirms that age threshold.

Country coverage reference: https://www.veriff.com/supported-countries

Veriff documents the x-auth-client and x-hmac-signature webhook headers; the signature is calculated over the raw webhook body. Delivery is at least once and may be out of order, so any implementation must validate HMAC, make processing idempotent, and handle stale or superseded decisions safely.

## Jamaica data protection review
Before sending identity-document or biometric information to a third party, obtain local legal/privacy review and confirm the controller's obligations with the Office of the Information Commissioner (OIC). The Jamaica Data Protection Act, 2020 defines biometric data to include facial images and other identifying physical, physiological or behavioural characteristics, and includes biometric data in sensitive personal data. The OIC's current guidance states that data controllers processing personal data must register unless an exception applies; a DPO is required for controllers processing sensitive personal data, conviction data, or personal data on a large scale, or where the Commissioner gives notice. OIC guidance also requires an annual DPIA submission within the first 90 days of each calendar year and breach notification to the Commissioner within 72 hours of awareness. The exact application to Nightstream must be confirmed with qualified Jamaican counsel and the OIC.

Official Act:
https://www.oic.gov.jm/sites/default/files/page-files/The-Data-Protection-Act-2020-No.-7%20%28WebCompressed%29_0.pdf

This document is an engineering release checklist, not legal advice. The exact data flows, lawful basis, cross-border transfers, retention, data-subject rights, incident process, and OIC registration/DPO requirements must be confirmed for the operator's circumstances before provider activation.

## Required before enabling ordinary accounts
1. Owner selects and contracts an age-assurance provider.
2. Provider confirms Jamaican ID/document coverage and the intended jurisdictions.
3. The provider integration is configured with an 18+ threshold and a signed HTTPS decision webhook.
4. The operator approves the privacy notice, lawful basis, data minimization, retention, international-transfer and incident procedures with qualified counsel/OIC guidance.
5. Server-side webhook verification, replay/idempotency controls, expiry, revocation, and jurisdiction decisions are tested in the provider sandbox.
6. A real test account completes the full flow and remains blocked until the signed 18+ decision is received.
7. Production access remains fail-closed if any provider or jurisdiction check is unavailable.
