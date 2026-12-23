"use client";
import Box from "./Box";

export function Meter({ len, min, max }: { len: number; min: number; max: number }) {
  const pct = Math.min(100, (len / max) * 100);
  const color = len === 0 ? "bg-[#E8E8E8]" : len < min ? "bg-brand" : len <= max ? "bg-[#16a34a]" : "bg-[#d63638]";
  return <div className="mt-1 h-1.5 rounded bg-[#E8E8E8]"><div className={`h-1.5 rounded ${color}`} style={{ width: `${pct}%` }} /></div>;
}

/** Character count next to a field, coloured like the meter */
export function CharCount({ len, min, max }: { len: number; min: number; max: number }) {
  const color = len === 0 ? "text-[#666666]" : len < min ? "text-accent" : len <= max ? "text-[#16a34a]" : "text-[#d63638]";
  return <span className={`text-xs font-normal ${color}`}>{len} / {max}</span>;
}

/** Shows Yoast variables imported from WordPress (%%term_title%% …) as the website will output them */
export function resolveVars(text: string, name: string) {
  if (!text.includes("%%")) return text;
  return text.replace(/%%(term_title|title)%%/g, name).replace(/%%sep%%/g, "-")
    .replace(/%%sitename%%/g, "PAJASA Service Apartments").replace(/%%\w+%%/g, "").replace(/\s+/g, " ").trim();
}

type Props = {
  seo: Record<string, string>; onChange: (s: Record<string, string>) => void;
  /** Page/post name: used for %%title%% and as the fallback title */
  title: string;
  /** Slug field shown only when setSlug is given */
  slug?: string; setSlug?: (s: string) => void;
  /** URL path shown in the Google preview ("in/mumbai"); defaults to the slug */
  path?: string;
  fallbackDesc?: string; image?: string | null;
  /** What the website shows when the SEO title / description is left empty */
  defaultTitle?: string; defaultDescription?: string;
  hideKeyphrase?: boolean;
  boxTitle?: string;
};

/** Yoast-style SEO box: focus keyphrase, Google preview, SEO title, slug, meta description. */
export default function SeoBox({ seo, onChange, title, slug, setSlug, path, fallbackDesc, image, defaultTitle, defaultDescription, hideKeyphrase, boxTitle = "SEO" }: Props) {
  const set = (k: string, v: string) => onChange({ ...seo, [k]: v });
  const seoTitle = resolveVars(seo.title || defaultTitle || title || "Post title", title);
  const desc = resolveVars(seo.description || defaultDescription || fallbackDesc || "Please provide a meta description by editing the snippet below. If you don't, Google will try to find a relevant part of your post to show in the search results.", title);
  const date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const kp = (seo.keyphrase || "").trim().toLowerCase();
  const urlPath = path ?? slug ?? "";
  const checks = kp ? [
    ["Keyphrase in SEO title", seoTitle.toLowerCase().includes(kp)],
    ["Keyphrase in meta description", (seo.description || "").toLowerCase().includes(kp)],
    ["Keyphrase in URL", urlPath.toLowerCase().includes(kp.replace(/\s+/g, "-"))],
  ] as const : [];
  const titleLen = resolveVars(seo.title || "", title).length;
  const descLen = resolveVars(seo.description || "", title).length;

  return (
    <Box title={boxTitle}>
      <div className="max-w-2xl space-y-4">
        {!hideKeyphrase && (
          <div>
            <label className="mb-1 block text-sm font-semibold">Focus keyphrase</label>
            <input className="input" placeholder="Type here" value={seo.keyphrase || ""} onChange={(e) => set("keyphrase", e.target.value)} />
            <p className="mt-1 text-xs text-[#666666]">The main word or phrase you want this page to be found for.</p>
            {checks.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-xs">
                {checks.map(([label, ok]) => <li key={label} className={ok ? "text-[#16a34a]" : "text-[#d63638]"}>{ok ? "●" : "○"} {label}</li>)}
              </ul>
            )}
          </div>
        )}
        <div>
          <p className="mb-2 text-sm font-semibold">Google preview</p>
          <div className="rounded-lg border border-[#E8E8E8] p-4 shadow-sm">
            <div className="text-sm">PAJASA Service Apartments</div>
            <div className="text-xs text-[#666666]">www.pajasaapartments.com{urlPath ? ` › ${urlPath.split("/").filter(Boolean).join(" › ")}` : ""}</div>
            <div className="mt-1 text-lg leading-snug text-[#1a0dab]">{seoTitle.length > 65 ? seoTitle.slice(0, 62) + "…" : seoTitle}</div>
            <div className="mt-1 flex gap-3">
              <p className="flex-1 text-sm text-[#4d5156]"><span className="text-[#70757a]">{date} - </span>{desc.length > 160 ? desc.slice(0, 157) + "…" : desc}</p>
              {image && <img src={image} alt="" className="h-20 w-20 shrink-0 rounded object-cover" />}
            </div>
          </div>
        </div>
        <div>
          <label className="mb-1 flex items-center justify-between text-sm font-semibold">Meta title (SEO title) <CharCount len={titleLen} min={30} max={60} /></label>
          <input className="input" placeholder={defaultTitle || title} value={seo.title || ""} onChange={(e) => set("title", e.target.value)} />
          <Meter len={titleLen || resolveVars(defaultTitle || title, title).length} min={30} max={60} />
          <p className="mt-1 text-xs text-[#666666]">Best 30–60 characters. Leave empty to use the default shown in grey.</p>
        </div>
        {setSlug && (
          <div>
            <label className="mb-1 block text-sm font-semibold">Slug</label>
            <input className="input" placeholder="auto from title" value={slug || ""} onChange={(e) => setSlug(e.target.value)} />
          </div>
        )}
        <div>
          <label className="mb-1 flex items-center justify-between text-sm font-semibold">Meta description <CharCount len={descLen} min={120} max={156} /></label>
          <textarea className="input" rows={3} placeholder={defaultDescription || ""} value={seo.description || ""} onChange={(e) => set("description", e.target.value)} />
          <Meter len={descLen} min={120} max={156} />
          <p className="mt-1 text-xs text-[#666666]">Best 120–156 characters.</p>
        </div>
      </div>
    </Box>
  );
}
