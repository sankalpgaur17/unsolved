# Unsolved

A browser-based community for discovering problems, discussing them and connecting privately with solution providers. Early development build.

## Run locally

Use Node.js 24. Run `npm ci`, then `npm start`. Open http://localhost:3000. Set PORT to change the port. SQLite stores a small community snapshot in community.db (override with DB). Use one process only.

Without SMTP_URL the app runs in shared demo mode. Anyone can switch between six sample accounts. Never use real contact information in demo mode or expose it as a public service. Try posting as Alex, requesting a connection as Maya in another browser, then refreshing Alex’s page and accepting under Connections.

## Email configuration

Set SMTP_URL and MAIL_FROM in the server environment to enable Nodemailer OTP sign-in and optional connection alerts. Set ADMIN_EMAIL to the verified moderator address for report review. Start with a fresh database when switching modes. Do not commit secrets. Sample problems and activity totals are illustrative.

## Tests

Run `npm test` with Chromium at /usr/bin/chromium. Uses an isolated in-memory database on port 3001.

## Scope

Pre-release prototype. Reload to refresh other members’ activity. Before production, replace sample data, normalize storage, add abuse controls, audit privacy and accessibility, verify email delivery and configure TLS and backups. Attachments, custom profile photos, public badge displays and advanced search ranking remain open.

Icons by Lucide, DM Sans and Lora via Fontsource, sample avatars via Pravatar. Fonts and icons are copied from installed packages during setup.
