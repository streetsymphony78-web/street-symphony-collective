import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useState, type FormEvent } from "react";

import { fieldClass, labelClass } from "@/components/admin/ui";
import { useAdminAuth } from "@/lib/admin";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration — Street Symphony" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

const sections = [
  { to: "/admin", label: "Overview", exact: true },
  { to: "/admin/applications", label: "Applications" },
  { to: "/admin/enquiries", label: "Enquiries" },
  { to: "/admin/submissions", label: "Submissions" },
  { to: "/admin/artists", label: "Artists" },
  { to: "/admin/events", label: "Events" },
  { to: "/admin/stories", label: "Stories" },
  { to: "/admin/partners", label: "Partners" },
  { to: "/admin/bookers", label: "Bookers" },
] as const;

function AdminLayout() {
  const { status, signIn, signOut, reset } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (status === "checking") return <Message>Checking administrator access…</Message>;
  if (status === "unconfigured") return <Message>Supabase is not configured for this environment.</Message>;

  if (status !== "admin") {
    const handleLogin = async (event: FormEvent) => {
      event.preventDefault();
      setError("");
      setPending(true);
      setError(await signIn(email, password));
      setPending(false);
    };

    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 py-14 sm:px-6">
        <section className="w-full rounded-2xl border border-border bg-background p-6 shadow-sm sm:p-8">
          <p className="eyebrow text-center">Restricted access</p>
          <h1 className="headline mt-2 text-center text-3xl">Administrator sign in</h1>
          {status === "denied" ? (
            <>
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                This account is not an administrator. Use an approved admin account.
              </p>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  reset();
                }}
                className="mt-5 w-full rounded-full border border-border px-4 py-2.5 text-sm font-semibold"
              >
                Use another account
              </button>
            </>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              {error ? <p className="text-sm text-red-700">{error}</p> : null}
              <label className={labelClass}>
                Email
                <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
              </label>
              <label className={labelClass}>
                Password
                <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={fieldClass} />
              </label>
              <button
                type="submit"
                disabled={pending}
                className="w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {pending ? "Signing in…" : "Sign in"}
              </button>
            </form>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Admin sections" className="flex flex-wrap gap-1.5">
          {sections.map((section) => (
            <Link
              key={section.to}
              to={section.to}
              activeOptions={{ exact: "exact" in section }}
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-accent"
              activeProps={{ className: "!border-primary !bg-primary !text-primary-foreground hover:!bg-primary" }}
            >
              {section.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-accent"
        >
          <LogOut className="h-4 w-4" aria-hidden /> Sign out
        </button>
      </div>
      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}

function Message({ children }: { children: string }) {
  return <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 text-center text-muted-foreground">{children}</div>;
}
