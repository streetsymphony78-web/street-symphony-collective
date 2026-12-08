import { Link, useLocation } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { fieldClass, labelClass, Notice, primaryButton } from "@/components/admin/ui";
import { getSupabaseErrorMessage } from "@/lib/admin";
import { useMember } from "@/lib/member";
import { supabase } from "@/lib/supabase";

type Props = {
  kind: "artist" | "event";
  subjectSlug: string;
  subjectName: string;
  className?: string;
  children: ReactNode;
};

/** Button that opens a signed-in enquiry form about a specific artist or event. */
export function EnquiryDialog({ kind, subjectSlug, subjectName, className, children }: Props) {
  const [open, setOpen] = useState(false);
  const { member } = useMember();
  const { pathname } = useLocation();
  const [form, setForm] = useState({ phone: "", preferred_date: "", message: "" });
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!member || !supabase) return;
    setError("");
    setPending(true);
    const { error: insertError } = await supabase.from("enquiries").insert({
      kind,
      subject_slug: subjectSlug,
      subject_name: subjectName,
      name: member.name,
      email: member.email,
      phone: form.phone.trim(),
      preferred_date: form.preferred_date || null,
      message: form.message.trim(),
    });
    setPending(false);
    if (insertError) setError(getSupabaseErrorMessage(insertError));
    else setSent(true);
  };

  const close = () => {
    setOpen(false);
    setSent(false);
    setError("");
    setForm({ phone: "", preferred_date: "", message: "" });
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open ? (
        <div role="dialog" aria-modal="true" aria-label={`Enquire about ${subjectName}`} className="fixed inset-0 z-[70] flex items-center justify-center bg-cocoa/80 p-4" onClick={close}>
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-background p-6 text-foreground shadow-xl" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={close} aria-label="Close" className="absolute right-4 top-4 rounded-full p-1.5 hover:bg-accent">
              <X className="h-5 w-5" />
            </button>
            <p className="eyebrow">{kind === "artist" ? "Check availability" : "Event enquiry"}</p>
            <h2 className="headline mt-1 pr-8 text-2xl">{subjectName}</h2>

            {sent ? (
              <div className="mt-5">
                <Notice success="Enquiry sent! Our team will get back to you by email soon." />
                <button type="button" onClick={close} className={`${primaryButton} mt-5`}>Done</button>
              </div>
            ) : !member ? (
              <div className="mt-5 space-y-4 text-sm">
                <p className="text-muted-foreground">Please log in or create a free account so we know where to reply.</p>
                <div className="flex gap-2">
                  <Link to="/auth" search={{ redirect: pathname }} className={primaryButton}>Log in</Link>
                  <Link to="/signup" search={{ redirect: pathname }} className="inline-flex items-center rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-accent">
                    Sign up
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-5 space-y-4">
                <Notice error={error} />
                <p className="text-sm text-muted-foreground">
                  Sending as <span className="font-semibold text-foreground">{member.name}</span> ({member.email})
                </p>
                <label className={labelClass}>
                  Phone (optional)
                  <input type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldClass} />
                </label>
                <label className={labelClass}>
                  {kind === "artist" ? "Preferred date (optional)" : "Date you plan to attend (optional)"}
                  <input type="date" value={form.preferred_date} onChange={(e) => setForm({ ...form, preferred_date: e.target.value })} className={fieldClass} />
                </label>
                <label className={labelClass}>
                  Message
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className={fieldClass}
                    placeholder={kind === "artist" ? "Tell us about your event, city, audience size and budget." : "What would you like to know?"}
                  />
                </label>
                <button type="submit" disabled={pending} className={primaryButton}>{pending ? "Sending…" : "Send enquiry"}</button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
