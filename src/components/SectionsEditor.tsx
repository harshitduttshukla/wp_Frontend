"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Copy, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { Section, SectionItem, SectionType } from "@/lib/api";
import MediaPicker from "./MediaPicker";
import RichText from "./RichText";

export const SECTION_LABELS: Record<SectionType, { label: string; help: string }> = {
  hero: { label: "Hero (page heading)", help: "Big heading (H1) at the top with intro text, a button and an image." },
  richtext: { label: "Text block", help: "A heading and free text with the full editor (paragraphs, lists, links, images)." },
  cards: { label: "Cards grid", help: "Boxes in a grid, each with a title, a line of text and an optional image. E.g. services, property types." },
  checklist: { label: "Checklist", help: "A list with check marks. E.g. areas we serve." },
  steps: { label: "Numbered steps", help: "Numbered boxes with a title and text. E.g. how the process works." },
  image: { label: "Image", help: "A heading and one large image, e.g. a process diagram." },
  faq: { label: "FAQ", help: "Questions and answers. Google also reads them as FAQ structured data." },
  cta: { label: "Call to action", help: "A dark band with a heading, text and a button (e.g. Contact us)." },
};

export const newId = () => Math.random().toString(36).slice(2, 10);

export function newSection(type: SectionType, init: Partial<Section> = {}): Section {
  const base: Section = { id: newId(), type, heading: "" };
  if (type === "hero") Object.assign(base, { button_label: "Get a Free Quote", button_url: "/contact/" });
  if (type === "cta") Object.assign(base, { button_label: "Contact PAJASA", button_url: "/contact/" });
  if (type === "cards") Object.assign(base, { columns: 3, items: [{ title: "", text: "" }] });
  if (type === "steps" || type === "faq" || type === "checklist") Object.assign(base, { items: [{ title: "", text: "" }] });
  return { ...base, ...init };
}

const items = (n: number, titles: string[] = []) => Array.from({ length: n }, (_, i) => ({ title: titles[i] || "", text: "" }));

/** Ready-made layouts so a new page starts with the right sections */
export const PRESETS: { key: string; label: string; make: () => Section[] }[] = [
  { key: "blank", label: "Blank page (one text block)", make: () => [newSection("richtext")] },
  {
    key: "service-city",
    label: "Service page for a city (e.g. Property Management – Delhi)",
    make: () => [
      newSection("hero", { heading: "Property Management Company in {City}", subheading: "Free consultation • Easy process • Professional property management" }),
      newSection("cards", { heading: "Property Management Services in {City}", items: items(5, ["Tenant Management", "Monthly Rent Collection", "Property Maintenance", "Legal & Documentation", "Transparent Communication"]) }),
      newSection("checklist", { heading: "Areas We Serve in {City}", items: items(6) }),
      newSection("cards", { heading: "Types of Properties We Manage in {City}", items: items(6, ["Service Apartments", "Residential Property", "Corporate Spaces", "Luxury Hotels", "Private Villa", "Luxury Stays"]) }),
      newSection("richtext", { heading: "Property Management in {City}" }),
      newSection("steps", { heading: "Steps in Property Management Services in {City}", items: items(5) }),
      newSection("richtext", { heading: "Why Choose PAJASA for Property Management in {City}?", background: "cream" }),
      newSection("image", { heading: "How the PAJASA Property Management Process Works" }),
      newSection("faq", { heading: "FAQ – Property Management in {City}", items: items(4) }),
      newSection("cta", { heading: "Ready to Simplify Your Property Management?" }),
    ],
  },
];

type Pick = { section: number; item?: number } | null;

export default function SectionsEditor({ sections, onChange }: { sections: Section[]; onChange: (s: Section[]) => void }) {
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState<SectionType>("richtext");
  const [pick, setPick] = useState<Pick>(null);

  const update = (i: number, patch: Partial<Section>) => onChange(sections.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const remove = (i: number) => {
    if (!confirm(`Remove the "${SECTION_LABELS[sections[i].type].label}" section${sections[i].heading ? ` "${sections[i].heading}"` : ""}?`)) return;
    onChange(sections.filter((_, j) => j !== i));
  };
  const duplicate = (i: number) => {
    const copy = { ...JSON.parse(JSON.stringify(sections[i])), id: newId() };
    onChange([...sections.slice(0, i + 1), copy, ...sections.slice(i + 1)]);
  };
  const toggle = (id: string) => { const n = new Set(closed); n.has(id) ? n.delete(id) : n.add(id); setClosed(n); };

  const setItem = (i: number, k: number, patch: Partial<SectionItem>) =>
    update(i, { items: (sections[i].items || []).map((it, j) => (j === k ? { ...it, ...patch } : it)) });
  const addItem = (i: number) => update(i, { items: [...(sections[i].items || []), { title: "", text: "" }] });
  const removeItem = (i: number, k: number) => update(i, { items: (sections[i].items || []).filter((_, j) => j !== k) });
  const moveItem = (i: number, k: number, d: number) => {
    const list = [...(sections[i].items || [])];
    const j = k + d;
    if (j < 0 || j >= list.length) return;
    [list[k], list[j]] = [list[j], list[k]];
    update(i, { items: list });
  };

  // Called as a plain function (not as a JSX component), so its inputs keep focus while typing
  const imageField = ({ url, alt, onPick, onAlt, onClear, small }: { url?: string; alt?: string; onPick: () => void; onAlt: (v: string) => void; onClear: () => void; small?: boolean }) => (
    <div className="flex items-start gap-3">
      {url ? <img src={url} alt="" className={`${small ? "h-14 w-14" : "h-24 w-36"} shrink-0 rounded border object-cover`} />
        : <button type="button" onClick={onPick} className={`${small ? "h-14 w-14" : "h-24 w-36"} grid shrink-0 place-items-center rounded border border-dashed border-[#D4D4D4] text-[#666666] hover:border-brand hover:text-accent`}><ImagePlus size={small ? 18 : 22} /></button>}
      <div className="min-w-0 flex-1 space-y-1">
        {url && <input className="input" placeholder="Image alt text (describe the image)" value={alt || ""} onChange={(e) => onAlt(e.target.value)} />}
        <div className="flex gap-3 text-xs">
          <button type="button" className="link" onClick={onPick}>{url ? "Change image" : "Select image"}</button>
          {url && <button type="button" className="link-danger" onClick={onClear}>Remove</button>}
        </div>
      </div>
    </div>
  );

  const field = (label: string, el: React.ReactNode, hint?: string) => (
    <div>
      <label className="label">{label}</label>
      {el}
      {hint && <p className="mt-1 text-xs text-[#666666]">{hint}</p>}
    </div>
  );

  function body(s: Section, i: number) {
    const heading = field(s.type === "hero" ? "Page heading (H1)" : "Section heading (H2)",
      <input className="input !py-2 font-semibold" value={s.heading || ""} onChange={(e) => update(i, { heading: e.target.value })} />);
    const button = (
      <div className="grid gap-3 sm:grid-cols-2">
        {field("Button text", <input className="input" value={s.button_label || ""} onChange={(e) => update(i, { button_label: e.target.value })} />, "Leave empty for no button.")}
        {field("Button link", <input className="input" placeholder="/contact/" value={s.button_url || ""} onChange={(e) => update(i, { button_url: e.target.value })} />)}
      </div>
    );
    const intro = field("Intro text (optional)", <textarea className="input" rows={2} value={s.text || ""} onChange={(e) => update(i, { text: e.target.value })} />);
    const itemsList = (kind: "cards" | "steps" | "faq") => (
      <div>
        <label className="label">{kind === "faq" ? "Questions" : kind === "steps" ? "Steps" : "Cards"} ({(s.items || []).length})</label>
        <div className="space-y-2">
          {(s.items || []).map((it, k) => (
            <div key={k} className="rounded border border-[#E8E8E8] bg-[#FAFAF8] p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#666666]">
                <span>{kind === "faq" ? `Question ${k + 1}` : kind === "steps" ? `Step ${k + 1}` : `Card ${k + 1}`}</span>
                <span className="flex gap-1">
                  <button type="button" className="rounded p-1 hover:bg-white disabled:opacity-30" disabled={k === 0} onClick={() => moveItem(i, k, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
                  <button type="button" className="rounded p-1 hover:bg-white disabled:opacity-30" disabled={k === (s.items || []).length - 1} onClick={() => moveItem(i, k, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
                  <button type="button" className="rounded p-1 text-[#b32d2e] hover:bg-white" onClick={() => removeItem(i, k)} aria-label="Remove"><X size={14} /></button>
                </span>
              </div>
              <div className="space-y-2">
                <input className="input" placeholder={kind === "faq" ? "Question" : "Title"} value={it.title || ""} onChange={(e) => setItem(i, k, { title: e.target.value })} />
                <textarea className="input" rows={kind === "faq" ? 3 : 2} placeholder={kind === "faq" ? "Answer" : "Text (optional)"} value={it.text || ""} onChange={(e) => setItem(i, k, { text: e.target.value })} />
                {kind === "cards" &&
                  imageField({ small: true, url: it.image_url, alt: it.image_alt, onPick: () => setPick({ section: i, item: k }), onAlt: (v) => setItem(i, k, { image_alt: v }), onClear: () => setItem(i, k, { image_url: "", image_alt: "" }) })}
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn mt-2" onClick={() => addItem(i)}><Plus size={14} /> Add {kind === "faq" ? "question" : kind === "steps" ? "step" : "card"}</button>
      </div>
    );

    switch (s.type) {
      case "hero":
        return <>
          {heading}
          {field("Intro text", <RichText value={s.text || ""} onChange={(v) => update(i, { text: v })} />)}
          {field("Small line under the text (optional)", <input className="input" value={s.subheading || ""} onChange={(e) => update(i, { subheading: e.target.value })} />, "E.g. “Free consultation • Easy process”.")}
          {button}
          {field("Image (optional)", imageField({ url: s.image_url, alt: s.image_alt, onPick: () => setPick({ section: i }), onAlt: (v) => update(i, { image_alt: v }), onClear: () => update(i, { image_url: "", image_alt: "" }) }))}
        </>;
      case "richtext":
        return <>{heading}{field("Text", <RichText value={s.html || ""} onChange={(v) => update(i, { html: v })} />)}</>;
      case "cards":
        return <>
          {heading}{intro}
          {field("Cards per row (desktop)", <select className="input !w-32" value={s.columns || 3} onChange={(e) => update(i, { columns: Number(e.target.value) })}>
            {[2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</select>)}
          {itemsList("cards")}
        </>;
      case "checklist":
        return <>
          {heading}{intro}
          {field("Items (one per line)", <textarea className="input" rows={Math.max(4, (s.items || []).length + 1)}
            value={(s.items || []).map((it) => it.title || "").join("\n")}
            onChange={(e) => update(i, { items: e.target.value.split("\n").map((title) => ({ title })) })} />)}
        </>;
      case "steps":
        return <>{heading}{intro}{itemsList("steps")}</>;
      case "image":
        return <>
          {heading}
          {field("Image", imageField({ url: s.image_url, alt: s.image_alt, onPick: () => setPick({ section: i }), onAlt: (v) => update(i, { image_alt: v }), onClear: () => update(i, { image_url: "", image_alt: "" }) }))}
          {field("Caption (optional)", <input className="input" value={s.caption || ""} onChange={(e) => update(i, { caption: e.target.value })} />)}
        </>;
      case "faq":
        return <>{heading}{itemsList("faq")}</>;
      case "cta":
        return <>{heading}{field("Text", <textarea className="input" rows={2} value={s.text || ""} onChange={(e) => update(i, { text: e.target.value })} />)}{button}</>;
    }
  }

  return (
    <div className="space-y-3">
      {sections.length > 1 && (
        <div className="flex justify-end gap-3 text-xs">
          <button type="button" className="link" onClick={() => setClosed(new Set())}>Expand all</button>
          <button type="button" className="link" onClick={() => setClosed(new Set(sections.map((s) => s.id)))}>Collapse all</button>
        </div>
      )}
      {sections.length === 0 && <div className="card p-6 text-center text-sm text-[#666666]">This page has no sections yet. Add one below.</div>}
      {sections.map((s, i) => {
        const open = !closed.has(s.id);
        return (
          <div key={s.id} className="card">
            <div className="flex items-center gap-2 border-b border-[#E8E8E8] px-3 py-2">
              <button type="button" onClick={() => toggle(s.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                <span className="rounded bg-[#FEF3E2] px-2 py-0.5 text-xs font-semibold text-accent">{SECTION_LABELS[s.type].label}</span>
                <span className="truncate text-sm font-semibold">{s.heading || <span className="font-normal text-[#999]">No heading</span>}</span>
              </button>
              {s.type !== "cta" && <select className="input !w-auto !py-0.5 text-xs" title="Background" value={s.background || "white"} onChange={(e) => update(i, { background: e.target.value as Section["background"] })}>
                <option value="white">White</option><option value="cream">Cream</option>
              </select>}
              <button type="button" className="rounded p-1 hover:bg-[#FAFAF8] disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} title="Move up"><ArrowUp size={16} /></button>
              <button type="button" className="rounded p-1 hover:bg-[#FAFAF8] disabled:opacity-30" disabled={i === sections.length - 1} onClick={() => move(i, 1)} title="Move down"><ArrowDown size={16} /></button>
              <button type="button" className="rounded p-1 hover:bg-[#FAFAF8]" onClick={() => duplicate(i)} title="Duplicate"><Copy size={16} /></button>
              <button type="button" className="rounded p-1 text-[#b32d2e] hover:bg-[#FAFAF8]" onClick={() => remove(i)} title="Remove"><Trash2 size={16} /></button>
            </div>
            {open && <div className="space-y-4 p-4">{body(s, i)}</div>}
          </div>
        );
      })}

      <div className="card flex flex-wrap items-center gap-2 p-3">
        <span className="text-sm font-semibold">Add section:</span>
        <select className="input !w-auto" value={adding} onChange={(e) => setAdding(e.target.value as SectionType)}>
          {(Object.keys(SECTION_LABELS) as SectionType[]).map((t) => <option key={t} value={t}>{SECTION_LABELS[t].label}</option>)}
        </select>
        <button type="button" className="btn" onClick={() => onChange([...sections, newSection(adding)])}><Plus size={14} /> Add</button>
        <span className="w-full text-xs text-[#666666]">{SECTION_LABELS[adding].help}</span>
      </div>

      {pick && <MediaPicker onClose={() => setPick(null)} onSelect={(m) => {
        if (pick.item === undefined) update(pick.section, { image_url: m.url, image_alt: m.alt_text || "" });
        else setItem(pick.section, pick.item, { image_url: m.url, image_alt: m.alt_text || "" });
        setPick(null);
      }} />}
    </div>
  );
}
