import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/admin/ui";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin/")({
  component: AdminOverview,
});

type Counts = Record<string, number | null>;

const tables = [
  { key: "pending", table: "artist_applications", filter: ["status", "pending"] },
  { key: "artists", table: "artist_profiles" },
  { key: "drafts", table: "artist_profiles", filter: ["is_published", false] },
  { key: "events", table: "events" },
  { key: "stories", table: "stories" },
  { key: "partners", table: "partner_enquiries", filter: ["status", "new"] },
  { key: "bookers", table: "booker_profiles" },
  { key: "enquiries", table: "enquiries", filter: ["status", "new"] },
  { key: "submissions", table: "story_submissions", filter: ["status", "pending"] },
] as const;

function AdminOverview() {
  const [counts, setCounts] = useState<Counts>({});

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    void Promise.all(
      tables.map(async (item) => {
        let query = client.from(item.table).select("*", { count: "exact", head: true });
        if ("filter" in item) query = query.eq(item.filter[0], item.filter[1]);
        const { count } = await query;
        return [item.key, count] as const;
      }),
    ).then((entries) => setCounts(Object.fromEntries(entries)));
  }, []);

  const cards = [
    { label: "Pending applications", value: counts["pending"], to: "/admin/applications", hint: "Review and approve new artists" },
    { label: "Artist profiles", value: counts["artists"], to: "/admin/artists", hint: `${counts["drafts"] ?? "–"} unpublished drafts` },
    { label: "Events", value: counts["events"], to: "/admin/events", hint: "Add and schedule showcases" },
    { label: "Stories", value: counts["stories"], to: "/admin/stories", hint: "Write and publish articles" },
    { label: "New partner enquiries", value: counts["partners"], to: "/admin/partners", hint: "Organisations wanting to work with us" },
    { label: "Booker sign-ups", value: counts["bookers"], to: "/admin/bookers", hint: "People who want to book artists" },
    { label: "New enquiries", value: counts["enquiries"], to: "/admin/enquiries", hint: "Artist availability and event questions" },
    { label: "Stories to review", value: counts["submissions"], to: "/admin/submissions", hint: "Submitted by artists" },
  ] as const;

  return (
    <>
      <PageHeader eyebrow="Administration" title="Dashboard" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.to}
            to={card.to}
            className="rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-[0_24px_50px_-24px_rgba(42,33,29,0.4)]"
          >
            <p className="text-sm font-semibold text-muted-foreground">{card.label}</p>
            <p className="headline mt-2 text-5xl">{card.value ?? "–"}</p>
            <p className="mt-2 text-sm text-muted-foreground">{card.hint}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
