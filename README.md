# Independence, in their words

A static research storytelling site and a moderated community voice wall.

## GitHub Pages

This repository is served from its root using GitHub Pages. The public site is `/`; the private moderation interface is `/admin/` and requires an existing Supabase admin login. Pages hosting does not protect the admin HTML itself, so do not put credentials or secrets in it.

## Supabase setup

The HTML contains the Supabase project URL and public publishable key. These are intended for browser use; never replace the publishable key with a `service_role` or secret key.

For the existing project, run `supabase-sql/migration_001_community_form.sql` in the Supabase SQL editor. After the updated site is deployed, run `supabase-sql/migration_002_lock_legacy_column.sql`. Do not run `schema.sql`; it is for a brand-new database.

The SQL migration preserves existing submissions and limits public reads to approved responses and the display fields. The demographic answers remain private. Disable public sign-ups in Supabase Auth and make sure the owner account exists before inserting that account's UUID into `public.admins`.

To register the admin user after the account exists:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'your-admin-email@example.com'
on conflict do nothing;
```

Only use that email if it is the email on the existing Supabase Auth user. Do not add passwords or secret keys to this repository.

