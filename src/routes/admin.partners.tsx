import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Badge, confirmDelete, dangerButton, Empty, ghostButton, Notice, PageHeader } from "@/components/admin/ui";
import { formatDate, getSupabaseErrorMessage, useAdminTable } from "@/lib/admin";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin/partners")({
  component: PartnersPage,
});

type Enquiry = {
  id: string;
  organisation: string;
  contact_name: string;
  email: string;
  phone: string;
  organisation_type: string;
  interests: string[];
  message: string;
  status: "new" | "contacted" | "closed";
  created_at: string;
};

const statusKind = { new: "pending", contacted: "upcoming", closed: "past" } as const;

function PartnersPage() {
  const { rows, loading, error: loadError, reload } = useAdminTable<Enquiry>("partner_enquiries");
  const [error, setError] = useState("");

  const setStatus = async (row: Enquiry, status: Enquiry["status"]) => {
    const { error: updateError } = await supabase!.from("partner_enquiries").update({ status }).eq("id", row.id);
    if (updateError) setError(getSupabaseErrorMessage(updateError));
    else {
      setError("");
      await reload();
    }
  };

  const remove = async (row: Enquiry) => {
    if (!confirmDelete(`the enquiry from ${row.organisation}`)) return;
    const { error: deleteError } = await supabase!.from("partner_enquiries").delete().eq("id", row.id);
    if (deleteError) setError(getSupabaseErrorMessage(deleteError));
    else {
      setError("");
      await reload();
    }
  };

  return (
    <>
      <PageHeader eyebrow="Partner With Us" title="Partner enquiries" />
      <Notice error={error || loadError} />
      {loading ? (
        <Empty>Loading enquiries…</Empty>
      ) : rows.length === 0 ? (
        <Empty>No partner enquiries yet.</Empty>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-bold uppercase">{row.organisation}</p>
                  <p className="text-sm text-muted-foreground">
                    {row.organisation_type || "Organisation"} · received {formatDate(row.created_at)}
                  </p>
                </div>
                <Badge kind={statusKind[row.status] ?? "pending"}>{row.status}</Badge>
              </div>
              <p className="mt-3 text-sm">
                {row.contact_name} ·{" "}
                <a href={`mailto:${row.email}`} className="text-primary hover:underline">
                  {row.email}
                </a>
                {row.phone ? ` · ${row.phone}` : ""}
              </p>
              {row.interests?.length ? <p className="mt-2 text-sm text-muted-foreground">Interested in: {row.interests.join(", ")}</p> : null}
              {row.message ? <p className="mt-3 whitespace-pre-wrap text-sm">{row.message}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {row.status !== "contacted" ? (
                  <button type="button" onClick={() => void setStatus(row, "contacted")} className={ghostButton}>
                    Mark contacted
                  </button>
                ) : null}
                {row.status !== "closed" ? (
                  <button type="button" onClick={() => void setStatus(row, "closed")} className={ghostButton}>
                    Close
                  </button>
                ) : (
                  <button type="button" onClick={() => void setStatus(row, "new")} className={ghostButton}>
                    Reopen
                  </button>
                )}
                <button type="button" onClick={() => void remove(row)} className={dangerButton}>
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
