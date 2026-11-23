// src/diff/text-diff.ts
function similarity(a, b) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}
function normalizedSimilarity(a, b) {
  return similarity(normalize(a), normalize(b));
}
function normalize(s) {
  return s.replace(/\s+/g, " ").trim();
}
var MAX_LEVENSHTEIN_LEN = 1e4;
function textProfile(text) {
  const s = normalize(text);
  const count = /* @__PURE__ */ new Map();
  for (let i = 0; i < s.length; i++) count.set(s.charCodeAt(i), (count.get(s.charCodeAt(i)) ?? 0) + 1);
  const codes = Uint16Array.from([...count.keys()].sort((x, y) => x - y));
  return { len: s.length, codes, counts: Uint32Array.from(codes, (c) => count.get(c)) };
}
function similarityUpperBound(a, b) {
  const maxLen = Math.max(a.len, b.len);
  if (maxLen === 0 || a.len + b.len > MAX_LEVENSHTEIN_LEN) return 1;
  let common = 0;
  for (let i = 0, j = 0; i < a.codes.length && j < b.codes.length; ) {
    if (a.codes[i] === b.codes[j]) common += Math.min(a.counts[i++], b.counts[j++]);
    else if (a.codes[i] < b.codes[j]) i++;
    else j++;
  }
  return common / maxLen;
}
function approxDistance(a, b) {
  const bigramCounts = (s) => {
    const m = /* @__PURE__ */ new Map();
    for (let i = 0; i < s.length - 1; i++) {
      const g = s.slice(i, i + 2);
      m.set(g, (m.get(g) ?? 0) + 1);
    }
    return m;
  };
  const ca = bigramCounts(a);
  const cb = bigramCounts(b);
  let inter = 0;
  for (const [g, n] of ca) inter += Math.min(n, cb.get(g) ?? 0);
  const total = Math.max(a.length - 1, 0) + Math.max(b.length - 1, 0);
  const dice = total > 0 ? 2 * inter / total : 1;
  return Math.round(Math.max(a.length, b.length) * (1 - dice));
}
function levenshtein(a, b) {
  if (a.length + b.length > MAX_LEVENSHTEIN_LEN) {
    return approxDistance(a, b);
  }
  if (a.length > b.length) [a, b] = [b, a];
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: m + 1 }, (_, i) => i);
  let curr = new Array(m + 1);
  for (let j = 1; j <= n; j++) {
    curr[0] = j;
    for (let i = 1; i <= m; i++) {
      if (a[i - 1] === b[j - 1]) {
        curr[i] = prev[i - 1];
      } else {
        curr[i] = 1 + Math.min(prev[i - 1], prev[i], curr[i - 1]);
      }
    }
    ;
    [prev, curr] = [curr, prev];
  }
  return prev[m];
}

export {
  similarity,
  normalizedSimilarity,
  textProfile,
  similarityUpperBound
};
