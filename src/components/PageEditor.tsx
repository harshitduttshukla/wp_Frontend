"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Lock } from "lucide-react";
import { api, Page, Section } from "@/lib/api";
import { pagePublicUrl } from "@/lib/publicPageUrl";
import MediaPicker from "./MediaPicker";
import SeoBox from "./SeoBox";
import SectionsEditor, { PRESETS } from "./SectionsEditor";

const slugify = (s: string) => s.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/** "Our Services / Delhi/" -> "our-services/delhi" (same rule as the server) */
const cleanPath = (p: string) => p.split("/").map((s) => slugify(s)).filter(Boolean).join("/");

type Form = { title: string; path: string; sections: Section[]; featured_media_id: number | null; seo: Record<string, string> };

export default function PageEditor({ id }: { id?: string }) {
  const router = useRouter();
  const [form, setForm] = useState<Form>({ title: "", path: "", sections: [], featured_media_id: null, seo: {} });
  const [page, setPage] = useState<Page | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [status, setStatus] = useState<"draft" | "publish">("draft");
  const [pathTouched, setPathTouched] = useState(false);
  const [allPages, setAllPages] = useState<Pick<Page, "id" | "title" | "path" | "is_system">[]>([]);
  const [preset, setPreset] = useState("");
  const [picker, setPicker] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    api<{ items: Page[] }>("/api/pages").then((r) => setAllPages(r.items)).catch(() => {});
    if (!id) return;
    api<Page>(`/api/pages/${id}`).then((p) => {
      setPage(p);
      setForm({ title: p.title, path: p.path, sections: p.sections || [], featured_media_id: p.featured_media_id, seo: p.seo || {} });
      setImage(p.featured_image_url || null);
      setStatus(p.status);
      setPathTouched(true);
    }).catch((e) => setMsg({ ok: false, text: e.message }));
  }, [id]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const change = (patch: Partial<Form>) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); };
  const system = !!page?.is_system;
  const path = cleanPath(form.path);
  // Parent = the longest other page whose URL is a prefix of this one
  const parents = allPages.filter((p) => p.id !== page?.id && p.path && !p.is_system);
  const parentPath = useMemo(() => parents.map((p) => p.path).filter((pp) => path.startsWith(pp + "/")).sort((a, b) => b.length - a.length)[0] || "", [parents, path]);
  const lastSegment = path.split("/").pop() || "";

  function setTitle(title: string) {
    // New pages: the URL follows the title until it is edited by hand
    change(pathTouched ? { title } : { title, path: [parentPath, slugify(title)].filter(Boolean).join("/") });
  }
  function setParent(pp: string) {
    setPathTouched(true);
    change({ path: [pp, lastSegment || slugify(form.title)].filter(Boolean).join("/") });
  }
  function applyPreset(key: string) {
    const p = PRESETS.find((x) => x.key === key);
    if (!p) return;
    if (form.sections.length && !confirm("Replace the current sections with this layout?")) return;
    change({ sections: p.make() });
    setPreset("");
  }

  async function save(newStatus: "draft" | "publish") {
    if (!system && !form.title.trim()) return setMsg({ ok: false, text: "Title is required." });
    const placeholders = JSON.stringify(form.sections).match(/\{City\}/g);
    if (newStatus === "publish" && placeholders && !confirm(`The page still contains "{City}" ${placeholders.length} time(s). Publish anyway?`)) return;
    setSaving(true);
    try {
      const body = JSON.stringify({ ...form, path, status: newStatus });
      const p = id ? await api<Page>(`/api/pages/${id}`, { method: "PUT", body }) : await api<Page>("/api/pages", { method: "POST", body });
      setPage(p); setStatus(p.status); setForm((f) => ({ ...f, path: p.path })); setDirty(false);
      setMsg({ ok: true, text: system ? "SEO saved." : newStatus === "publish" ? "Page published." : "Draft saved." });
      if (!id) router.replace(`/pages/${p.id}`);
    } catch (e: any) { setMsg({ ok: false, text: e.message }); } finally { setSaving(false); }
  }

  async function trash() {
    if (!page || !confirm(`Delete the page "${page.title}"? This cannot be undone.`)) return;
    try { await api(`/api/pages/${page.id}`, { method: "DELETE" }); setDirty(false); router.push("/pages"); }
    catch (e: any) { setMsg({ ok: false, text: e.message }); }
  }

  const liveUrl = page && status === "publish" ? pagePublicUrl(page.path) : null;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-normal">{system ? "Edit Page SEO" : id ? "Edit Page" : "Add New Page"}</h1>
      {msg && <div className={`mb-4 flex justify-between border-l-4 bg-white p-3 shadow-sm ${msg.ok ? "border-[#16a34a]" : "border-[#d63638]"}`}>{msg.text}<button onClick={() => setMsg(null)} className="text-[#787c82]">✕</button></div>}
      {system && (
        <div className="mb-4 flex gap-2 rounded border border-[#F9C77A] bg-[#FEF3E2] p-4 text-sm">
          <Lock size={16} className="mt-0.5 shrink-0 text-accent" />
          <span>This page is built into the website code, so its content and URL can’t be changed here. You can edit its <b>meta title</b>, <b>meta description</b> and social image below.</span>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-4">
          <input className="input !py-2 !text-xl" placeholder="Add title" value={form.title} disabled={system} onChange={(e) => setTitle(e.target.value)} />
          <div className="flex flex-wrap items-center gap-1 text-sm text-[#666666]">
            <span className="font-semibold">Permalink:</span>
            <span>pajasaapartments.com/</span>
            {system ? <span className="text-charcoal">{page?.path}{page?.path ? "/" : ""}</span> : <>
              <input className="input !inline-block !w-auto min-w-[320px] flex-1 !py-0.5" value={form.path} placeholder="our-services/residential-property-management/delhi"
                onChange={(e) => { setPathTouched(true); change({ path: e.target.value }); }} onBlur={() => change({ path })} />
              <span>/</span>
            </>}
            {liveUrl && <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="link ml-2 inline-flex items-center gap-1">View page <ExternalLink size={13} /></a>}
          </div>

          {!system && (
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">Page content</h2>
                <div className="flex items-center gap-2">
                  <select className="input !w-auto !py-1 text-sm" value={preset} onChange={(e) => setPreset(e.target.value)}>
                    <option value="">Start from a layout…</option>
                    {PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                  </select>
                  <button type="button" className="btn" disabled={!preset} onClick={() => applyPreset(preset)}>Apply</button>
                </div>
              </div>
              {form.sections.length === 0 && (
                <p className="mb-2 text-sm text-[#666666]">Tip: choose “Service page for a city” above to get the same layout as the Property Management – Delhi page, then fill in the text. Replace <code>{"{City}"}</code> with the city name.</p>
              )}
              <SectionsEditor sections={form.sections} onChange={(sections) => change({ sections })} />
            </div>
          )}

          <SeoBox seo={form.seo} onChange={(seo) => change({ seo })} title={form.title} path={path} image={image}
            defaultTitle={system ? page?.seo_defaults?.title : `${form.title || "Page title"} | PAJASA`}
            defaultDescription={system ? page?.seo_defaults?.description : undefined} />
        </div>

        <div className="space-y-4">
          <div className="card">
            <h2 className="border-b p-3 font-semibold">Publish</h2>
            <div className="space-y-3 p-3 text-sm">
              <div>Status: <b>{system ? "Built-in page" : status === "publish" ? "Published" : "Draft"}</b>{dirty && <span className="ml-2 text-xs text-accent">• unsaved changes</span>}</div>
              {page && <div className="text-xs text-[#666666]">Last updated: {new Date(page.updated_at).toLocaleString()}</div>}
              {!system && status === "draft" && <p className="text-xs text-[#666666]">Drafts are not shown on the website. Publish to make the page live.</p>}
              {system ? (
                <button className="btn-primary w-full justify-center" disabled={saving} onClick={() => save("publish")}>Save SEO</button>
              ) : (
                <div className="flex justify-between gap-2">
                  <button className="btn" disabled={saving} onClick={() => save("draft")}>{status === "publish" ? "Switch to Draft" : "Save Draft"}</button>
                  <button className="btn-primary" disabled={saving} onClick={() => save("publish")}>{status === "publish" ? "Update" : "Publish"}</button>
                </div>
              )}
              {page && !system && <button className="link-danger text-xs" onClick={trash}>Move to Trash</button>}
            </div>
          </div>

          {!system && (
            <div className="card">
              <h2 className="border-b p-3 font-semibold">Page Attributes</h2>
              <div className="space-y-2 p-3 text-sm">
                <label className="label">Parent</label>
                <select className="input" value={parentPath} onChange={(e) => setParent(e.target.value)}>
                  <option value="">(no parent)</option>
                  {parents.map((p) => <option key={p.id} value={p.path}>{p.title} — /{p.path}/</option>)}
                </select>
                <p className="text-xs text-[#666666]">Puts this page’s URL under the parent’s URL. You can also type the full URL in the permalink.</p>
              </div>
            </div>
          )}

          <div className="card">
            <h2 className="border-b p-3 font-semibold">{system ? "Social share image" : "Featured image"}</h2>
            <div className="space-y-2 p-3 text-sm">
              {image && <img src={image} alt="" className="w-full border" />}
              <button className="link" onClick={() => setPicker(true)}>{image ? "Replace image" : "Set image"}</button>
              {image && <button className="link-danger block" onClick={() => { setImage(null); change({ featured_media_id: null }); }}>Remove image</button>}
              <p className="text-xs text-[#666666]">Shown when the page is shared on WhatsApp, LinkedIn, Facebook etc.</p>
            </div>
          </div>
        </div>
      </div>
      {picker && <MediaPicker onClose={() => setPicker(false)} onSelect={(m) => { setImage(m.url); change({ featured_media_id: m.id }); setPicker(false); }} />}
    </div>
  );
}
