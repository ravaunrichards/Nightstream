# Nightstream architecture

## Product boundaries
Nightstream is a separate creator and livestreaming product. It does not rename, embed, or modify TIKORA LIVE or Nightream. Its data objects, LiveKit room namespace, Edge Functions, access decisions, moderation and audit events are Nightstream-specific.

## Identity and infrastructure
The browser signs in through the existing TIKORA Supabase project so the same authenticated session can be reused. Nightstream uses no second password store. Provider secrets remain in Supabase Edge Function secrets. Nightstream LiveKit rooms use the ns- room-key namespace and tokens are issued by the server only.

## Access decision
The Nightstream access Edge Function authenticates the bearer token using auth.getUser(). It checks the authenticated user ID against the existing TIKORA tikora_admins super_admin role using a service-role client. Owner admins can open all Nightstream application sections. Other accounts require a current verified age-assurance record, an allowed jurisdiction, a verified timestamp not in the future, and an expiry in the future. Missing, expired, rejected, pending, and provider-unavailable states fail closed.

The owner administrator is inherited from the existing TIKORA super_admin assignment; no duplicate Nightstream admin allowlist or manual UUID provisioning is created. Never infer admin status from email, user-editable metadata, URL parameters, or browser state.

## Live authorization
The Nightstream LiveKit token Edge Function authenticates the caller, checks admin/age status, verifies a Nightstream room and approved participant membership, validates host identity and guest consent, and issues a ten-minute token scoped to the single Nightstream room. A user cannot select a room name or grant publisher permissions from the browser.

## Canonical backend source
The Nightstream Edge Functions are maintained in the canonical TIKORA Supabase repository and reuse its existing shared LiveKit provider helper and secrets. This avoids duplicate provider configuration and keeps Nightstream's rooms isolated at the application/data level.

## Canonical migrations
Nightstream schema changes are maintained in the canonical TIKORA migration manifest (sequences 240 and 241) because the application reuses the existing TIKORA Supabase project. The standalone Nightstream repository disables direct database migration execution to prevent duplicate or out-of-order history.

## Data protection
The canonical migration enables row-level security (RLS) on all Nightstream application tables. Age-assurance and administrator grants are service-role write-only. Verification provider evidence and identity documents are not stored in public application tables. Private media uses object keys; production bucket and signed-delivery configuration must be completed before upload/playback is enabled.

## External integration gates
- Yoti's server-side age-assurance adapter and signed callback verifier are implemented. Yoti onboarding credentials and jurisdiction-policy approval are not configured; ordinary member access therefore remains locked. The current policy is global owner approval, not IP-based geolocation.
- The existing TIKORA super_admin role is the owner-administrator source of truth.
- TIKORA Supabase migration deployment requires migration-history reconciliation and a disposable test environment.
- LiveKit server secrets and Render service/domain configuration are not provisioned here.
- Monetization remains disabled until written provider approval for the exact Nightstream business model.
