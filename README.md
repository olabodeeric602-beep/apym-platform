# APYM — Progressive Youths for Good Governance Forum

One React + TypeScript + Vite application and one deployment for both the public homepage and member portal.

## Run locally

```bash
npm install
npm run dev
```

## Connect the Supabase project

The local `.env` file is already configured for the Supabase project supplied by the owner. Keep it private and never commit it. The client supports `VITE_SUPABASE_PUBLISHABLE_KEY` and the older `VITE_SUPABASE_ANON_KEY` variable. A publishable key is intended for browser use; never put a database password or service-role/secret key in this file.

Set `VITE_API_URL` to the meeting API URL. For local development this is
`http://localhost:5000/api`.

## Run LiveKit meetings

The active meeting page uses LiveKit rooms inside APYM. It does not open an
external meeting link.

1. Create a LiveKit Cloud project or self-hosted LiveKit deployment.
2. In `server/server.env`, set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and
   `LIVEKIT_API_SECRET`. Never expose the API secret in the frontend `.env`.
3. Start the meeting API from the `server` folder with `npm run dev`.
4. Start the frontend with `npm run dev`.
5. An administrator schedules a meeting, starts it, and approved members join
   the in-app LiveKit room according to the selected access level.

The meeting API verifies the Supabase session and profile before issuing a
short-lived LiveKit access token. Keep `LIVEKIT_API_SECRET` on the server only.

## Create the backend

1. Open the Supabase project dashboard.
2. Select **SQL Editor** → **New query**.
3. Open `supabase/schema.sql` from this project, copy the complete contents and paste them into the SQL editor.
4. Click **Run** and inspect the results for errors.
5. In **Authentication → Providers**, enable Email. Configure the email/confirmation settings appropriate for your organization.
6. In **Authentication → URL Configuration**, add your local development URL (`http://localhost:5173`) and your final deployed URL to the allowed redirect URLs.
7. In **Table Editor**, confirm the tables and in **Storage**, confirm the three private buckets were created.

The SQL creates chapters, profiles, membership applications, position assignments, posts, likes, comments, groups, group membership, proposals, votes, proposal discussions, events, RSVPs, LiveKit meeting records, notifications, reports, audit logs, a new-user profile trigger, Row Level Security policies and private media buckets.

## Important governance and security setup

- Every new account is created with `membership_status = 'pending'` and `role = 'member'`. A user cannot grant themselves an admin role through registration or profile editing.
- A trusted APYM administrator must review membership applications and approve members. Initial administrator promotion must be done deliberately by a trusted project owner in the Supabase SQL editor after verifying that person's identity. Do not make the first registrant an administrator automatically.
- The SQL policies protect member-only content, applications, admin operations, leadership meeting links and private media. Review these policies with APYM leadership before real member data is entered.
- Collect personal information such as birthday, marital status and photos only when necessary, explain its purpose, and do not expose it in public member listings.
- Live video calls are not hosted by Supabase. The meetings table stores authorized meeting links; use a suitable meeting provider and do not publish private meeting links publicly.
- Birthday-wide notifications, email delivery, realtime subscriptions, moderation workflows and server-side scheduled jobs need a trusted server/Edge Function or scheduled service. They are not automatically delivered merely because the tables exist.

## Current application status

This is the complete database foundation and a connected frontend scaffold, not a claim that every portal screen has already been converted from local demo interactions into production database operations. Feed persistence, application review UI, admin management UI, file upload flows, birthday notification jobs, email delivery and live meeting integrations still need to be connected and tested against the real project. The organization's final rank/office permissions also need leadership approval before being enforced.

## Deployment

Deploy this single Vite project to one hosting project. Configure the same environment variables in the host and add the deployed domain to Supabase Auth redirect URLs. Configure SPA fallback to `index.html` for routes such as `/app/feed`.

## Content review before launch

Have APYM leadership verify the official name, titles, chapter list, public contact details, membership eligibility, consent for supplied photographs, privacy policy, moderation rules and governance/voting procedures. Do not present demo metrics as real statistics.
