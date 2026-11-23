// src/toc-entry.ts
var TOC_LEADER = "";
var LEADERS = /\x1F/g;
var PAGE_LABEL = /^(?:\d{1,4}|[ivxlc]{1,7}|\d{1,3}\s*[-–]\s*\d{1,4}|[-–]\s*\d{1,4}\s*[-–])$/i;
var TOC_ENTRY_BLOCKS = /* @__PURE__ */ new WeakSet();
function takeTocLeaders(text) {
  if (!text.includes(TOC_LEADER)) return { text, tocEntry: false };
  const lines = text.replace(/\x1E/g, "").split("\n").filter((l) => l.trim());
  const tocEntry = lines.length > 0 && lines.every((l) => {
    const at = l.lastIndexOf(TOC_LEADER);
    return at > 0 && /\S/.test(l.slice(0, at).replace(LEADERS, "")) && PAGE_LABEL.test(l.slice(at + 1).trim());
  });
  return { text: text.replace(LEADERS, "	"), tocEntry };
}

export {
  TOC_LEADER,
  TOC_ENTRY_BLOCKS,
  takeTocLeaders
};
