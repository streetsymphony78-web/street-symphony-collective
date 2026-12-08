import { useCallback, useEffect, useState } from "react";
import { getSupabaseErrorMessage, supabase } from "@/lib/supabase";

export type AdminStatus = "checking" | "signed-out" | "admin" | "denied" | "unconfigured";

export function useAdminAuth() {
  const [status, setStatus] = useState<AdminStatus>("checking");

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setStatus("unconfigured");
      return;
    }
    let active = true;
    const apply = (session: { user: { app_metadata: Record<string, unknown> } } | null) => {
      if (!active) return;
      if (!session) setStatus("signed-out");
      else if (session.user.app_metadata["role"] === "admin") setStatus("admin");
      else setStatus("denied");
    };
    void client.auth.getSession().then(({ data }) => apply(data.session));
    const { data } = client.auth.onAuthStateChange((_event, session) => apply(session));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!supabase) return "Supabase is not configured.";
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    if (data.user?.app_metadata["role"] !== "admin") {
      await supabase.auth.signOut();
      setStatus("denied");
      return "This account does not have administrator access.";
    }
    setStatus("admin");
    return "";
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    setStatus("signed-out");
  };

  return { status, signIn, signOut, reset: () => setStatus("signed-out") };
}

/** Loads every row of a table for the admin lists (RLS lets admins see drafts). */
export function useAdminTable<T>(table: string, orderBy = "created_at", ascending = false) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!supabase) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from(table)
      .select("*")
      .order(orderBy, { ascending });
    if (queryError) setError(getSupabaseErrorMessage(queryError));
    else {
      setError("");
      setRows(data as T[]);
    }
    setLoading(false);
  }, [table, orderBy, ascending]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { rows, loading, error, reload };
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function listFromText(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function paragraphs(value: string) {
  return value
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export { getSupabaseErrorMessage };
