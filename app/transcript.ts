// Web Speech events contain the whole result list, including previous finals.
export function collectFinals() {
  const seen = new Set<number>();
  return (event: {
    resultIndex: number;
    results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
  }) => {
    const parts: string[] = [];
    for (let i = event.resultIndex ?? 0; i < event.results.length; i++) {
      const item = event.results[i];
      if (!item.isFinal || seen.has(i)) continue;
      seen.add(i);
      parts.push(item[0].transcript.trim());
    }
    return parts.join(" ").trim();
  };
}
// Only suggest removing sustained phrase loops. Keep the raw transcript available.
export function withoutLoops(text: string) {
  const words = text.trim().split(/\s+/);
  const keys = words.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
  const out: string[] = [];
  let changed = false;
  for (let i = 0; i < words.length;) {
    let skip = 0;
    for (let n = 3; n <= Math.min(60, (words.length - i) / 3); n++) {
      const same = (pos: number) =>
        keys.slice(i, i + n).every((v, k) => v === keys[pos + k]);
      if (!same(i + n) || !same(i + 2 * n)) continue;
      let end = i + 3 * n;
      while (end + n <= words.length && same(end)) end += n;
      out.push(...words.slice(i, i + n));
      skip = end - i;
      changed = true;
      break;
    }
    if (skip) i += skip;
    else out.push(words[i++]);
  }
  return changed ? out.join(" ") : text;
}
