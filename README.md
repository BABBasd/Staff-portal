# Staff Operations Portal — starter

This is a starter scaffold, not a finished or production-ready portal.

## Files
- `index.html`, `styles.css`, `app.js`: static front-end starter
- `config.js`: Supabase project URL and anon key placeholders
- `supabase/schema.sql`: initial database schema
- `supabase/functions/login-with-username/index.ts`: example server-side login function

## Setup overview
1. Create a Supabase project.
2. Review and run `supabase/schema.sql` in the Supabase SQL Editor.
3. Set the Supabase URL and anon key in `config.js`.
4. Deploy the Edge Function with the Supabase CLI and configure its secrets securely.
5. Test and harden authorization before entering real staff data.

Never put the Supabase service-role key in browser code. The approval workflow, rank-aware authorization, quota editing, and complete punishment management still need implementation and security review.
