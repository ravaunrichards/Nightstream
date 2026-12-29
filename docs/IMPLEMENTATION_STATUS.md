# Nightstream implementation status

Last reviewed: 2026-12-29

## Implemented in source
- Standalone Nightstream frontend in this repository; separate from regular TIKORA LIVE and Nightream.
- Existing TIKORA Supabase Auth sign-in.
- Frontend access gate: non-admins are denied until the server returns a current trusted 18+ decision under the owner-approved global jurisdiction policy.
- Owner administrator access is based on the existing TIKORA tikora_admins.role = super_admin record. The owner bypasses the Nightstream age gate at all times; no duplicate admin allowlist is created.
- LIVE host room creation with explicit consent, LiveKit connection, camera/microphone controls, room end, viewer join, live chat, guest-stage requests, host approval, explicit guest consent and guest publisher controls.
- Host presence is rechecked before viewer/guest token issuance and connection; ended rooms reject further guest and participant actions.
- Discovery for public LIVE rooms and approved creators, including creator follow/unfollow.
- Private media upload/library with rights confirmation and moderation state.
- Creator application and profile editing.
- LIVE room chat entry point, plus real room-scoped chat inside broadcasts.
- Separate Nightstream profile and public/private visibility settings.
- Owner Admin Centre with report review, creator approval/suspension, media moderation, chat moderation, participant removal and room termination. Admin actions are server-authorized and audited.
- Responsive mobile navigation with whole-word horizontal labels.
- Render static-site Blueprint with SPA callback rewrite, security headers, immutable asset caching and auto-deploy disabled.
- Server-side Yoti age-assurance adapter in the companion TIKORA integration PR: hosted Doc Scan, 18+ threshold, passive liveness, AUTO document authenticity, signed RSA-PSS notifications, replay protection and fail-closed policy.
- Jamaica privacy and age-assurance release checklist.

## Backend source in companion TIKORA repository
- Canonical Nightstream migrations: 245_Nightstream_Core.sql, 246_Nightstream_Private_Media.sql, 247_Nightstream_Age_Assurance_Provider_Events.sql and 248_Nightstream_Creator_Follows.sql.
- Nightstream-specific RLS, age eligibility helpers, private media storage, creator follows, room/chat/report/audit tables.
- Five Nightstream Edge Functions: access resolver, owner admin moderation, age assurance, LiveKit token issuer and room control.
- Existing TIKORA shared Supabase Auth and LiveKit provider are reused; no second Auth or LiveKit project is created.
- The five functions are in the controlled production deploy allowlist.

Companion integration PR: https://github.com/ravaunrichards/Tikora/pull/726

## Verification
- Nightstream standalone frontend CI passes on the latest main commit, including member/admin workspaces, guest-stage consent, Yoti callback retry handling, Render SPA routing and static security headers.
- TIKORA integration CI is running against the refreshed release candidate. Earlier runs found and repaired test assertions and a Yoti variable redeclaration; final CI must pass before merge.
- Production Supabase currently has no Nightstream tables or Edge Functions deployed. Its migration history ends at 239.
- No Nightstream Render service is currently created or deployed.

## Release blockers
1. Owner must complete Yoti business onboarding/contracting, configure the production Age Verification service with an 18+ Doc Scan threshold, and supply YOTI_AGE_API_KEY and YOTI_AGE_SDK_ID as Supabase Edge Function secrets.
2. Jamaican privacy/legal review must approve the actual data flow, lawful basis, retention, cross-border processing, controller registration/DPO/DPIA obligations and incident process; only then may the jurisdiction policy secrets be enabled. The current adapter applies an owner-approved GLOBAL policy; it does not perform IP-based country detection.
3. The connected production migration history ends at 239. The canonical release hook applies every missing manifest migration, so deploying Nightstream 245–248 would also apply existing TIKORA PROMOTE migrations 240–244. Those unrelated financial/rewards migrations require explicit owner approval before the production release is merged or deployed.
4. The Render account currently has Tikora and Tikora_Backup projects but no Nightstream service. Owner must confirm the intended project/workspace for the Nightstream static site and provide the shared TIKORA frontend Supabase publishable configuration.
5. After these gates, merge the companion PR, apply migrations, deploy the five Edge Functions, create/deploy the Nightstream Render static site, configure provider secrets, and verify real owner/member, Yoti, LiveKit, chat, moderation and mobile workflows.

## Access safety
Until the provider and jurisdiction checks are live, every non-owner-administrator account remains blocked from every Nightstream section and data path. The existing TIKORA super_admin owner bypasses the age-assurance gate at all times. Administrator access does not waive participant consent, privacy, security or other legal obligations.
