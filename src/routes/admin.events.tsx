import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus, Plus, Save } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  Badge,
  confirmDelete,
  dangerButton,
  Empty,
  fieldClass,
  ghostButton,
  labelClass,
  Notice,
  PageHeader,
  primaryButton,
} from "@/components/admin/ui";
import { getSupabaseErrorMessage, listFromText, slugify, useAdminTable } from "@/lib/admin";
import { uploadArtistImage } from "@/lib/artist-profiles";
import { toEvent, type EventRow } from "@/lib/content";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin/events")({
  component: AdminEventsPage,
});

const categories = ["Music", "Dance", "Theatre", "Workshop", "Festival", "Showcase"];

function AdminEventsPage() {
  const { rows, loading, error: loadError, reload } = useAdminTable<EventRow>("events", "event_date", false);
  const [editing, setEditing] = useState<EventRow | "new" | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const togglePublished = async (row: EventRow) => {
    const { error: updateError } = await supabase!.from("events").update({ is_published: !row.is_published, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (updateError) setError(getSupabaseErrorMessage(updateError));
    else {
      setError("");
      await reload();
    }
  };

  const remove = async (row: EventRow) => {
    if (!confirmDelete(`“${row.name}”`)) return;
    const { error: deleteError } = await supabase!.from("events").delete().eq("id", row.id);
    if (deleteError) setError(getSupabaseErrorMessage(deleteError));
    else {
      setError("");
      setSuccess(`“${row.name}” was deleted.`);
      await reload();
    }
  };

  if (editing) {
    return (
      <EventForm
        row={editing === "new" ? null : editing}
        onCancel={() => setEditing(null)}
        onSaved={async (message) => {
          setSuccess(message);
          setEditing(null);
          await reload();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Events & showcases"
        title="Events"
        action={
          <button type="button" onClick={() => { setSuccess(""); setEditing("new"); }} className={primaryButton}>
            <Plus className="h-4 w-4" aria-hidden /> Add event
          </button>
        }
      />
      <Notice error={error || loadError} success={success} />
      <p className="mt-4 text-xs text-muted-foreground">
        Events move to “Past” automatically after their date. Sample events built into the site are not listed here.
      </p>
      {loading ? (
        <Empty>Loading events…</Empty>
      ) : rows.length === 0 ? (
        <Empty>No events yet. Add your first one.</Empty>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((row) => {
            const event = toEvent(row);
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4">
                {row.image_url ? <img src={row.image_url} alt="" className="h-16 w-24 rounded-xl object-cover" /> : null}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold uppercase">{row.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {event.date} · {row.venue} · {row.city}
                  </p>
                  <div className="mt-1.5 flex gap-1.5">
                    <Badge kind={row.is_published ? "published" : "draft"} />
                    <Badge kind={event.past ? "past" : "upcoming"} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => void togglePublished(row)} className={ghostButton}>
                    {row.is_published ? "Unpublish" : "Publish"}
                  </button>
                  <button type="button" onClick={() => { setSuccess(""); setEditing(row); }} className={ghostButton}>Edit</button>
                  <button type="button" onClick={() => void remove(row)} className={dangerButton}>Delete</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function EventForm({ row, onCancel, onSaved }: { row: EventRow | null; onCancel: () => void; onSaved: (message: string) => Promise<void> }) {
  const [name, setName] = useState(row?.name ?? "");
  const [slug, setSlug] = useState(row?.slug ?? "");
  const [date, setDate] = useState(row?.event_date ?? "");
  const [venue, setVenue] = useState(row?.venue ?? "");
  const [city, setCity] = useState(row?.city ?? "");
  const [lineup, setLineup] = useState((row?.lineup ?? []).join(", "));
  const [category, setCategory] = useState(row?.category ?? "Music");
  const [blurb, setBlurb] = useState(row?.blurb ?? "");
  const [published, setPublished] = useState(row?.is_published ?? true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!row && !imageFile) {
      setError("Choose an event image.");
      return;
    }
    const finalSlug = row?.slug || slugify(slug || name);
    if (!finalSlug) {
      setError("Enter an event name or URL slug.");
      return;
    }
    setPending(true);
    try {
      const imageUrl = imageFile ? await uploadArtistImage(imageFile, `events/${finalSlug}`) : (row?.image_url ?? "");
      const payload = {
        slug: finalSlug,
        name: name.trim(),
        event_date: date,
        venue: venue.trim(),
        city: city.trim(),
        lineup: listFromText(lineup),
        category,
        image_url: imageUrl,
        blurb: blurb.trim(),
        is_published: published,
        updated_at: new Date().toISOString(),
      };
      const { error: saveError } = row
        ? await supabase!.from("events").update(payload).eq("id", row.id)
        : await supabase!.from("events").insert(payload);
      if (saveError) throw saveError;
      await onSaved(row ? `“${payload.name}” was updated.` : `“${payload.name}” was added.`);
    } catch (saveError) {
      setError(getSupabaseErrorMessage(saveError));
      setPending(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Events & showcases" title={row ? `Edit ${row.name}` : "Add an event"} />
      <Notice error={error} />
      <form onSubmit={handleSubmit} className="mt-8 grid gap-4 sm:grid-cols-2">
        <label className={`${labelClass} sm:col-span-2`}>
          Event name *
          <input required value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Date *
          <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={fieldClass}>
            {[...new Set([...categories, category])].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Venue *
          <input required value={venue} onChange={(e) => setVenue(e.target.value)} className={fieldClass} />
        </label>
        <label className={labelClass}>
          City *
          <input required value={city} onChange={(e) => setCity(e.target.value)} className={fieldClass} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Lineup (comma separated artist names)
          <input value={lineup} onChange={(e) => setLineup(e.target.value)} className={fieldClass} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Short description *
          <textarea required rows={3} value={blurb} onChange={(e) => setBlurb(e.target.value)} className={fieldClass} />
        </label>
        <label className={labelClass}>
          URL slug
          <input value={slug} disabled={Boolean(row)} onChange={(e) => setSlug(e.target.value)} placeholder="Generated from name if blank" className={`${fieldClass} disabled:opacity-60`} />
        </label>
        <label className={labelClass}>
          Event image {row ? "(leave empty to keep current)" : "*"}
          <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-input bg-cream px-3.5 py-2.5 text-sm font-normal">
            <ImagePlus className="h-4 w-4 shrink-0" aria-hidden />
            <input required={!row} type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} className="w-full min-w-0 text-xs" />
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Publish on the Events page
        </label>
        <div className="flex gap-3 sm:col-span-2">
          <button type="submit" disabled={pending} className={primaryButton}>
            <Save className="h-4 w-4" aria-hidden /> {pending ? "Saving…" : row ? "Save changes" : "Save event"}
          </button>
          <button type="button" onClick={onCancel} className={ghostButton}>Cancel</button>
        </div>
      </form>
    </>
  );
}
