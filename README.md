# ChargeMate admin portal

Approve station owners and see stations, accounts, prices and bookings. Only accounts listed as admin in the database can see anything.

- Driver app: https://github.com/pranavmani0808/Charge-Mate
- Station owner portal: https://github.com/pranavmani0808/CHARGE-MATE-OWNER

All three apps use one Supabase project. **Database changes live only in the driver repo**
(`supabase/migrations`), so there is one history. The station list (`src/lib/*.json`,
`demo-data.ts`) is a copy from there; copy it again when stations change.

## Run

    npm ci
    cp .env.example .env   # fill in the two Supabase values
    npm run dev

## Put it online

1. Import this repository in Vercel.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, the same values as the driver app.
3. In Supabase, Authentication, URL Configuration, add `https://<this-app-address>/**` to the
   redirect URLs. Without it the emailed sign-in link opens the driver app.
