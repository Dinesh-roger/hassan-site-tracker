/** Runs fn every `ms` milliseconds, but not while the browser tab is hidden. Returns a cleanup function. */
export function every(fn: () => void, ms: number): () => void {
  const id = setInterval(() => { if (!document.hidden) fn(); }, ms);
  return () => clearInterval(id);
}
