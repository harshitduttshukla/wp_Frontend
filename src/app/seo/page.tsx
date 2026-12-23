"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { api, Paged } from "@/lib/api";
import { CharCount, resolveVars } from "@/components/SeoBox";

type Kind = "pages" | "posts" | "listings" | "cities" | "areas";
type Row = { id: number; name: string; path: string; status: string; seo_title: string; seo_description: string; is_system?: boolean; seo_defaults?: { title?: string; description?: string } };

const KINDS: { key: Kind; label: string; editHref: (r: Row) => string }[] = [
  { key: "pages", label: "Pages", editHref: (r) => `/pages/${r.id}` },
  { key: "posts", label: "Posts", editHref: (r) => `/posts/${r.id}` },
  { key: "listings", label: "Listings", editHref: (r) => `/listings/${r.id}` },
  { key: "cities", label: "Cities", editHref: () => `/taxonomy/listing-city` },
  { key: "areas", label: "Areas", editHref: () => `/taxonomy/listing-area` },
];
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://pajasawebsite.vercel.app").replace(/\/$/, "");

/** Edit meta title and meta description of every page, post, listing, city and area in one place */
export default function SeoManager() {
  const [kind, setKind] = useState<Kind>("pages");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [missing, setMissing] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<Row> | null>(null);
  const [edits, setEdits] = useState<Record<number, { title: string; description: string }>>({});
  const [saving, setSaving] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const dirtyCount = Object.keys(edits).length;
  const load = () => api<Paged<Row>>(`/api/seo/${kind}?q=${encodeURIComponent(q)}&missing=${missing}&page=${page}&per_page=25`)
    .then((r) => { setData(r); setEdits({}); }).catch((e) => setMsg({ ok: false, text: e.message }));
  useEffect(() => { load(); }, [kind, q, missing, page]); // eslint-disable-line

  // Switching tab/page drops unsaved edits: ask first
  const guard = (fn: () => void) => () => { if (!dirtyCount || confirm(`Discard ${dirtyCount} unsaved change(s)?`)) fn(); };

  const value = (r: Row) => edits[r.id] || { title: r.seo_title, description: r.seo_description };
  function edit(r: Row, patch: Partial<{ title: string; description: string }>) {
    const next = { ...value(r), ...patch };
    const n = { ...edits };
    if (next.title === r.seo_title && next.description === r.seo_description) delete n[r.id]; else n[r.id] = next;
    setEdits(n);
  }

  async function saveRow(r: Row) {
    const v = edits[r.id];
    if (!v) return true;
    setSaving((s) => new Set(s).add(r.id));
    try {
      const out = await api<Row>(`/api/seo/${kind}/${r.id}`, { method: "PUT", body: JSON.stringify(v) });
      setData((d) => d && { ...d, items: d.items.map((x) => (x.id === r.id ? { ...x, seo_title: out.seo_title, seo_description: out.seo_description } : x)) });
      setEdits((e) => { const n = { ...e }; delete n[r.id]; return n; });
      return true;
    } catch (e: any) { setMsg({ ok: false, text: `${r.name}: ${e.message}` }); return false; }
    finally { setSaving((s) => { const n = new Set(s); n.delete(r.id); return n; }); }
  }
  async function saveAll() {
    const rows = (data?.items || []).filter((r) => edits[r.id]);
    let ok = 0;
    for (const r of rows) if (await saveRow(r)) ok++;
    if (ok) setMsg({ ok: true, text: `Saved ${ok} item(s). The website updates within a few minutes.` });
  }

  const current = KINDS.find((k) => k.key === kind)!;

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-normal">SEO Meta Titles &amp; Descriptions</h1>
        <button className="btn-primary" disabled={!dirtyCount} onClick={saveAll}>Save all changes{dirtyCount ? ` (${dirtyCount})` : ""}</button>
      </div>
      <p className="mb-4 text-sm text-[#666666]">Edit the title and description Google shows for each page. Leave a field empty to use the website’s default. Best length: title 30–60, description 120–156 characters.</p>
      {msg && <div className={`mb-4 flex justify-between border-l-4 bg-white p-3 shadow-sm ${msg.ok ? "border-[#16a34a]" : "border-[#d63638]"}`}>{msg.text}<button onClick={() => setMsg(null)} className="text-[#787c82]">✕</button></div>}

      <div className="mb-3 flex flex-wrap gap-1 border-b border-[#E8E8E8]">
        {KINDS.map((k) => (
          <button key={k.key} onClick={guard(() => { setKind(k.key); setPage(1); })}
            className={`-mb-px rounded-t border px-4 py-2 text-sm ${kind === k.key ? "border-[#E8E8E8] border-b-white bg-white font-semibold" : "border-transparent text-accent hover:text-brandhover"}`}>
            {k.label}
          </button>
        ))}
      </div>

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <select className="input !w-auto" value={missing} onChange={(e) => guard(() => { setMissing(e.target.value); setPage(1); })()}>
            <option value="">All</option>
            <option value="title">Missing meta title</option>
            <option value="description">Missing meta description</option>
          </select>
          <span className="text-[#666666]">{data ? `${data.total} item(s)` : ""}</span>
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); guard(() => { setPage(1); setQ(search); })(); }}>
          <input className="input !w-64" placeholder={`Search ${current.label.toLowerCase()}`} value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn">Search</button>
        </form>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-[#E8E8E8]">
            <tr><th className="w-[24%] p-2">Name / URL</th><th className="w-[30%] p-2">Meta title</th><th className="p-2">Meta description</th><th className="w-20 p-2" /></tr>
          </thead>
          <tbody>
            {data?.items.length === 0 && <tr><td colSpan={4} className="p-3 text-[#666666]">Nothing found.</td></tr>}
            {data?.items.map((r, i) => {
              const v = value(r);
              const changed = !!edits[r.id];
              const tLen = resolveVars(v.title, r.name).length, dLen = resolveVars(v.description, r.name).length;
              return (
                <tr key={r.id} className={`align-top ${changed ? "bg-[#FEF3E2]" : i % 2 ? "" : "bg-[#FAFAF8]"}`}>
                  <td className="p-2">
                    <Link href={current.editHref(r)} className="font-semibold text-accent hover:underline">{r.name || "(no title)"}</Link>
                    {r.status !== "publish" && <span className="text-xs font-semibold text-[#666666]"> — {r.status}</span>}
                    {r.is_system && <span className="text-xs font-semibold text-[#666666]"> — Built-in</span>}
                    <a href={`${SITE}/${r.path}${r.path ? "/" : ""}`} target="_blank" rel="noopener noreferrer" className="mt-0.5 flex items-center gap-1 break-all text-xs text-[#666666] hover:text-accent">
                      /{r.path}{r.path ? "/" : ""} <ExternalLink size={11} className="shrink-0" />
                    </a>
                  </td>
                  <td className="p-2">
                    <input className="input" value={v.title} placeholder={r.seo_defaults?.title || "Default title"} onChange={(e) => edit(r, { title: e.target.value })} />
                    <div className="mt-0.5 flex justify-between gap-2">
                      <span className="truncate text-[11px] text-[#666666]">{v.title.includes("%%") ? `Shows as: ${resolveVars(v.title, r.name)}` : ""}</span>
                      <CharCount len={tLen} min={30} max={60} />
                    </div>
                  </td>
                  <td className="p-2">
                    <textarea className="input" rows={2} value={v.description} placeholder={r.seo_defaults?.description || "No description: Google picks text from the page"} onChange={(e) => edit(r, { description: e.target.value })} />
                    <div className="text-right"><CharCount len={dLen} min={120} max={156} /></div>
                  </td>
                  <td className="p-2">
                    <button className="btn w-full justify-center" disabled={!changed || saving.has(r.id)} onClick={async () => { if (await saveRow(r)) setMsg({ ok: true, text: `Saved "${r.name}".` }); }}>
                      {saving.has(r.id) ? "…" : "Save"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {data && data.pages > 1 && (
        <div className="mt-3 flex items-center justify-end gap-1 text-sm text-[#666666]">
          <button className="btn !px-2" disabled={page <= 1} onClick={guard(() => setPage(page - 1))}>‹ Prev</button>
          <span className="mx-2">Page {page} of {data.pages}</span>
          <button className="btn !px-2" disabled={page >= data.pages} onClick={guard(() => setPage(page + 1))}>Next ›</button>
        </div>
      )}
    </div>
  );
}
