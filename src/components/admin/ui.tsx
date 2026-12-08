import { CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";

export const fieldClass =
  "mt-1.5 w-full rounded-xl border border-input bg-cream px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none";
export const labelClass = "block text-sm font-semibold text-foreground";
export const primaryButton =
  "inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-terracotta disabled:cursor-wait disabled:opacity-60";
export const ghostButton =
  "inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-accent disabled:opacity-60";
export const dangerButton =
  "inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60";

export function PageHeader({ eyebrow, title, action }: { eyebrow: string; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="headline mt-2 text-3xl sm:text-4xl">{title}</h1>
      </div>
      {action}
    </div>
  );
}

export function Notice({ error, success }: { error?: string; success?: string }) {
  return (
    <>
      {error ? (
        <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {success ? (
        <p
          role="status"
          className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden /> {success}
        </p>
      ) : null}
    </>
  );
}

const badgeTone: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-700",
  published: "bg-emerald-100 text-emerald-800",
  draft: "bg-stone-200 text-stone-700",
  upcoming: "bg-sky-100 text-sky-800",
  past: "bg-stone-200 text-stone-700",
};

export function Badge({ kind, children }: { kind: string; children?: ReactNode }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${badgeTone[kind] ?? "bg-stone-200 text-stone-700"}`}
    >
      {children ?? kind}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="mt-8 rounded-2xl border border-dashed border-border bg-cream p-10 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

export function confirmDelete(what: string) {
  return typeof window === "undefined" || window.confirm(`Delete ${what}? This cannot be undone.`);
}
