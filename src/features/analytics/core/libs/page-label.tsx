export function pageLabelFromPath(path: string) {
  if (path === "/") return "Homepage";
  if (path.startsWith("/products")) return "Product";
  if (path.startsWith("/collections")) return "Collection";
  if (path.startsWith("/blog")) return "Blog";
  return "Page";
}

// Tracking params (utm_*, fbclid, gclid, etc) can make a path hundreds of
// characters long, blowing out table rows. Drop the query string entirely
// for display — the full path (with params) stays available via title
// attribute for anyone who needs it.
export function displayPath(path: string) {
  const queryIndex = path.indexOf("?");
  return queryIndex === -1 ? path : path.slice(0, queryIndex) || "/";
}
