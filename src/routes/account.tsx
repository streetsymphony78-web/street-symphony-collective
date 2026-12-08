import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Badge, Empty, fieldClass, ghostButton, labelClass, Notice, primaryButton } from "@/components/admin/ui";
import { formatDate, getSupabaseErrorMessage } from "@/lib/admin";
import { memberSignOut, useMember } from "@/lib/member";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My account — Street Symphony" }, { name: "robots", content: "noindex" }] }),
  component: AccountPage,
});

type Submission = { id: string; title: string; status: string; created_at: string; admin_notes: string | null };
type Enquiry = { id: string; kind: string; subject_name: string; status: string; created_at: string; preferred_date: string | null };

const submissionKind = { pending: "pending", approved: "approved", rejected: "rejected" } as const;
const enquiryKind = { new: "pending", contacted: "upcoming", closed: "past" } as const;

function AccountPage() {
  const { member, loading, configured } = useMember();
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [form, setForm] = useState({ title: "", story: "", image_url: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !member) return;
    const [s, e] = await Promise.all([
      supabase.from("story_submissions").select("id,title,status,created_at,admin_notes").eq("user_id", member.id).order("created_at", { ascending: false }),
      supabase.from("enquiries").select("id,kind,subject_name,status,created_at,preferred_date").eq("user_id", member.id).order("created_at", { ascending: false }),
    ]);
    if (s.error || e.error) setError(getSupabaseErrorMessage(s.error ?? e.error));
    setSubmissions((s.data as Submission[]) ?? []);
    setEnquiries((e.data as Enquiry[]) ?? []);
  }, [member]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Centered>Loading your account…</Centered>;
  if (!configured) return <Centered>Supabase is not configured for this environment.</Centered>;
  if (!member) {
    return (
      <Centered>
        <p>Please log in to see your account.</p>
        <Link to="/auth" search={{ redirect: "/account" }} className={`${primaryButton} mt-5`}>Log in</Link>
      </Centered>
    );
  }

  const submitStory = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setPending(true);
    const { error: insertError } = await supabase!.from("story_submissions").insert({
      author_name: member.name,
      author_email: member.email,
      title: form.title.trim(),
      story: form.story.trim(),
      image_url: form.image_url.trim(),
    });
    setPending(false);
    if (insertError) return setError(getSupabaseErrorMessage(insertError));
    setForm({ title: "", story: "", image_url: "" });
    setSuccess("Thank you! Your story has been sent to our editorial team for review.");
    await load();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="eyebrow">{member.accountType === "artist" ? "Artist account" : "Member account"}</p>
          <h1 className="headline mt-2 text-3xl sm:text-4xl">Hello, {member.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{member.email}</p>
        </div>
        <div className="flex gap-2">
          {member.isAdmin ? <Link to="/admin" className={ghostButton}>Admin</Link> : null}
          <button type="button" onClick={() => void memberSignOut().then(() => navigate({ to: "/" }))} className={ghostButton}>Log out</button>
        </div>
      </div>

      <Notice error={error} success={success} />

      <section className="mt-10">
        <h2 className="headline text-2xl">Share your story</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us about your art, your journey or your community. Our editors will review it and may publish it on the Stories page.
        </p>
        <form onSubmit={submitStory} className="mt-5 space-y-4 rounded-2xl border border-border bg-card p-5">
          <label className={labelClass}>
            Title
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Your story
            <textarea required rows={9} value={form.story} onChange={(e) => setForm({ ...form, story: e.target.value })} className={fieldClass} placeholder="Write your story here. Separate paragraphs with a blank line." />
          </label>
          <label className={labelClass}>
            Photo link (optional)
            <input type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className={fieldClass} placeholder="https://…" />
          </label>
          <button type="submit" disabled={pending} className={primaryButton}>{pending ? "Sending…" : "Submit story"}</button>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="headline text-2xl">My submissions</h2>
        {submissions.length === 0 ? (
          <Empty>You haven't submitted a story yet.</Empty>
        ) : (
          <ul className="mt-4 space-y-2">
            {submissions.map((row) => (
              <li key={row.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{row.title}</p>
                  <Badge kind={submissionKind[row.status as keyof typeof submissionKind] ?? "pending"}>{row.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">Sent {formatDate(row.created_at)}</p>
                {row.admin_notes ? <p className="mt-2 text-sm">Note from the team: {row.admin_notes}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="headline text-2xl">My enquiries</h2>
        {enquiries.length === 0 ? (
          <Empty>
            No enquiries yet. Browse <Link to="/explore" className="font-semibold text-primary">artists</Link> or <Link to="/events" className="font-semibold text-primary">events</Link> to ask about availability.
          </Empty>
        ) : (
          <ul className="mt-4 space-y-2">
            {enquiries.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-4">
                <div>
                  <p className="font-semibold">{row.subject_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.kind === "artist" ? "Artist" : "Event"} enquiry · sent {formatDate(row.created_at)}
                    {row.preferred_date ? ` · for ${formatDate(row.preferred_date)}` : ""}
                  </p>
                </div>
                <Badge kind={enquiryKind[row.status as keyof typeof enquiryKind] ?? "pending"}>{row.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center text-muted-foreground">{children}</div>;
}
