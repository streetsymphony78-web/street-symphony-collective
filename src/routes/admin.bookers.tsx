import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { confirmDelete, dangerButton, Empty, fieldClass, Notice, PageHeader } from "@/components/admin/ui";
import { formatDate, getSupabaseErrorMessage, useAdminTable } from "@/lib/admin";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin/bookers")({
  component: BookersPage,
});

type Booker = { id: string; name: string; phone: string; created_at: string };

function BookersPage() {
  const { rows, loading, error: loadError, reload } = useAdminTable<Booker>("booker_profiles");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const q = query.trim().toLowerCase();
  const visible = rows.filter((row) => !q || row.name.toLowerCase().includes(q) || row.phone.includes(q));

  const remove = async (booker: Booker) => {
    if (!supabase || !confirmDelete(`${booker.name}`)) return;
    const { error: deleteError } = await supabase.from("booker_profiles").delete().eq("id", booker.id);
    if (deleteError) setError(getSupabaseErrorMessage(deleteError));
    else {
      setError("");
      await reload();
    }
  };

  return (
    <>
      <PageHeader eyebrow="Audience" title="Booker sign-ups" />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by name or phone"
        aria-label="Search bookers"
        className={`${fieldClass} max-w-sm`}
      />
      <Notice error={error || loadError} />
      {loading ? (
        <Empty>Loading bookers…</Empty>
      ) : visible.length === 0 ? (
        <Empty>No bookers found.</Empty>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Signed up</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map((booker) => (
                <tr key={booker.id} className="border-t border-border">
                  <td className="px-4 py-3 font-semibold">{booker.name}</td>
                  <td className="px-4 py-3">
                    <a href={`tel:${booker.phone}`} className="text-primary hover:underline">
                      {booker.phone}
                    </a>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(booker.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => void remove(booker)} className={dangerButton}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
