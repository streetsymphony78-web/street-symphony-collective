import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { Badge, confirmDelete, dangerButton, Empty, ghostButton, Notice, PageHeader, primaryButton } from "@/components/admin/ui";
import { formatDate, getSupabaseErrorMessage, slugify, useAdminTable } from "@/lib/admin";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin/applications")({
  component: ApplicationsPage,
});

type Application = {
  id: string;
  name: string;
  phone: string;
  art_description: string | null;
  status: "pending" | "approved" | "rejected";
  admin_notes: string | null;
  created_at: string;
};

const filters = ["pending", "approved", "rejected", "all"] as const;

function ApplicationsPage() {
  const { rows, loading, error: loadError, reload } = useAdminTable<Application>("artist_applications");
  const [filter, setFilter] = useState<(typeof filters)[number]>("pending");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const visible = rows.filter((row) => filter === "all" || row.status === filter);

  const run = async (id: string, task: () => Promise<string | void>) => {
    if (!supabase) return;
    setBusy(id);
    setError("");
    setSuccess("");
    try {
      const message = await task();
      if (message) setSuccess(message);
      await reload();
    } catch (taskError) {
      setError(getSupabaseErrorMessage(taskError));
    } finally {
      setBusy("");
    }
  };

  const approve = (application: Application) =>
    run(application.id, async () => {
      const client = supabase!;
      const slug = `${slugify(application.name) || "artist"}-${crypto.randomUUID().slice(0, 4)}`;
      const { error: insertError } = await client.from("artist_profiles").insert({
        name: application.name,
        phone: application.phone,
        role: "artist",
        slug,
        art_form: application.art_description?.trim() || "Folk Arts",
        art_description: application.art_description,
        bio: application.art_description ?? "",
        is_published: false,
      });
      if (insertError) throw insertError;
      const { error: updateError } = await client
        .from("artist_applications")
        .update({ status: "approved", reviewed_at: new Date().toISOString() })
        .eq("id", application.id);
      if (updateError) throw updateError;
      return `${application.name} approved. A draft profile was created — complete and publish it under Artists.`;
    });

  const setStatus = (application: Application, status: Application["status"]) =>
    run(application.id, async () => {
      const { error: updateError } = await supabase!
        .from("artist_applications")
        .update({ status, reviewed_at: new Date().toISOString() })
        .eq("id", application.id);
      if (updateError) throw updateError;
    });

  const remove = (application: Application) => {
    if (!confirmDelete(`the application from ${application.name}`)) return;
    void run(application.id, async () => {
      const { error: deleteError } = await supabase!.from("artist_applications").delete().eq("id", application.id);
      if (deleteError) throw deleteError;
    });
  };

  return (
    <>
      <PageHeader eyebrow="Join requests" title="Artist applications" />
      <div className="mt-6 flex flex-wrap gap-1.5">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold capitalize ${
              filter === item ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"
            }`}
          >
            {item} ({rows.filter((row) => item === "all" || row.status === item).length})
          </button>
        ))}
      </div>

      <Notice error={error || loadError} success={success} />

      {loading ? (
        <Empty>Loading applications…</Empty>
      ) : visible.length === 0 ? (
        <Empty>No {filter === "all" ? "" : filter} applications.</Empty>
      ) : (
        <ul className="mt-6 space-y-3">
          {visible.map((application) => (
            <li key={application.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-bold uppercase">{application.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {application.phone} · applied {formatDate(application.created_at)}
                  </p>
                </div>
                <Badge kind={application.status} />
              </div>
              {application.art_description ? <p className="mt-3 text-sm">{application.art_description}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {application.status !== "approved" ? (
                  <button type="button" disabled={busy === application.id} onClick={() => void approve(application)} className={primaryButton}>
                    Approve &amp; create draft profile
                  </button>
                ) : (
                  <Link to="/admin/artists" className={ghostButton}>
                    Open artists
                  </Link>
                )}
                {application.status === "pending" ? (
                  <button type="button" disabled={busy === application.id} onClick={() => void setStatus(application, "rejected")} className={ghostButton}>
                    Reject
                  </button>
                ) : null}
                {application.status === "rejected" ? (
                  <button type="button" disabled={busy === application.id} onClick={() => void setStatus(application, "pending")} className={ghostButton}>
                    Move back to pending
                  </button>
                ) : null}
                <button type="button" disabled={busy === application.id} onClick={() => remove(application)} className={dangerButton}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
