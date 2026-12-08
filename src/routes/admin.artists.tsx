import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus, Plus, Save } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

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
import { listFromText, paragraphs, slugify, getSupabaseErrorMessage } from "@/lib/admin";
import {
  createArtistProfile,
  deleteArtistProfile,
  listArtistProfiles,
  updateArtistProfile,
  uploadArtistImage,
  type ArtistProfileInput,
  type ArtistProfileRow,
} from "@/lib/artist-profiles";

export const Route = createFileRoute("/admin/artists")({
  component: AdminArtistsPage,
});

type ArtistDraft = {
  name: string;
  phone: string;
  slug: string;
  artForm: string;
  categories: string;
  city: string;
  state: string;
  region: string;
  tagline: string;
  bio: string;
  story: string;
  price: string;
  priceNote: string;
  availabilityNote: string;
  availableDays: string;
  rating: string;
  reviewCount: string;
  experienceYears: string;
  languages: string;
  availableFor: string;
  formats: string;
  portfolio: string;
  reviews: string;
  quote: string;
  available: boolean;
  featured: boolean;
  isPublished: boolean;
};

const blankDraft: ArtistDraft = {
  name: "",
  phone: "",
  slug: "",
  artForm: "",
  categories: "",
  city: "",
  state: "",
  region: "",
  tagline: "",
  bio: "",
  story: "",
  price: "",
  priceNote: "",
  availabilityNote: "Available for bookings",
  availableDays: "",
  rating: "0",
  reviewCount: "0",
  experienceYears: "0",
  languages: "",
  availableFor: "",
  formats: "",
  portfolio: "",
  reviews: "",
  quote: "",
  available: true,
  featured: false,
  isPublished: true,
};

function toDraft(row: ArtistProfileRow): ArtistDraft {
  return {
    name: row.name,
    phone: row.phone,
    slug: row.slug ?? "",
    artForm: row.art_form,
    categories: (row.categories ?? []).join(", "),
    city: row.city,
    state: row.state,
    region: row.region,
    tagline: row.tagline,
    bio: row.bio,
    story: (row.story ?? []).join("\n\n"),
    price: row.price,
    priceNote: row.price_note,
    availabilityNote: row.availability_note,
    availableDays: (row.available_days ?? []).join(", "),
    rating: String(row.rating ?? 0),
    reviewCount: String(row.review_count ?? 0),
    experienceYears: String(row.experience_years ?? 0),
    languages: (row.languages ?? []).join(", "),
    availableFor: (row.available_for ?? []).join(", "),
    formats: (row.formats ?? []).join(", "),
    // The first portfolio image is the profile photo itself, so it is managed separately.
    portfolio: (row.portfolio ?? []).filter((url) => url !== row.image_url).join("\n"),
    reviews: (row.reviews ?? []).map((r) => `${r.name} | ${r.role} | ${r.quote}`).join("\n"),
    quote: row.quote ?? "",
    available: row.available,
    featured: row.featured,
    isPublished: row.is_published,
  };
}

function AdminArtistsPage() {
  const [rows, setRows] = useState<ArtistProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ArtistProfileRow | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const reload = useCallback(async () => {
    try {
      setRows(await listArtistProfiles());
      setError("");
    } catch (loadError) {
      setError(getSupabaseErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const patch = async (row: ArtistProfileRow, change: Partial<ArtistProfileInput>) => {
    setError("");
    try {
      await updateArtistProfile(row.id, change);
      await reload();
    } catch (patchError) {
      setError(getSupabaseErrorMessage(patchError));
    }
  };

  const remove = async (row: ArtistProfileRow) => {
    if (!confirmDelete(`${row.name}'s profile`)) return;
    setError("");
    try {
      await deleteArtistProfile(row.id);
      setSuccess(`${row.name} was deleted.`);
      await reload();
    } catch (deleteError) {
      setError(getSupabaseErrorMessage(deleteError));
    }
  };

  if (editing) {
    return (
      <ArtistForm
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

  const q = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      !q ||
      row.name.toLowerCase().includes(q) ||
      row.art_form.toLowerCase().includes(q) ||
      row.city.toLowerCase().includes(q),
  );

  return (
    <>
      <PageHeader
        eyebrow="Artist administration"
        title="Artists"
        action={
          <button type="button" onClick={() => { setSuccess(""); setEditing("new"); }} className={primaryButton}>
            <Plus className="h-4 w-4" aria-hidden /> Add artist
          </button>
        }
      />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by name, art form or city"
        aria-label="Search artists"
        className={`${fieldClass} max-w-sm`}
      />
      <Notice error={error} success={success} />
      <p className="mt-4 text-xs text-muted-foreground">
        Sample artists built into the site are not listed here — only profiles stored in the database.
      </p>

      {loading ? (
        <Empty>Loading artists…</Empty>
      ) : visible.length === 0 ? (
        <Empty>No artists yet. Add one, or approve an application.</Empty>
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4">
              {row.image_url ? (
                <img src={row.image_url} alt="" className="h-16 w-16 rounded-xl object-cover" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-cream text-xs text-muted-foreground">No photo</div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold uppercase">{row.name}</p>
                <p className="text-sm text-muted-foreground">
                  {row.art_form}
                  {row.city ? ` · ${row.city}` : ""}
                </p>
                <div className="mt-1.5 flex gap-1.5">
                  <Badge kind={row.is_published ? "published" : "draft"} />
                  {row.featured ? <Badge kind="upcoming">Featured</Badge> : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void patch(row, { is_published: !row.is_published })} className={ghostButton}>
                  {row.is_published ? "Unpublish" : "Publish"}
                </button>
                <button type="button" onClick={() => void patch(row, { featured: !row.featured })} className={ghostButton}>
                  {row.featured ? "Unfeature" : "Feature"}
                </button>
                <button type="button" onClick={() => { setSuccess(""); setEditing(row); }} className={ghostButton}>
                  Edit
                </button>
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

function ArtistForm({
  row,
  onCancel,
  onSaved,
}: {
  row: ArtistProfileRow | null;
  onCancel: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState<ArtistDraft>(row ? toDraft(row) : blankDraft);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const setField = <K extends keyof ArtistDraft>(key: K, value: ArtistDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const text = (key: keyof ArtistDraft, label: string, props: { required?: boolean; placeholder?: string; type?: string; className?: string } = {}) => (
    <label className={`${labelClass} ${props.className ?? ""}`}>
      {label}
      <input
        required={props.required}
        type={props.type ?? "text"}
        placeholder={props.placeholder}
        value={String(draft[key])}
        onChange={(event) => setField(key, event.target.value as never)}
        className={fieldClass}
      />
    </label>
  );

  const area = (key: keyof ArtistDraft, label: string, rows: number, props: { required?: boolean; placeholder?: string; className?: string } = {}) => (
    <label className={`${labelClass} ${props.className ?? ""}`}>
      {label}
      <textarea
        required={props.required}
        rows={rows}
        placeholder={props.placeholder}
        value={String(draft[key])}
        onChange={(event) => setField(key, event.target.value as never)}
        className={fieldClass}
      />
    </label>
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!row && !imageFile) {
      setError("Choose a profile image before saving the artist.");
      return;
    }
    const slug = row?.slug || slugify(draft.slug || draft.name);
    if (!slug) {
      setError("Enter a name or profile URL slug.");
      return;
    }

    setPending(true);
    try {
      const imageUrl = imageFile ? await uploadArtistImage(imageFile, slug) : (row?.image_url ?? "");
      const reviews = draft.reviews
        .split(/\r?\n/)
        .map((line) => line.split("|").map((part) => part.trim()))
        .filter((parts): parts is [string, string, string, ...string[]] => parts.length >= 3 && Boolean(parts[0]) && Boolean(parts[2]))
        .map(([name, role, quote]) => ({ name, role, quote }));

      const profile: ArtistProfileInput = {
        name: draft.name.trim(),
        phone: draft.phone.trim(),
        slug,
        art_form: draft.artForm.trim(),
        categories: listFromText(draft.categories),
        city: draft.city.trim(),
        state: draft.state.trim(),
        region: draft.region.trim(),
        image_url: imageUrl,
        tagline: draft.tagline.trim(),
        bio: draft.bio.trim(),
        story: paragraphs(draft.story),
        price: draft.price.trim() || "Quote available",
        price_note: draft.priceNote.trim(),
        available: draft.available,
        availability_note: draft.availabilityNote.trim(),
        available_days: listFromText(draft.availableDays)
          .map(Number)
          .filter((day) => Number.isInteger(day) && day >= 1 && day <= 31),
        rating: Number(draft.rating) || 0,
        review_count: Number(draft.reviewCount) || 0,
        experience_years: Number(draft.experienceYears) || 0,
        languages: listFromText(draft.languages),
        available_for: listFromText(draft.availableFor),
        formats: listFromText(draft.formats),
        portfolio: [imageUrl, ...listFromText(draft.portfolio)].filter(Boolean),
        reviews,
        featured: draft.featured,
        quote: draft.quote.trim() || null,
        is_published: draft.isPublished,
      };

      if (row) await updateArtistProfile(row.id, profile);
      else await createArtistProfile(profile);
      await onSaved(row ? `${profile.name} was updated.` : `${profile.name} was added${profile.is_published ? ` at /artists/${slug}` : " as a draft"}.`);
    } catch (submitError) {
      setError(getSupabaseErrorMessage(submitError));
      setPending(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Artist administration" title={row ? `Edit ${row.name}` : "Add an artist profile"} />
      <Notice error={error} />
      <form onSubmit={handleSubmit} className="mt-8 space-y-9">
        <section>
          <h2 className="font-display text-xl font-bold uppercase">Profile</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {text("name", "Artist name *", { required: true })}
            {text("phone", "Contact phone *", { required: true, type: "tel" })}
            <label className={labelClass}>
              Profile URL slug
              <input
                value={draft.slug}
                disabled={Boolean(row?.slug)}
                onChange={(event) => setField("slug", event.target.value)}
                placeholder="Generated from name if blank"
                className={`${fieldClass} disabled:opacity-60`}
              />
            </label>
            {text("artForm", "Art form *", { required: true })}
            {text("categories", "Categories *", { required: true, placeholder: "Music, Folk Arts" })}
            <label className={labelClass}>
              Profile photo {row ? "(leave empty to keep current)" : "*"}
              <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-input bg-cream px-3.5 py-2.5 text-sm font-normal">
                <ImagePlus className="h-4 w-4 shrink-0" aria-hidden />
                <input required={!row} type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] ?? null)} className="w-full min-w-0 text-xs" />
              </span>
            </label>
            {text("tagline", "Tagline *", { required: true, className: "sm:col-span-2" })}
            {area("bio", "Biography *", 4, { required: true, className: "sm:col-span-2" })}
            {area("story", "Artist story (separate paragraphs with a blank line)", 5, { className: "sm:col-span-2" })}
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold uppercase">Location and bookings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {text("city", "City *", { required: true })}
            {text("state", "State *", { required: true })}
            {text("region", "Region *", { required: true })}
            {text("price", "Price", { placeholder: "From ₹12,000" })}
            {text("priceNote", "Price details")}
            {text("availabilityNote", "Availability note")}
            {text("availableDays", "Available days this month", { placeholder: "3, 7, 14" })}
            {text("availableFor", "Available for", { placeholder: "Festivals, Weddings" })}
            {text("formats", "Performance formats", { placeholder: "Solo, Ensemble" })}
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold uppercase">Experience and media</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {text("experienceYears", "Experience (years)", { type: "number" })}
            {text("rating", "Rating", { type: "number" })}
            {text("reviewCount", "Review count", { type: "number" })}
            {text("languages", "Languages", { placeholder: "Hindi, English" })}
            {area("portfolio", "Extra portfolio image URLs (one per line)", 2, { className: "sm:col-span-2" })}
            {area("reviews", "Reviews (one per line: name | role | quote)", 3, { className: "sm:col-span-3", placeholder: "Sana Kapoor | Wedding client | A remarkable performance." })}
            {area("quote", "Featured quote", 2, { className: "sm:col-span-3" })}
          </div>
        </section>

        <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-border pt-5">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={draft.available} onChange={(e) => setField("available", e.target.checked)} /> Available for bookings</label>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={draft.featured} onChange={(e) => setField("featured", e.target.checked)} /> Feature on homepage</label>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={draft.isPublished} onChange={(e) => setField("isPublished", e.target.checked)} /> Publish on Explore</label>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={pending} className={primaryButton}>
            <Save className="h-4 w-4" aria-hidden /> {pending ? "Saving…" : row ? "Save changes" : "Save artist profile"}
          </button>
          <button type="button" onClick={onCancel} className={ghostButton}>Cancel</button>
        </div>
      </form>
    </>
  );
}
