// maia-ui Equalizer: three bars that bounce while something plays. Source: merope src/styles/player.css @ snapshot/flow-engine (df1621e), wrapped as a component here;
// split out of Chrome.tsx (15 Dec 2026, docs/PARADIGM.md).


/** Three bars that bounce while something plays. Decorative. */
export function Equalizer() {
  return (
    <span className="equalizer" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
