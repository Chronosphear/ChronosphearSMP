# ChronosphearSMP Admin Announcements Setup

This adds a secure admin portal to the GitHub Pages site. GitHub Pages remains the public website; Supabase stores announcements and verifies admin access.

## 1. Create a Supabase project
Create a project at https://supabase.com/ and open its project dashboard.

## 2. Create the database tables
Open **SQL Editor**, create a new query, paste all of `supabase/schema.sql`, and run it.

## 3. Deploy the Edge Function
Install the Supabase CLI, sign in, and link your project:
```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy admin-api
```
The function source is at `supabase/functions/admin-api/index.ts`.

## 4. Add server-side secrets
In the Supabase project, open **Edge Functions → Secrets** (or use the CLI):
```sh
supabase secrets set ADMIN_PASSWORD='SET_YOUR_PRIVATE_ADMIN_CODE'
supabase secrets set SUPABASE_SERVICE_ROLE_KEY='YOUR_SERVICE_ROLE_KEY'
```
Use the admin code you chose in the private secret setting. Do not commit it to GitHub, put it in HTML/JavaScript, or share the service-role key. Supabase provides `SUPABASE_URL` to Edge Functions.

## 5. Configure the two website pages
In `admin.html` and `news.html`, replace:
- `YOUR_SUPABASE_PROJECT_URL` with the Project URL from **Project Settings → API**.
- `YOUR_SUPABASE_ANON_KEY` with the publishable/anon key from **Project Settings → API**.

The anon key is designed for browser use; the service-role key is not.

## 6. Test
1. Open `admin.html` and sign in.
2. Publish a test announcement.
3. Open `news.html` in another tab and confirm the post appears.
4. Test editing, draft saving, deletion, and logout.

The admin session expires after 8 hours. Public visitors can only read published announcements. All create, edit, and delete operations are handled by the Edge Function.
