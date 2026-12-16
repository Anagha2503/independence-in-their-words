# Independence, in their words

A static research storytelling site and moderated community voice wall.

## Deployment

The complete website lives in `site/`. GitHub Actions publishes that directory to GitHub Pages on every push to `main` and supports manual runs. The Pages artifact includes the five-chapter research site, the community form JavaScript and CSS, the public Supabase client configuration, the source research JSON, and the admin dashboard at `/admin/`.

Database SQL is kept in `supabase-sql/`, outside the deployed website artifact. Only the `site/` directory is uploaded to Pages.

## Supabase

The site points to the existing Supabase project and uses only its public publishable key in browser code. Never place a service-role key, secret key, or password in this repository.

Migration 001 has already been run successfully on the live database. Do not run it again. Migration 002 only revokes the `anon` role's `SELECT` privilege on the legacy `respondent_type` column in `public.community_submissions`; it changes no rows and does not alter moderator access. Apply it after verifying the deployed site, because the community wall reads only `id`, `response_text`, `approved_at`, `font_style`, and `font_color` and no longer needs that legacy column.

`schema.sql` is for a brand-new project only. Do not use it on the existing database.

The admin dashboard requires an existing Supabase Auth user who is registered in `public.admins`. Public visitors cannot moderate submissions. Keep public Auth sign-ups disabled; do not create a new Supabase project or account to complete this deployment.