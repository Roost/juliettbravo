// Canonical browser destinations. Raw media and downloads keep their original URLs.
export const home = "/#/";
export const globeId = "jb.navigation.animated-globe-journey.v1";
export const handover = "/branding/logo/Start Here.html";
export const view = (kind,id) => home + kind + "/" + encodeURIComponent(id);
export const editor = id => id === globeId ? view("tool","globe") : view("edit",id);
// Old catalogue IDs and bookmarks use the previous folder names.
const formerFolders = new Map([
  ["Approved Logo","logo"], ["Graphic Language Study","graphic-language"],
  ["Hoodie Study","hoodies"], ["Iconography Study","iconography"],
  ["Imagery Study","imagery"], ["Social Studio v1","social"],
  ["Supporting Typeface Study","typefaces"],
].map(([name,folder])=>["Juliett Bravo - "+name,folder]));
export function currentBrandPath(path) {
  return path.replace(/^(\/branding\/)?([^/]+)(?=\/)/, (match,prefix,folder) =>
    formerFolders.has(folder) ? (prefix || "")+formerFolders.get(folder) : match);
}
export function legacyPage(url) {
  const path = decodeURIComponent(url.pathname);
  if (path==="/branding/iconography/Coastal motion test.webm") return "/branding/imagery/Coastal%20motion%20test.webm";
  if (/^\/branding\/(typefaces|graphic-language|iconography)\/.*\.html$/i.test(path)) return home;
  if (path === "/branding/social/Social Studio.html") return view("collection","social");
  if (path === handover || path === "/branding/index.html") {
    const section = {logos:"logos",profiles:"social",layout:"layout",icons:"icons",type:"fonts"}[url.hash.slice(1)];
    return section ? view("collection",section) : home;
  }
  if (path === "/globe") return editor(globeId);
  if (path === "/studies" || path === "/motion/index.html") return view("tool","remotion");
  if (path === "/motion/library/studio/index.html") {
    const asset=url.searchParams.get("asset"), direction=url.searchParams.get("direction");
    return asset ? editor(asset)+(direction?"?direction="+encodeURIComponent(direction):"") : view("collection","motion");
  }
  if (path === "/demos/mark-studies/index.html") return view("asset","jb.brand.film-through-j.v1");
  if (path.startsWith("/branding/") && /\.(html|md)$/i.test(path)) return view("document",url.pathname+url.hash);
}
