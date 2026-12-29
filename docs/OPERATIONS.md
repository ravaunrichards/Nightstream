# Operations and release runbook

## Required server-side secrets
The Nightstream Edge Functions are deployed from the existing TIKORA Supabase project and reuse its SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET configuration through TIKORA's shared LiveKit provider helper. Do not create a second set of credentials or a second Supabase project. Never put service-role or LiveKit credentials in Vite variables, source control, browser storage, logs, or client bundles.

## Owner administrator
Nightstream reads the existing TIKORA public.tikora_admins record with role super_admin. Do not create a second admin allowlist or alter the TIKORA administrator record as part of Nightstream deployment. Verify the owner and a normal account through the Nightstream access function.

## Age assurance
The canonical TIKORA repository contains the Yoti Age Verification Service adapter. Configure YOTI_AGE_API_KEY, YOTI_AGE_SDK_ID, and NIGHTSTREAM_APP_URL as Supabase Edge Function secrets. The adapter uses an 18+ Doc Scan threshold, AUTO document authenticity, passive liveness, signed RSA-PSS notifications, server-side result retrieval, and replay protection. Configure NIGHTSTREAM_JURISDICTION_POLICY_APPROVED=true and NIGHTSTREAM_ALLOWED_JURISDICTIONS=GLOBAL only after the provider contract and Jamaican/global legal review are complete. This is an owner-approved global policy, not an IP-based geolocation check. Until those secrets and approvals are configured, ordinary accounts remain locked; the existing TIKORA super_admin owner remains admitted.

## Database rollout
The existing TIKORA Supabase project has an established migration history. Do not reset it or replay old migrations. Reconcile hosted migration history first, test the additive Nightstream migration in a disposable project, run RLS tests, back up according to the project plan, then apply the additive migration during an approved change window.

## LiveKit
Set up the existing approved LiveKit project only after confirming owner authorization to reuse it for Nightstream. Use the server-side token function; tokens expire after ten minutes and are room-scoped. Validate host/guest/viewer permissions and consent before production.

## Release checks
Run npm install, npm run typecheck, npm test, and npm run build. Then run database policy tests, provider webhook tests, end-to-end mobile/desktop tests and a real authorized LiveKit session against the deployed environment. Do not launch until all applicable acceptance gates pass.

## Incident response
Immediately end affected Nightstream rooms for credible imminent safety threats, preserve minimum necessary evidence under the approved retention policy, restrict access to case records, document actions in the audit table, and escalate to the designated safety/legal contact. Do not promise absolute protection against screen capture.

## Render frontend service
The Render Blueprint is defined in render.yaml for a static site named nightstream-web. It is intentionally configured with autoDeploy disabled. The workspace owner must confirm the intended Render workspace, then provide the existing TIKORA Supabase URL and anon key as build-time environment variables. No service is created by this repository commit alone.
