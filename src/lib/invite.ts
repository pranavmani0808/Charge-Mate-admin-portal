import { createClient } from "@supabase/supabase-js";

/**
 * Creates an account by emailing its sign-in link. A client of its own, so the admin stays
 * signed in. Only the person who opens the email can use the account.
 */
export async function invite(email: string, redirectTo: string) {
  const client = createClient(
    import.meta.env["VITE_SUPABASE_URL"],
    import.meta.env["VITE_SUPABASE_ANON_KEY"],
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "cm-invite",
      },
    },
  );
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo },
  });
  if (!error) return;
  throw new Error(
    /not authorized|rate limit|sending|smtp/i.test(error.message)
      ? `The email could not be sent (${error.message}). ChargeMate needs its own email service before it can add other people.`
      : error.message,
  );
}
