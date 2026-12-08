import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { Chip, Field, Select, TextArea, TextInput } from "@/components/site/ui";
import { images } from "@/lib/data";
import { getSupabaseErrorMessage, supabase } from "@/lib/supabase";
import botanical from "@/assets/botanical.png";

export const Route = createFileRoute("/partner")({
  head: () => ({
    meta: [
      { title: "Partner With Us — Street Symphony" },
      {
        name: "description",
        content:
          "Bring India's street and folk artists into your school, café, theatre, festival or workplace. Start a partnership with Street Symphony.",
      },
      { property: "og:title", content: "Partner With Us — Street Symphony" },
      {
        property: "og:description",
        content: "Showcases, workshops, residencies and cultural events — built with the artists, never around them.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PartnerPage,
});

const organisations = [
  { name: "Schools", note: "Living-culture lessons that no textbook can give." },
  { name: "Cafés", note: "Evenings of live folk music for your regulars." },
  { name: "Theatres", note: "Street and folk performance on a proper stage." },
  { name: "NGOs", note: "Community programmes with artists at the centre." },
  { name: "Cultural Institutions", note: "Collaborations, archives and residencies." },
  { name: "Festivals", note: "Curated lineups of artists audiences won't forget." },
  { name: "Corporates", note: "Offsites, launches and celebrations with soul." },
  { name: "Community Organisations", note: "Neighbourhood gatherings rooted in local tradition." },
];

const possibilities = [
  { title: "Artist showcases", text: "A curated evening or afternoon with artists matched to your space and audience." },
  { title: "Workshops", text: "Hands-on sessions in music, dance, puppetry and craft, led by the practitioners themselves." },
  { title: "Cultural events", text: "Festivals, courtyard sessions and celebrations produced end to end." },
  { title: "Sponsorships", text: "Back an artist, a season or an archive project, and see where the support goes." },
  { title: "Artist residencies", text: "Host an artist for weeks or months to teach, create and be part of your community." },
  { title: "Educational programmes", text: "Multi-week programmes for schools and colleges, built around the curriculum." },
];

const steps = [
  { n: "01", title: "Tell us what you have in mind", text: "Share your space, audience and goals. A rough idea is plenty." },
  { n: "02", title: "We match the artists", text: "We suggest artists and formats, with transparent fees agreed directly with them." },
  { n: "03", title: "We help it happen", text: "Logistics, travel and on-the-day support, so you can enjoy the performance." },
];

function PartnerPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <img src={botanical} alt="" aria-hidden className="absolute -right-10 -top-6 w-56 rotate-12 opacity-20" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <Reveal>
            <p className="eyebrow">Partner with us</p>
            <h1 className="headline mt-3 text-5xl sm:text-7xl">
              Bring culture <span className="text-primary">into your space.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Street Symphony works with organisations that want real folk and street artists — fairly paid, properly
              introduced, and part of something lasting.
            </p>
            <a
              href="#enquiry"
              className="mt-8 inline-block rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-terracotta"
            >
              Start a Partnership →
            </a>
          </Reveal>
          <Reveal delay={100}>
            <img
              src={images.heroAudience}
              alt="An audience gathered around a folk performance"
              width={1024}
              height={768}
              className="aspect-[4/3] w-full rounded-2xl object-cover"
            />
          </Reveal>
        </div>
      </section>

      <section className="border-y border-border bg-cream">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading eyebrow="Who we work with" title="Spaces that want to feel alive." />
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {organisations.map((o, i) => (
              <Reveal key={o.name} delay={Math.min(i, 7) * 50}>
                <div className="h-full rounded-2xl border border-border bg-card p-6">
                  <h3 className="font-display text-xl font-bold uppercase leading-tight tracking-tight">{o.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{o.note}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading eyebrow="What we can do together" title="Ways to partner." />
        </Reveal>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {possibilities.map((p, i) => (
            <Reveal key={p.title} delay={Math.min(i, 5) * 60}>
              <div className="border-t-2 border-primary pt-4">
                <h3 className="font-display text-2xl font-bold uppercase tracking-tight">{p.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-cocoa text-cream">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="headline max-w-3xl text-4xl sm:text-5xl">
              How a partnership <span className="text-brick">works.</span>
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <Reveal key={step.n} delay={i * 80}>
                <p className="font-display text-5xl font-bold text-brick">{step.n}</p>
                <h3 className="mt-3 font-display text-xl font-bold uppercase tracking-tight">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-cream/75">{step.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="enquiry" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-20 sm:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Start a partnership"
            title="Tell us about your space."
            description="Share a few details and we'll get back to you within a few working days."
          />
        </Reveal>
        <EnquiryForm />
      </section>
    </>
  );
}

function EnquiryForm() {
  const [organisation, setOrganisation] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const toggle = (value: string) =>
    setInterests((current) => (current.includes(value) ? current.filter((v) => v !== value) : [...current, value]));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!supabase) {
      setError("This form is not available right now. Please try again later.");
      return;
    }
    setPending(true);
    const { error: insertError } = await supabase.from("partner_enquiries").insert({
      organisation: organisation.trim(),
      contact_name: contactName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      organisation_type: type,
      interests,
      message: message.trim(),
    });
    setPending(false);
    if (insertError) setError(getSupabaseErrorMessage(insertError));
    else setSent(true);
  };

  if (sent) {
    return (
      <div role="status" className="mt-10 rounded-2xl border border-border bg-peach/50 p-8 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-primary" aria-hidden />
        <p className="headline mt-3 text-3xl">Thank you.</p>
        <p className="mt-2 text-muted-foreground">We've received your enquiry and will be in touch soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-10 grid gap-5 sm:grid-cols-2">
      <Field label="Organisation *">
        <TextInput required value={organisation} onChange={(e) => setOrganisation(e.target.value)} />
      </Field>
      <Field label="Type of organisation">
        <Select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Select…</option>
          {organisations.map((o) => (
            <option key={o.name}>{o.name}</option>
          ))}
          <option>Other</option>
        </Select>
      </Field>
      <Field label="Your name *">
        <TextInput required value={contactName} onChange={(e) => setContactName(e.target.value)} />
      </Field>
      <Field label="Email *">
        <TextInput required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Phone">
          <TextInput type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          What are you interested in?
        </span>
        <div className="flex flex-wrap gap-2">
          {possibilities.map((p) => (
            <Chip key={p.title} active={interests.includes(p.title)} onClick={() => toggle(p.title)}>
              {p.title}
            </Chip>
          ))}
        </div>
      </div>
      <div className="sm:col-span-2">
        <Field label="Tell us more *">
          <TextArea
            required
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Your space, your audience, timing, budget — whatever you have so far."
          />
        </Field>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-700 sm:col-span-2">
          {error}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-terracotta disabled:opacity-60"
        >
          {pending ? "Sending…" : "Start a Partnership →"}
        </button>
      </div>
    </form>
  );
}
