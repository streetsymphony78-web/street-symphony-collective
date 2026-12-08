import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { fieldClass, labelClass, Notice, primaryButton } from "@/components/admin/ui";
import { updatePassword, useMember } from "@/lib/member";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Reset password — Street Symphony" }, { name: "robots", content: "noindex" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { member, loading } = useMember();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    setPending(true);
    const result = await updatePassword(password);
    setPending(false);
    if (result) setError(result);
    else void navigate({ to: "/account" });
  };

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center px-4 py-16">
      <section className="w-full rounded-2xl border border-border bg-background p-6 sm:p-8">
        <h1 className="headline text-3xl">Choose a new password</h1>
        {loading ? (
          <p className="mt-4 text-sm text-muted-foreground">Checking your reset link…</p>
        ) : !member ? (
          <p className="mt-4 text-sm text-muted-foreground">
            This reset link has expired or is invalid. <Link to="/auth" className="font-semibold text-primary">Go to login</Link> and use “Forgot password” again.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <Notice error={error} />
            <label className={labelClass}>
              New password
              <input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={fieldClass} />
            </label>
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? "Saving…" : "Save password"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
