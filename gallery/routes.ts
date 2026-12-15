// The workbench's routes (15 Dec 2026): the Playground is the home page. Its library is #lib (a folder at #lib/<folder>,
// one component at #lib/<folder>/<slug>), and its panel builder (Compose) is #playground, with its panel after a slash.
// The old gallery's links still open: an empty hash is the library, and #/<slug> is that component's page. Pure, so it
// tests plainly; main.tsx and playground.tsx read the hash through it.
export type Route =
  | { page: 'playground'; data: string | null }
  | { page: 'library'; folder: string | null; slug: string | null };

const PART = /^[\w-]+$/;

export function parseRoute(hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (h === 'playground' || h.startsWith('playground/')) return { page: 'playground', data: h.length > 11 ? h.slice(11) : null };
  const old = /^\/([\w-]+)\/?$/.exec(h);
  if (old) return { page: 'library', folder: null, slug: old[1]! };
  if (h === 'lib' || h.startsWith('lib/')) {
    const [folder, slug] = h.slice(4).split('/').filter(Boolean);
    const ok = (x: string | undefined) => (x && PART.test(x) ? x : null);
    const f = ok(folder);
    return { page: 'library', folder: f, slug: f ? ok(slug) : null };
  }
  return { page: 'library', folder: null, slug: null };
}

/** The address of a library folder, or of one component in it. */
export const libHash = (folder: string, slug?: string | null) => (slug ? `#lib/${folder}/${slug}` : `#lib/${folder}`);

/** "BottomTabBarSection" → "Bottom tab bar"; "PadCard" → "Pad". */
export function sectionName(component: string): string {
  const bare = component.replace(/(Section|Card)$/, '');
  const words = bare.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').split(' ');
  return words.map((w, i) => (i === 0 ? w : w.toLowerCase())).join(' ');
}

export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Every word of the query is in the name (any order, any case). */
export function matches(name: string, query: string): boolean {
  const n = name.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => n.includes(w));
}
