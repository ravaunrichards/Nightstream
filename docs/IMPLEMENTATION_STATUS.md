# Nightstream implementation status

Last reviewed: 2026-12-29

## Implemented in source
- Standalone Nightstream frontend in this repository; separate from TIKORA LIVE and Nightream.
- Existing TIKORA Supabase Auth sign-in.
- Frontend access gate: non-admins are denied until server returns a current 18+ decision approved for the jurisdiction.
- Owner administrator visibility is based on the existing TIKORA `tikora_admins.role = 'super_admin'` record. No duplicate admin allowlist is created.
- LIVE host room creation with explicit consent, LiveKit connection, camera/microphone controls, room end, viewer join, live chat, guest-stage requests, host approval, guest consent and guest publisher controls.
- Responsive mobile navigation with whole-word horizontal labels.
- Render static-site Blueprint with auto-deploy disabled.
- Server-side Yoti age-assurance adapter with hosted Doc Scan sessions, signed RSA-PSS notification verification, replay protection, and jurisdiction fail-closed behavior.
- Jamaica privacy and age-assurance release checklist.

## Backend source in companion TIKORA repository
- Canonical migrations: `245_Nightstream_Core.sql` and `246_Nightstream_Private_Media.sql`.
- Nightstream-specific RLS, age eligibility helper functions, private media storage, room/chat/report/audit tables.
- Nightstream access resolver, LiveKit token issuer and room-control Edge Functions.
- Existing TIKORA shared LiveKit provider helper is reused.
- The three functions are in the controlled production deploy allowlist.

Companion integration PR: https://github.com/ravaunrichards/Tikora/pull/722

## Verification
- Nightstream main branch CI: PASS (frontend type-check, policy tests, production build).
- TIKORA integration CI: pending final run for the latest integration branch head. Earlier disposable Supabase migration run reached and passed the Nightstream migration application stage before the latest deploy-manifest additions; final full run is still required.
- No production migration or Edge Function deployment is claimed.
- No Render Nightstream service is currently created or deployed.

## Release blockers
1. Owner must complete Yoti business onboarding/contracting, configure the production Age Verification service with an 18+ Doc Scan threshold, and supply the Yoti API key and SDK ID. The adapter is implemented but cannot verify real users until those credentials are configured.
2. Jamaican privacy/legal review must approve the actual data flow, lawful basis, retention, cross-border processing, controller registration/DPO/DPIA obligations and incident process; only then may the jurisdiction policy secrets be enabled.
3. Owner must confirm that the existing Render workspace named `My Workspace` is the intended workspace for `nightstream-web`. The Blueprint is present but auto-deploy is disabled.
4. After those gates, apply the canonical TIKORA migrations, deploy the allowlisted functions, deploy the Render frontend, and verify real owner/non-admin, Yoti, LiveKit and chat workflows in production.

## Access safety
Until the provider and jurisdiction checks are live, every non-owner-administrator account remains blocked. The existing TIKORA super_admin account is designed to bypass the age-assurance gate without depending on age-provider availability. This does not waive participant consent, privacy, security or other legal obligations.
