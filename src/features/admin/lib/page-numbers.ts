/** Up to five page numbers around the current one, with gaps (null) to the ends. */
export function pageNumbers(current: number, count: number): (number | null)[] {
  if (count <= 7) return Array.from({ length: count }, (_, index) => index);
  const start = Math.max(1, Math.min(current - 1, count - 4));
  const end = Math.min(count - 2, start + 2);
  const middle = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  return [
    0,
    ...(start > 1 ? [null] : []),
    ...middle,
    ...(end < count - 2 ? [null] : []),
    count - 1,
  ];
}
