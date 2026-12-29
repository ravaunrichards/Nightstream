# Nightstream

Nightstream is a standalone livestreaming and creator platform. It is a separate product from both regular TIKORA LIVE and Nightream. It must not be implemented by renaming, embedding, or exposing the existing TIKORA LIVE feature.

## Non-negotiable product boundaries

- Nightstream has its own product identity, routes, creator experience, discovery, video library, live rooms, chats, moderation workflows, and administration.
- The existing TIKORA LIVE experience remains unchanged.
- Nightream remains a separate product with its own scope and safety policy.
- Where approved, Nightstream may reuse TIKORA's identity provider, Supabase project, and LiveKit project through isolated Nightstream records, rooms, server-issued credentials, and policies. Never expose provider secrets in the browser.
- No second user identity is created merely because Nightstream is a separate product.

## Access policy

- Every non-administrator account must satisfy an 18+ eligibility requirement to access any Nightstream surface or capability: entry, discovery, videos, creators, profiles, LIVE, rooms, chat, messaging, and settings.
- A self-declared date of birth or Yes/No prompt is not proof of age. Member access remains denied until a trusted age-assurance result is verified server-side and is valid for the user's jurisdiction.
- The designated owner administrator has unrestricted access to all Nightstream sections, tools, settings, and interface modes at all times. This exception is granted only to the authenticated owner identity/role resolved from trusted server-side authorization; never trust a client-supplied role, email, or metadata claim.
- Administrator access to the interface does not waive legal obligations, performer/guest identity checks, consent, content rights, incident handling, or other operational safety controls when the administrator participates in or operates a regulated workflow.
- Unknown, expired, rejected, or unverifiable member eligibility results fail closed.

## Live product principles

Nightstream LIVE must provide independently authorized rooms, creator broadcast controls, host/guest invitations and approvals, participant permissions, audience controls, chat, moderation, reporting, emergency room termination, and auditable room lifecycle transitions. LiveKit access must be issued only by a server after authenticating the caller and checking Nightstream-specific room membership and eligibility. A room must not become discoverable until its host has successfully connected and the server/database confirms the live state.

## Security and privacy

- Enforce access in backend handlers and database row-level security, not only in route guards.
- Keep age-assurance evidence and identity documents out of public application tables and object storage.
- Store the minimum verification status/reference metadata needed for authorization.
- Keep private media in private storage and deliver it through short-lived, authorized access.
- Separate Nightstream room names, records, membership, chat, media, moderation, and audit data from regular TIKORA LIVE.
- Do not enable payments or monetization until the relevant provider has approved the exact Nightstream business model in writing.
- Do not place secrets, real credentials, or personal data in source control.

## Repository status

This repository was empty at project start. This first commit establishes the product boundary and security contract only. It is not a production implementation and must not be represented as deployed or launch-ready. The production build requires the application, migrations, server-side authorization functions, provider configuration, tests, and verified deployment described by the acceptance requirements in `docs/ACCEPTANCE.md`.

## Local development

The application setup instructions will be added with the first runnable application implementation. Never add production credentials to `.env.example`.
