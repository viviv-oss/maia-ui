# SiteFooter

**SiteFooter** is the small line at the very bottom of every page: the site's small mark, a © line, a few quiet text
links and at most one support link, all in the page's own font at the same small size. One shape for every viviv site
(asked for on 15 Dec 2026: "make a consistent way of doing it so we're not doing it differently all the time").

```tsx
<SiteFooter
  mark={<Mark size={20} />} owner="viviv" year={2026} note="In development"
  links={[{ href: '/credits/', label: 'Credits' }, { href: 'https://github.com/viviv-io', label: 'Open source' }]}
  support={{ href: 'https://buymeacoffee.com/viviv.io', label: 'Buy me a coffee' }}
  linkAs={SiteLink}
/>
```

- `mark`: the site's own small logo (sized to 18 px tall here). Decorative; the © line names the maker.
- `owner`, `year`: the © line. `note`: a short line after it.
- `links`: quiet text links in order (credits, source, licence). Site paths go through `linkAs` (the site's router
  link); outside addresses stay plain anchors with `rel="noopener"`.
- `support`: the one support link. A real page the site owns: never invent an address or point at a page that doesn't
  exist yet; leave it out instead. Opens in a new tab.
- `children`: a site's own extras after the links.
- CSS: `maia-ui/styles/site-footer.css` (also in the full bundle). Uses `--font`, `--ink`, `--ink-dim`, `--hairline`.

**Quiet, like open-source projects.** Projects such as Vite, Vue and Svelte keep support to a plain "Sponsor" text link
in the nav or footer, with no badge, button or popup. SiteFooter does the same: the support link looks exactly like the
other links. Keep the label short and plain ("Buy me a coffee", "Support", "Sponsor").

**Accessibility**
- The links are a `nav` labelled "Footer", in a list. Focus shows a ring; hover and focus underline.
- Text is the page's dim ink at 13 px. Check the site's `--ink-dim` on its own background reaches 4.5:1.
- On narrow screens the line and the links stack.
