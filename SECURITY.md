# Security Policy

## Reporting a vulnerability

If you find a security issue in Downforce — for example in authentication,
the Supabase schema/RLS policies, or the update checker — please report it
privately instead of opening a public issue with exploit details.

Use GitHub's private vulnerability reporting for this repository if it is
available (Security tab → Report a vulnerability). If it is not available,
open a minimal issue saying you have a security report and wait for the
maintainer to contact you; do not include secrets, tokens or personal data
in the issue.

Please include:

- What the issue is and where it lives (file, screen or endpoint).
- Steps to reproduce, with test accounts only.
- The impact you believe it has.

## Scope notes

- The Supabase anon key is a public client key by design; access control is
  enforced by Row Level Security. Reports that only restate "the anon key is
  visible" are not vulnerabilities — reports that bypass RLS are.
- Never commit real credentials. Local configuration belongs in `.env`
  (git-ignored), CI configuration in GitHub Actions secrets.
