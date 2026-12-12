import { writeFile } from 'node:fs/promises';

const url = process.env.SUPABASE_URL?.trim();
const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) {
  throw new Error('Set SUPABASE_URL to the Supabase project HTTPS URL.');
}
if (!key || !/^sb_publishable_[\w-]+$/.test(key)) {
  throw new Error('Set SUPABASE_PUBLISHABLE_KEY to a browser-safe publishable key, not a service key.');
}
await writeFile(new URL('../dist/config.js', import.meta.url),
  'const url = '+JSON.stringify(url.replace(/\/$/,''))+';\nconst key = '+JSON.stringify(key)+';\n');
