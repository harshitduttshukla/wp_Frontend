import { ExternalLink } from "lucide-react";

export default function PublicPageLink({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" title={url}
      className="inline-flex min-w-0 items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-white hover:bg-white/10">
      <ExternalLink size={14} className="shrink-0" />
      <span className="truncate">Open live page</span>
    </a>
  );
}
