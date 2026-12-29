# Operations and release runbook

## Required server-side secrets
Configure only in the Nightstream Supabase Edge Function environment: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET, and NIGHTSTREAM_ALLOWED_ORIGIN. Never put service-role or LiveKit credentials in Vite variables, source control, browser storage, logs, or client bundles.

## Initial owner provisioning
1. Confirm the owner's canonical TIKORA auth.users UUID through a trusted administrative process.
2. Apply the Nightstream migration to an isolated test project first.
3. Provision exactly that UUID in public.nightstream_admins through a restricted service-role operation.
4. Verify nightstream-access returns administrator=true for that account and false for a normal account.
5. Audit the provisioning event and keep the allowlist change controlled.

## Age assurance
Choose an age-assurance provider approved for the jurisdictions in which Nightstream will operate. Implement provider signature validation, replay protection, request correlation, webhook idempotency, expiry, revocation and jurisdiction decisions before creating verified rows. Never accept a browser DOB or self-attestation as provider proof. Until this integration is live, ordinary accounts remain locked.

## Database rollout
The existing TIKORA Supabase project has an established migration history. Do not reset it or replay old migrations. Reconcile hosted migration history first, test the additive Nightstream migration in a disposable project, run RLS tests, back up according to the project plan, then apply the additive migration during an approved change window.

## LiveKit
Set up the existing approved LiveKit project only after confirming owner authorization to reuse it for Nightstream. Use the server-side token function; tokens expire after ten minutes and are room-scoped. Validate host/guest/viewer permissions and consent before production.

## Release checks
Run npm install, npm run typecheck, npm test, and npm run build. Then run database policy tests, provider webhook tests, end-to-end mobile/desktop tests and a real authorized LiveKit session against the deployed environment. Do not launch until all applicable acceptance gates pass.

## Incident response
Immediately end affected Nightstream rooms for credible imminent safety threats, preserve minimum necessary evidence under the approved retention policy, restrict access to case records, document actions in the audit table, and escalate to the designated safety/legal contact. Do not promise absolute protection against screen capture.
