// Side-by-side line diff for DiffView: the longest common subsequence of lines. Removed and added runs that meet are paired into
// changed rows, so a rewritten line sits beside its original. Plain data, no DOM: a server can build the rows and a page draw them.

export type DiffKind = 'same' | 'changed' | 'removed' | 'added';
export interface DiffSide { n: number; text: string }
export interface DiffRow { kind: DiffKind; left: DiffSide | null; right: DiffSide | null }

export function diffRows(a: string, b: string, maxLines = 4000): DiffRow[] {
  const A = a.split('\n').slice(0, maxLines), B = b.split('\n').slice(0, maxLines);
  const n = A.length, m = B.length;
  const L: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i]![j] = A[i] === B[j] ? L[i + 1]![j + 1]! + 1 : Math.max(L[i + 1]![j]!, L[i]![j + 1]!);
  const rows: DiffRow[] = [];
  let del: DiffSide[] = [], add: DiffSide[] = [];
  const flush = () => {
    for (let x = 0; x < Math.max(del.length, add.length); x++) {
      const l = del[x] ?? null, r = add[x] ?? null;
      rows.push({ kind: l && r ? 'changed' : l ? 'removed' : 'added', left: l, right: r });
    }
    del = []; add = [];
  };
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { flush(); rows.push({ kind: 'same', left: { n: i + 1, text: A[i]! }, right: { n: j + 1, text: B[j]! } }); i++; j++; }
    else if (j < m && (i === n || L[i]![j + 1]! >= L[i + 1]![j]!)) { add.push({ n: j + 1, text: B[j]! }); j++; }
    else { del.push({ n: i + 1, text: A[i]! }); i++; }
  }
  flush();
  return rows;
}

/** How many rows of each kind: for a summary line above a diff. */
export function diffCounts(rows: DiffRow[]): Record<DiffKind, number> {
  const out: Record<DiffKind, number> = { same: 0, changed: 0, removed: 0, added: 0 };
  for (const r of rows) out[r.kind]++;
  return out;
}
