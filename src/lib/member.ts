import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import { getSupabaseErrorMessage, supabase } from "@/lib/supabase";

export type AccountType = "artist" | "booker";

export type Member = {
  id: string;
  email: string;
  name: string;
  accountType: AccountType;
  isAdmin: boolean;
};

function toMember(user: User): Member {
  const meta = user.user_metadata ?? {};
  const email = user.email ?? "";
  return {
    id: user.id,
    email,
    name: typeof meta["full_name"] === "string" && meta["full_name"] ? meta["full_name"] : email.split("@")[0] ?? "",
    // account_type is user-editable metadata: it only tailors the UI, never grants access.
    accountType: meta["account_type"] === "artist" ? "artist" : "booker",
    isAdmin: user.app_metadata?.["role"] === "admin",
  };
}

/** Current signed-in member. `loading` is true until the first session check finishes. */
export function useMember() {
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }
    let active = true;
    void client.auth.getSession().then(({ data }) => {
      if (!active) return;
      setMember(data.session ? toMember(data.session.user) : null);
      setLoading(false);
    });
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setMember(session ? toMember(session.user) : null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return { member, loading, configured: Boolean(supabase) };
}

const NOT_CONFIGURED = "Supabase is not configured for this environment.";

export async function memberSignIn(email: string, password: string) {
  if (!supabase) return NOT_CONFIGURED;
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  return error ? error.message : "";
}

/** Returns an error message, or "" on success. `needsConfirmation` is true when an email link must be clicked first. */
export async function memberSignUp(input: { name: string; email: string; password: string; accountType: AccountType }) {
  if (!supabase) return { error: NOT_CONFIGURED, needsConfirmation: false };
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/account`,
      data: { full_name: input.name.trim(), account_type: input.accountType },
    },
  });
  if (error) return { error: error.message, needsConfirmation: false };
  return { error: "", needsConfirmation: !data.session };
}

export async function memberSignOut() {
  await supabase?.auth.signOut();
}

export async function sendPasswordReset(email: string) {
  if (!supabase) return NOT_CONFIGURED;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  return error ? error.message : "";
}

export async function updatePassword(password: string) {
  if (!supabase) return NOT_CONFIGURED;
  const { error } = await supabase.auth.updateUser({ password });
  return error ? error.message : "";
}

export { getSupabaseErrorMessage };
