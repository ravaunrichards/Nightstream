# Nightstream

Nightstream is a standalone livestreaming and creator platform, separate from regular TIKORA LIVE and Nightream.

## Access contract
- All non-administrator users require a current, trusted 18+ age-assurance result valid for their jurisdiction before any Nightstream route, API, media, room, chat, or realtime feature is available.
- Self-declared DOB and checkboxes are not proof. Unknown, expired, rejected, pending, or unverifiable results fail closed.
- The designated owner administrator receives unrestricted access to all Nightstream sections, tools, settings, and interface modes. Admin authority is resolved from the existing server-controlled TIKORA tikora_admins table using the super_admin role, never client metadata.
- Administrator interface access does not waive legal, identity, consent, rights, moderation, or incident-response obligations when participating in regulated workflows.
- Nightstream has its own rooms, data, chat, moderation, and LiveKit authorization. TIKORA LIVE and Nightream remain unchanged.

## Development
1. Copy .env.example to .env.
2. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the existing TIKORA Supabase project.
3. Run npm install and npm run dev.
4. Node.js 22.12 or newer is required.

The app reuses the existing TIKORA authentication session; it does not create a second identity.

## Backend
See docs/ARCHITECTURE.md, docs/OPERATIONS.md, and docs/ACCEPTANCE.md. The database migrations and Edge Functions are maintained in the canonical TIKORA repository, using the shared Supabase Auth and LiveKit provider configuration. Do not apply the migration to the hosted TIKORA database until migration-history reconciliation and isolated-database tests are complete.

## Current verified implementation boundary
The repository contains a runnable frontend shell, additive Nightstream schema, fail-closed access resolver, scoped LiveKit token issuer, CI checks, and operations documentation. It is not yet production-ready. Yoti age-assurance adapter and signed notification verification are implemented in source, but Yoti business onboarding/credentials and jurisdiction/legal approval are not configured. Database migration deployment, LiveKit secret configuration, complete moderation operations, and production hosting remain unverified. Payments remain disabled.

## Hosting
A Render static-site Blueprint is provided in render.yaml. Auto-deploy is disabled until the owner confirms the intended Render workspace and the existing TIKORA Supabase public URL and anon key are configured. No second Supabase project is required.

See [Age Assurance and Privacy](docs/AGE_ASSURANCE_AND_PRIVACY.md) for Yoti integration setup and the legal release gate.

See [Implementation Status](docs/IMPLEMENTATION_STATUS.md) for verified progress and remaining release gates.
