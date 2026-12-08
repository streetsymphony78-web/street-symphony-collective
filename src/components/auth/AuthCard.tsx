import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { memberSignIn, memberSignUp, sendPasswordReset, type AccountType } from "@/lib/member";

type AuthCardProps = {
  mode: "login" | "signup";
  redirect?: string | undefined;
};

const inputClass =
  "w-full rounded-2xl border border-input bg-cream px-4 py-3 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary focus:outline-none";

function safeRedirect(path?: string) {
  return path && path.startsWith("/") && !path.startsWith("//") ? path : "/account";
}

export function AuthCard({ mode, redirect }: AuthCardProps) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [accountType, setAccountType] = useState<AccountType>("artist");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const isSignup = mode === "signup";
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);

    if (isSignup) {
      if (form.password.length < 8) {
        setError("Password must be at least 8 characters.");
        setPending(false);
        return;
      }
      const result = await memberSignUp({ ...form, accountType });
      if (result.error) setError(result.error);
      else if (result.needsConfirmation) setMessage(`We've sent a confirmation link to ${form.email}. Open it to activate your account, then log in.`);
      else void navigate({ to: safeRedirect(redirect) });
    } else {
      const result = await memberSignIn(form.email, form.password);
      if (result) setError(result);
      else void navigate({ to: safeRedirect(redirect) });
    }
    setPending(false);
  };

  const handleForgot = async () => {
    setError("");
    setMessage("");
    if (!form.email) {
      setError("Enter your email above first, then click “Forgot password”.");
      return;
    }
    const result = await sendPasswordReset(form.email);
    if (result) setError(result);
    else setMessage(`If an account exists for ${form.email}, a password reset link is on its way.`);
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl items-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="w-full rounded-[28px] border border-border bg-background p-6 shadow-[0_18px_50px_-22px_rgba(42,33,29,0.24)] sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <p className="eyebrow mb-2 text-center">{isSignup ? "Join Street Symphony" : "Member login"}</p>
            <h1 className="headline text-center text-3xl sm:text-4xl">{isSignup ? "Create your account" : "Welcome back"}</h1>
            <p className="mt-3 text-center text-sm text-muted-foreground">
              {isSignup
                ? "Artists can share their stories with us. Everyone can enquire about an artist's availability or an event."
                : "Log in to share your story or send an enquiry."}
            </p>
          </div>

          {isSignup ? (
            <>
              <fieldset>
                <legend className="mb-2 block text-sm font-semibold">I am a…</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["artist", "Artist"],
                      ["booker", "Booker / Visitor"],
                    ] as const
                  ).map(([value, label]) => (
                    <label
                      key={value}
                      className={`cursor-pointer rounded-2xl border px-4 py-3 text-center text-sm font-semibold transition-colors ${
                        accountType === value ? "border-primary bg-primary text-primary-foreground" : "border-input bg-cream hover:bg-accent"
                      }`}
                    >
                      <input
                        type="radio"
                        name="accountType"
                        value={value}
                        checked={accountType === value}
                        onChange={() => setAccountType(value)}
                        className="sr-only"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="auth-name" className="mb-2 block text-sm font-semibold">Full name</label>
                <input id="auth-name" type="text" autoComplete="name" required minLength={2} value={form.name} onChange={set("name")} placeholder="Your name" className={inputClass} />
              </div>
            </>
          ) : null}

          <div>
            <label htmlFor="auth-email" className="mb-2 block text-sm font-semibold">Email</label>
            <input id="auth-email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} placeholder="you@example.com" className={inputClass} />
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-2 block text-sm font-semibold">Password</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              value={form.password}
              onChange={set("password")}
              placeholder={isSignup ? "At least 8 characters" : "Your password"}
              className={inputClass}
            />
            {!isSignup ? (
              <button type="button" onClick={() => void handleForgot()} className="mt-2 text-sm font-semibold text-primary hover:text-terracotta">
                Forgot password?
              </button>
            ) : null}
          </div>

          {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          {message ? (
            <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{message}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-terracotta disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? (isSignup ? "Creating account…" : "Signing in…") : isSignup ? "Create account" : "Log in"}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>

          <p className="text-center text-sm text-muted-foreground">
            {isSignup ? "Already have an account?" : "New here?"}{" "}
            <Link to={isSignup ? "/auth" : "/signup"} search={redirect ? { redirect } : {}} className="font-semibold text-primary hover:text-terracotta">
              {isSignup ? "Log in" : "Create an account"}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
