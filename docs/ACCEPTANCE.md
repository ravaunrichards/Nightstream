# Nightstream acceptance and release gates

This document is the testable acceptance contract for the standalone Nightstream product. A requirement is not complete merely because a route or screen exists.

## Product separation
- [ ] Standalone Nightstream deployment and repository; no alias or rename of TIKORA LIVE or Nightream.
- [ ] Independent Nightstream navigation, discover, video library, creator directory/profiles, LIVE, chat/messaging, settings, moderation, and admin areas.
- [ ] Existing TIKORA LIVE behavior and Nightream behavior remain unchanged.
- [ ] Shared TIKORA identity/infrastructure is used only through approved, server-mediated integration; Nightstream data and authorization remain isolated.

## Global age and owner access
- [ ] Every non-admin route, API, media request, chat operation, room join, and real-time subscription requires a current server-verified 18+ eligibility decision.
- [ ] A client-side DOB, age checkbox, URL parameter, user metadata field, or locally cached flag cannot grant access.
- [ ] Unknown, missing, expired, rejected, or unverifiable age decisions deny access.
- [ ] Age-assurance provider callback/signature, freshness, replay protection, and jurisdiction rules are verified server-side.
- [ ] Owner administrator is resolved from a server-controlled allowlist/role mapping; client-provided role claims are ignored.
- [ ] Owner administrator can access every Nightstream section and administrative interface mode at all times.
- [ ] Admin interface access does not bypass performer/guest identity verification, consent, rights, moderation, audit, or applicable legal controls.
- [ ] Non-admin users cannot access admin-only routes, records, APIs, or controls by direct request.

## Creator, video, and social capabilities
- [ ] Creator onboarding, profile editing, discovery, follow/subscription relationships, privacy controls, block/report, and account lifecycle work end to end.
- [ ] Video upload, validation, processing, private storage, playback, deletion, reporting, rights metadata, and signed access work end to end.
- [ ] Chat and messaging enforce participant eligibility, block/mute, moderation, rate limits, retention, and access rules server-side.
- [ ] No copyrighted or third-party reference media is republished without documented rights.

## Nightstream LIVE
- [ ] Create, schedule, initialize, publish, discover, join, leave, end, and recover room lifecycle is server-authoritative.
- [ ] Only an eligible authorized host receives publisher permissions.
- [ ] Guest invitations require explicit host approval and eligible guest status.
- [ ] Viewer, guest, host, and moderator permissions are distinct and enforced by the server.
- [ ] Comments/chat, audience restrictions, mute/remove/ban, reporting, emergency stop, and audit events are enforced server-side.
- [ ] Nightstream room identifiers and policies cannot be used to join regular TIKORA LIVE or vice versa.
- [ ] LiveKit tokens are short-lived, scoped to one Nightstream room and minimum required permissions; secrets remain server-side.
- [ ] A room is discoverable only after successful publisher connection and authoritative live-state transition.

## Data, infrastructure, and operations
- [ ] Versioned, ordered migrations; indexes, foreign keys, constraints, RLS, storage policies, and integrity tests.
- [ ] Private media storage and expiring signed delivery; no public bucket for private creator media.
- [ ] Structured audit trail for admin access, age decisions, moderation actions, room lifecycle, and sensitive changes.
- [ ] Secrets are configured only in the appropriate server-side environment.
- [ ] Logging, health checks, error handling, monitoring, backup/recovery, and incident procedures are documented and verified.
- [ ] Payment/monetization remains disabled until written approval from each relevant provider for the precise business model.

## Quality and release
- [ ] Install, lint, typecheck, unit, integration, migration-policy, and production build checks pass.
- [ ] End-to-end tests cover eligible member, underage member, unknown age, expired age result, owner admin, non-admin escalation attempt, host, guest, viewer, moderator, blocked user, and room shutdown.
- [ ] Mobile and desktop navigation uses horizontal whole-word labels; labels never render as vertically stacked letters.
- [ ] Production deployment and live service health are verified against the deployed commit.
- [ ] No unresolved critical/high security finding or known release-blocking defect.
- [ ] Operations, privacy, moderation, incident response, deployment, and recovery documentation match the deployed system.

## Release decision
Nightstream is not production-ready until every applicable item above has evidence and the age-assurance, jurisdiction, moderation, identity/consent, and infrastructure dependencies are operational. A documentation-only commit or successful static build is not a launch approval.


## Age assurance and privacy gate
- [ ] Trusted provider configured for an 18+ threshold.
- [ ] Signed webhook, replay protection, idempotency, expiry and revocation tested.
- [ ] Allowed jurisdiction decision uses trusted evidence.
- [ ] Local data-protection review, controller registration/DPO assessment, retention and cross-border transfer review complete.
- [ ] Non-admin users remain blocked until a current approved decision exists.
