// The gallery's routes (15 Dec 2026): the whole page, one section at #/<slug>, or the Playground at #playground (with
// its panel after a slash). Pure, so it tests plainly; main.tsx and playground.tsx read the hash through it.
export type Route = { page: 'gallery'; section: string | null } | { page: 'playground'; data: string | null };

export function parseRoute(hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (h === 'playground' || h.startsWith('playground/')) return { page: 'playground', data: h.length > 11 ? h.slice(11) : null };
  const m = /^\/([\w-]+)\/?$/.exec(h);
  return { page: 'gallery', section: m ? m[1] : null };
}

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
