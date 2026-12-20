# Unsolved

A browser-based community for discovering problems, discussing them and connecting privately with solution providers. Early development build.

## Run locally

Use Node.js 24. Run `npm ci`, then `npm start`. Open http://localhost:3000. Set PORT to change the port. SQLite stores a small community snapshot in community.db (override with DB). Use one process only.

With DEMO_MODE=1 the app runs in shared demo mode. Anyone can switch between six sample accounts. Never use real contact information in demo mode or expose it as a public service. Try posting as Alex, requesting a connection as Maya in another browser, then refreshing Alex’s page and accepting under Connections.

## Email configuration

By default Supabase Auth sends and verifies six-digit email codes. The bundled publishable key and URL can be overridden with SUPABASE_PUBLISHABLE_KEY and SUPABASE_URL. Use OTP templates for both signup and magic links. The verified user creates their own Supabase profiles row using RLS. Only initial profile setup and authentication use Supabase. Subsequent edits, community data and independent 30-day app sessions (one hour in tab storage when cookies are blocked) remain local in SQLite. Supabase account revocation does not terminate local sessions. Set SMTP_URL and MAIL_FROM separately for optional connection alerts. Set ADMIN_EMAIL to the verified moderator address for report review. Start with a fresh database when switching modes. Do not commit secrets. Sample problems and activity totals are illustrative.

## Tests

Run `npm test` with Chromium at /usr/bin/chromium. Uses an isolated in-memory database on ports 3001 and 3019 with simulated Supabase responses.

## Scope

Pre-release prototype. Reload to refresh other members’ activity. Before production, replace sample data, normalize storage, add abuse controls, audit privacy and accessibility, verify email delivery and configure TLS and backups. Attachments, custom profile photos, public badge displays and advanced search ranking remain open.

Icons by Lucide, DM Sans and Lora via Fontsource, sample avatars via Pravatar. Fonts and icons are copied from installed packages during setup.
