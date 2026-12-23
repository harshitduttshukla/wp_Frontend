const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pajasawebsite.vercel.app").replace(/\/$/, "");

function urlForPath(path: string): string | null {
  const clean = path.trim().replace(/^\/+|\/+$/g, "");
  if (!clean || clean.split("/").some((part) => part === "." || part === "..")) return null;
  return `${SITE_URL}/${clean}/`;
}

export function listingPublicUrl(slug: string, customUri?: string): string | null {
  return urlForPath(customUri || (slug ? `properties/${slug}` : ""));
}

export function postPublicUrl(slug: string, customUri?: string): string | null {
  const path = customUri?.startsWith("blog/") ? customUri : slug ? `blog/${slug}` : "";
  return urlForPath(path);
}

export function termPublicUrl(taxonomy: string, customUri: string): string | null {
  if (taxonomy !== "listing-city" && taxonomy !== "listing-area") return null;
  return urlForPath(customUri);
}

/** Live URL of a dashboard-built page ("" is the home page) */
export function pagePublicUrl(path: string): string | null {
  return path ? urlForPath(path) : `${SITE_URL}/`;
}

