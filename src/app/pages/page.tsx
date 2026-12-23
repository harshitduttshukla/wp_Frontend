"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Page } from "@/lib/api";
import { pagePublicUrl } from "@/lib/publicPageUrl";

type Row = Pick<Page, "id" | "title" | "path" | "status" | "is_system" | "seo" | "seo_defaults" | "updated_at">;
type Counts = { custom: number; publish: number; draft: number; system: number };

/** WordPress-style "Pages" list: pages built in the dashboard plus the website's built-in pages (SEO only) */
export default function PagesList() {
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");

  const load = () => api<{ items: Row[]; counts: Counts }>(`/api/pages?status=${status}&q=${encodeURIComponent(q)}`)
    .then((r) => { setRows(r.items); setCounts(r.counts); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [status, q]); // eslint-disable-line

  async function remove(p: Row) {
    if (!confirm(`Delete the page "${p.title}"? This cannot be undone.`)) return;
    await api(`/api/pages/${p.id}`, { method: "DELETE" }).catch((e) => setErr(e.message));
    load();
  }
  async function duplicate(p: Row) {
    try { const c = await api<Page>(`/api/pages/${p.id}/clone`, { method: "POST" }); window.location.href = `/pages/${c.id}`; }
    catch (e: any) { setErr(e.message); }
  }

  const tabs: [string, string, number | undefined][] = [
    ["", "All", counts ? counts.custom + counts.system : undefined],
    ["publish", "Published", counts?.publish],
    ["draft", "Drafts", counts?.draft],
    ["system", "Built-in website pages", counts?.system],
  ];

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <h1 className="text-2xl font-normal">Pages</h1>
        <Link href="/pages/new" className="btn">Add New Page</Link>
      </div>
      {err && <div className="mb-4 border-l-4 border-[#d63638] bg-white p-3">{err}</div>}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2 text-sm">
          {tabs.map(([v, l, n], i) => (
            <span key={v}>
              <button onClick={() => setStatus(v)} className={status === v ? "font-semibold" : "link"}>{l}</button>
              {n !== undefined && <span className="text-[#666666]"> ({n})</span>}
              {i < tabs.length - 1 && <span className="ml-2 text-[#a7aaad]">|</span>}
            </span>
          ))}
        </div>
        <input className="input max-w-xs" placeholder="Search Pages" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E8E8E8]">
            <tr><th className="p-2">Title</th><th className="p-2">URL</th><th className="p-2">Meta title</th><th className="p-2">Meta description</th><th className="p-2">Last updated</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="p-3 text-[#666666]">No pages found.</td></tr>}
            {rows.map((p, i) => {
              const url = p.status === "publish" ? pagePublicUrl(p.path) : null;
              const hasTitle = !!p.seo?.title, hasDesc = !!p.seo?.description;
              return (
                <tr key={p.id} className={`group align-top ${i % 2 ? "" : "bg-[#FAFAF8]"}`}>
                  <td className="p-2">
                    <Link href={`/pages/${p.id}`} className="font-semibold text-accent hover:underline">{p.title || "(no title)"}</Link>
                    {p.is_system ? <span className="font-semibold text-[#666666]"> — Built-in</span> : p.status === "draft" && <span className="font-semibold text-[#666666]"> — Draft</span>}
                    <div className="mt-1 flex gap-2 text-xs md:opacity-0 md:group-hover:opacity-100">
                      <Link href={`/pages/${p.id}`} className="link">{p.is_system ? "Edit SEO" : "Edit"}</Link>
                      {url && <>|<a href={url} target="_blank" rel="noopener noreferrer" className="link">View</a></>}
                      {!p.is_system && <>|<button className="link" onClick={() => duplicate(p)}>Duplicate</button>|<button className="link-danger" onClick={() => remove(p)}>Trash</button></>}
                    </div>
                  </td>
                  <td className="p-2 text-[#666666]">/{p.path}{p.path ? "/" : ""}</td>
                  <td className="p-2">{hasTitle ? <span className="text-[#16a34a]">✓ Set</span> : <span className="text-[#666666]">Default</span>}</td>
                  <td className="p-2">{hasDesc ? <span className="text-[#16a34a]">✓ Set</span> : <span className={p.is_system ? "text-[#666666]" : "text-[#d63638]"}>{p.is_system ? "Default" : "Missing"}</span>}</td>
                  <td className="p-2 text-[#666666]">{new Date(p.updated_at).toLocaleString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
