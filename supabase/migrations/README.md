# Canonical Nightstream migrations

Nightstream database migrations are maintained in the TIKORA repository because Nightstream reuses the existing TIKORA Supabase project and Auth identity. The canonical migrations are:

- ravaunrichards/Tikora: supabase/migrations/240_Nightstream_Core.sql
- ravaunrichards/Tikora: supabase/migrations/241_Nightstream_Private_Media.sql

They are registered in supabase/migration-manifest.json and materialized through the TIKORA migration tooling. This repository deliberately disables Supabase CLI database migrations. Do not create a second Supabase project, replay TIKORA migration history, or apply duplicate copies from this repository.

Nightstream Edge Function source is also maintained in ravaunrichards/Tikora under supabase/functions/nightstream-* and uses the shared _shared/livekit.ts provider helper.
