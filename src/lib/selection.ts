/** Add or remove one index, as a plain or Ctrl click does. */
export function toggleSelection(selected: number[], index: number): number[] {
  return selected.includes(index) ? selected.filter(value => value !== index) : [...selected, index];
}

/** Add every index between the anchor and the target, as a Shift click does. */
export function selectRange(selected: number[], anchor: number, target: number): number[] {
  const next = new Set(selected);
  for (let index = Math.min(anchor, target); index <= Math.max(anchor, target); index++) next.add(index);
  return [...next];
}
