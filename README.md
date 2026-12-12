# Blendday Essentials

Static JavaScript storefront connected to Supabase Auth, Postgres and Storage.
Checkout is in test mode. Payment collection and fulfilment are not connected.

## Cloudflare Pages from Git

- Production branch: main
- Build command: node scripts/build-cloudflare.mjs
- Output directory: dist
- Production build variables: SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY
- Use only the browser-safe Supabase publishable key. Never add a service-role key.

This storefront expects the existing Blendday database and policies. The private
supplier inventory, admin identity, initial SQL, and original hosting metadata
are intentionally not part of the public repository. Do not initialize a new
database from this public copy.
