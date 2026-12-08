import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Badge, confirmDelete, dangerButton, Empty, fieldClass, ghostButton, Notice, PageHeader, primaryButton } from "@/components/admin/ui";
import { formatDate, getSupabaseErrorMessage, useAdminTable } from "@/lib/admin";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin/submissions")({
  component: SubmissionsPage,
});

type Submission = {
  id: string;
  author_name: string;
  author_email: string;
  title: string;
  story: string;
  image_url: string;
  status: "pending" | "approved" | "rejected";
  admin_notes: string | null;
  created_at: string;
};

function SubmissionsPage() {
  const { rows, loading, error: loadError, reload } = useAdminTable<Submission>("story_submissions");
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const setStatus = async (row: Submission, status: Submission["status"]) => {
    const { error: updateError } = await supabase!
      .from("story_submissions")
      .update({ status, admin_notes: notes[row.id] ?? row.admin_notes })
      .eq("id", row.id);
    if (updateError) setError(getSupabaseErrorMessage(updateError));
    else {
      setError("");
      await reload();
    }
  };

  const remove = async (row: Submission) => {
    if (!confirmDelete(`the submission “${row.title}”`)) return;
    const { error: deleteError } = await supabase!.from("story_submissions").delete().eq("id", row.id);
    if (deleteError) setError(getSupabaseErrorMessage(deleteError));
    else {
      setError("");
      await reload();
    }
  };

  return (
    <>
      <PageHeader eyebrow="Artists" title="Story submissions" />
      <p className="mt-4 text-sm text-muted-foreground">
        Stories sent by signed-in artists. To publish one, copy it into Stories → Add story, then mark it approved here. Your note is shown to the author.
      </p>
      <Notice error={error || loadError} />
      {loading ? (
        <Empty>Loading submissions…</Empty>
      ) : rows.length === 0 ? (
        <Empty>No story submissions yet.</Empty>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-bold uppercase">{row.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {row.author_name} ·{" "}
                    <a href={`mailto:${row.author_email}`} className="text-primary hover:underline">{row.author_email}</a> · {formatDate(row.created_at)}
                  </p>
                </div>
                <Badge kind={row.status} />
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold text-primary">Read story</summary>
                <p className="mt-3 whitespace-pre-wrap text-sm">{row.story}</p>
                {row.image_url ? (
                  <a href={row.image_url} target="_blank" rel="noreferrer noopener" className="mt-3 inline-block text-sm text-primary hover:underline">
                    View attached photo
                  </a>
                ) : null}
              </details>
              <input
                aria-label="Note to the author"
                placeholder="Note to the author (optional)"
                defaultValue={row.admin_notes ?? ""}
                onChange={(e) => setNotes((current) => ({ ...current, [row.id]: e.target.value }))}
                className={`${fieldClass} max-w-xl`}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => void setStatus(row, "approved")} className={primaryButton}>Approve</button>
                <button type="button" onClick={() => void setStatus(row, "rejected")} className={ghostButton}>Reject</button>
                {row.status !== "pending" ? (
                  <button type="button" onClick={() => void setStatus(row, "pending")} className={ghostButton}>Back to pending</button>
                ) : null}
                <button type="button" onClick={() => void remove(row)} className={dangerButton}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
