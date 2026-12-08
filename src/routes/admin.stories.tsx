import { createFileRoute, Link } from "@tanstack/react-router";
import { ImagePlus, Plus, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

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
import { formatDate, getSupabaseErrorMessage, paragraphs, slugify, useAdminTable } from "@/lib/admin";
import { listArtistProfiles, uploadArtistImage } from "@/lib/artist-profiles";
import { type StoryRow } from "@/lib/content";
import { artists, storyCategories } from "@/lib/data";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin/stories")({
  component: AdminStoriesPage,
});

const categories = storyCategories.filter((c) => c !== "All");

function AdminStoriesPage() {
  const { rows, loading, error: loadError, reload } = useAdminTable<StoryRow>("stories", "published_on", false);
  const [editing, setEditing] = useState<StoryRow | "new" | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const togglePublished = async (row: StoryRow) => {
    const { error: updateError } = await supabase!.from("stories").update({ is_published: !row.is_published, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (updateError) setError(getSupabaseErrorMessage(updateError));
    else {
      setError("");
      await reload();
    }
  };

  const remove = async (row: StoryRow) => {
    if (!confirmDelete(`“${row.title}”`)) return;
    const { error: deleteError } = await supabase!.from("stories").delete().eq("id", row.id);
    if (deleteError) setError(getSupabaseErrorMessage(deleteError));
    else {
      setError("");
      setSuccess(`“${row.title}” was deleted.`);
      await reload();
    }
  };

  if (editing) {
    return (
      <StoryForm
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
        eyebrow="Stories & archive"
        title="Stories"
        action={
          <button type="button" onClick={() => { setSuccess(""); setEditing("new"); }} className={primaryButton}>
            <Plus className="h-4 w-4" aria-hidden /> Write story
          </button>
        }
      />
      <Notice error={error || loadError} success={success} />
      {loading ? (
        <Empty>Loading stories…</Empty>
      ) : rows.length === 0 ? (
        <Empty>
          No stories in the database yet. If you haven’t already, run <code>supabase/seed-stories.sql</code> to load the original six, or write a new one.
        </Empty>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4">
              {row.image_url ? <img src={row.image_url} alt="" className="h-16 w-24 rounded-xl object-cover" /> : null}
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold uppercase">{row.title}</p>
                <p className="text-sm text-muted-foreground">
                  {row.category} · {row.author || "No author"} · {formatDate(row.published_on)}
                </p>
                <div className="mt-1.5">
                  <Badge kind={row.is_published ? "published" : "draft"} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {row.is_published ? (
                  <Link to="/stories/$slug" params={{ slug: row.slug }} className={ghostButton}>View</Link>
                ) : null}
                <button type="button" onClick={() => void togglePublished(row)} className={ghostButton}>
                  {row.is_published ? "Unpublish" : "Publish"}
                </button>
                <button type="button" onClick={() => { setSuccess(""); setEditing(row); }} className={ghostButton}>Edit</button>
                <button type="button" onClick={() => void remove(row)} className={dangerButton}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function StoryForm({ row, onCancel, onSaved }: { row: StoryRow | null; onCancel: () => void; onSaved: (message: string) => Promise<void> }) {
  const [title, setTitle] = useState(row?.title ?? "");
  const [slug, setSlug] = useState(row?.slug ?? "");
  const [category, setCategory] = useState(row?.category ?? categories[0] ?? "Artist Stories");
  const [author, setAuthor] = useState(row?.author ?? "");
  const [date, setDate] = useState(row?.published_on ?? new Date().toISOString().slice(0, 10));
  const [excerpt, setExcerpt] = useState(row?.excerpt ?? "");
  const [lede, setLede] = useState(row?.lede ?? "");
  const [body, setBody] = useState((row?.body ?? []).join("\n\n"));
  const [pullQuote, setPullQuote] = useState(row?.pull_quote ?? "");
  const [relatedArtist, setRelatedArtist] = useState(row?.related_artist ?? "");
  const [published, setPublished] = useState(row?.is_published ?? true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [artistOptions, setArtistOptions] = useState<{ slug: string; name: string }[]>(
    artists.map((a) => ({ slug: a.slug, name: a.name })),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void listArtistProfiles()
      .then((profiles) =>
        setArtistOptions((current) => {
          const bySlug = new Map(current.map((a) => [a.slug, a]));
          profiles.forEach((p) => p.slug && bySlug.set(p.slug, { slug: p.slug, name: p.name }));
          return [...bySlug.values()];
        }),
      )
      .catch(() => undefined);
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!row && !imageFile) {
      setError("Choose a cover image.");
      return;
    }
    const finalSlug = row?.slug || slugify(slug || title);
    if (!finalSlug) {
      setError("Enter a title or URL slug.");
      return;
    }
    setPending(true);
    try {
      const imageUrl = imageFile ? await uploadArtistImage(imageFile, `stories/${finalSlug}`) : (row?.image_url ?? "");
      const payload = {
        slug: finalSlug,
        title: title.trim(),
        category,
        excerpt: excerpt.trim(),
        author: author.trim(),
        published_on: date,
        image_url: imageUrl,
        lede: lede.trim(),
        body: paragraphs(body),
        pull_quote: pullQuote.trim(),
        related_artist: relatedArtist.trim() || null,
        is_published: published,
        updated_at: new Date().toISOString(),
      };
      const { error: saveError } = row
        ? await supabase!.from("stories").update(payload).eq("id", row.id)
        : await supabase!.from("stories").insert(payload);
      if (saveError) throw saveError;
      await onSaved(row ? `“${payload.title}” was updated.` : `“${payload.title}” was saved.`);
    } catch (saveError) {
      setError(getSupabaseErrorMessage(saveError));
      setPending(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Stories & archive" title={row ? "Edit story" : "Write a story"} />
      <Notice error={error} />
      <form onSubmit={handleSubmit} className="mt-8 grid gap-4 sm:grid-cols-2">
        <label className={`${labelClass} sm:col-span-2`}>
          Title *
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className={fieldClass} />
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
          Author
          <input value={author} onChange={(e) => setAuthor(e.target.value)} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Publication date
          <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Related artist (optional)
          <input list="story-artists" value={relatedArtist} onChange={(e) => setRelatedArtist(e.target.value)} placeholder="artist slug" className={fieldClass} />
          <datalist id="story-artists">
            {artistOptions.map((a) => (
              <option key={a.slug} value={a.slug}>{a.name}</option>
            ))}
          </datalist>
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Excerpt (shown on cards) *
          <textarea required rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className={fieldClass} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Opening line (lede)
          <textarea rows={2} value={lede} onChange={(e) => setLede(e.target.value)} className={fieldClass} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Story text * (separate paragraphs with a blank line)
          <textarea required rows={12} value={body} onChange={(e) => setBody(e.target.value)} className={fieldClass} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Pull quote
          <textarea rows={2} value={pullQuote} onChange={(e) => setPullQuote(e.target.value)} className={fieldClass} />
        </label>
        <label className={labelClass}>
          URL slug
          <input value={slug} disabled={Boolean(row)} onChange={(e) => setSlug(e.target.value)} placeholder="Generated from title if blank" className={`${fieldClass} disabled:opacity-60`} />
        </label>
        <label className={labelClass}>
          Cover image {row ? "(leave empty to keep current)" : "*"}
          <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-input bg-cream px-3.5 py-2.5 text-sm font-normal">
            <ImagePlus className="h-4 w-4 shrink-0" aria-hidden />
            <input required={!row} type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} className="w-full min-w-0 text-xs" />
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Publish on the Stories page
        </label>
        <div className="flex gap-3 sm:col-span-2">
          <button type="submit" disabled={pending} className={primaryButton}>
            <Save className="h-4 w-4" aria-hidden /> {pending ? "Saving…" : row ? "Save changes" : "Save story"}
          </button>
          <button type="button" onClick={onCancel} className={ghostButton}>Cancel</button>
        </div>
      </form>
    </>
  );
}
