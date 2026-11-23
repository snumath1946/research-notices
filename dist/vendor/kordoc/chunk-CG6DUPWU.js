// src/hwpx/equation.ts
var CONVERT_MAP = {
  TIMES: "\\times",
  times: "\\times",
  LEFT: "\\left",
  RIGHT: "\\right",
  under: "\\underline",
  SMALLSUM: "\\sum",
  sum: "\\sum",
  SMALLPROD: "\\prod",
  prod: "\\prod",
  SMALLINTER: "\\cap",
  CUP: "\\cup",
  OPLUS: "\\oplus",
  OMINUS: "\\ominus",
  OTIMES: "\\otimes",
  ODIV: "\\oslash",
  ODOT: "\\odot",
  LOR: "\\lor",
  LAND: "\\land",
  SUBSET: "\\subset",
  SUPERSET: "\\supset",
  SUBSETEQ: "\\subseteq",
  SUPSETEQ: "\\supseteq",
  IN: "\\in",
  OWNS: "\\owns",
  NOTIN: "\\notin",
  LEQ: "\\leq",
  GEQ: "\\geq",
  "<<": "\\ll",
  ">>": "\\gg",
  "<<<": "\\lll",
  ">>>": "\\ggg",
  PREC: "\\prec",
  SUCC: "\\succ",
  UPLUS: "\\uplus",
  "\xB1": "\\pm",
  "+-": "\\pm",
  "-+": "\\mp",
  "\xF7": "\\div",
  cdot: "\\cdot",
  CIRC: "\\circ",
  BULLET: "\\bullet",
  DEG: " ^\\circ",
  AST: "\\ast",
  STAR: "\\bigstar",
  BIGCIRC: "\\bigcirc",
  EMPTYSET: "\\emptyset",
  THEREFORE: "\\therefore",
  BECAUSE: "\\because",
  EXIST: "\\exists",
  // 한글 수식 편집기는 소문자 therefore·because 도 같은 기호로 그린다(#148) — 생성 쪽 정준형은 대문자(equation-generate COMMAND_MAP)
  therefore: "\\therefore",
  because: "\\because",
  "!=": "\\neq",
  SMCOPROD: "\\coprod",
  coprod: "\\coprod",
  SQCAP: "\\sqcap",
  SQCUP: "\\sqcup",
  SQSUBSET: "\\sqsubset",
  SQSUBSETEQ: "\\sqsubseteq",
  BIGSQCUP: "\\bigsqcup",
  BIGOPLUS: "\\bigoplus",
  BIGOTIMES: "\\bigotimes",
  BIGODOT: "\\bigodot",
  BIGUPLUS: "\\biguplus",
  inter: "\\bigcap",
  union: "\\bigcup",
  BIGOMINUS: "{\\Large\\ominus}",
  BIGODIV: "{\\Large\\oslash}",
  UNDEROVER: "",
  SIM: "\\sim",
  APPROX: "\\approx",
  SIMEQ: "\\simeq",
  CONG: "\\cong",
  "==": "\\equiv",
  DIAMOND: "\\diamond",
  FORALL: "\\forall",
  prime: "'",
  Partial: "\\partial",
  INF: "\\infty",
  PROPTO: "\\propto",
  lim: "\\lim",
  Lim: "\\lim",
  larrow: "\\leftarrow",
  "->": "\\rightarrow",
  uparrow: "\\uparrow",
  downarrow: "\\downarrow",
  LARROW: "\\Leftarrow",
  RARROW: "\\Rightarrow",
  UPARROW: "\\Uparrow",
  DOWNARROW: "\\Downarrow",
  udarrow: "\\updownarrow",
  "<->": "\\leftrightarrow",
  UDARROW: "\\Updownarrow",
  LRARROW: "\\Leftrightarrow",
  NWARROW: "\\nwarrow",
  SEARROW: "\\searrow",
  NEARROW: "\\nearrow",
  SWARROW: "\\swarrow",
  HOOKLEFT: "\\hookleftarrow",
  HOOKRIGHT: "\\hookrightarrow",
  PVER: "\\|",
  MAPSTO: "\\mapsto",
  CDOTS: "\\cdots",
  LDOTS: "\\ldots",
  VDOTS: "\\vdots",
  DDOTS: "\\ddots",
  DAGGER: "\\dagger",
  DDAGGER: "\\ddagger",
  DOTEQ: "\\doteq",
  image: "\\fallingdotseq",
  REIMAGE: "\\risingdotseq",
  ASYMP: "\\asymp",
  ISO: "\\Bumpeq",
  DSUM: "\\dotplus",
  XOR: "\\veebar",
  TRIANGLE: "\\triangle",
  NABLA: "\\nabla",
  ANGLE: "\\angle",
  MSANGLE: "\\measuredangle",
  SANGLE: "\\sphericalangle",
  VDASH: "\\vdash",
  DASHV: "\\dashv",
  BOT: "\\bot",
  TOP: "\\top",
  MODELS: "\\models",
  LAPLACE: "\\mathcal{L}",
  CENTIGRADE: "^{\\circ}C",
  FAHRENHEIT: "^{\\circ}F",
  LSLANT: "\\diagup",
  RSLANT: "\\diagdown",
  sqrt: "\\sqrt",
  int: "\\int",
  dint: "\\iint",
  tint: "\\iiint",
  oint: "\\oint",
  alpha: "\\alpha",
  beta: "\\beta",
  gamma: "\\gamma",
  delta: "\\delta",
  epsilon: "\\epsilon",
  zeta: "\\zeta",
  eta: "\\eta",
  theta: "\\theta",
  iota: "\\iota",
  kappa: "\\kappa",
  lambda: "\\lambda",
  mu: "\\mu",
  nu: "\\nu",
  xi: "\\xi",
  omicron: "\\omicron",
  pi: "\\pi",
  rho: "\\rho",
  sigma: "\\sigma",
  tau: "\\tau",
  upsilon: "\\upsilon",
  phi: "\\phi",
  chi: "\\chi",
  psi: "\\psi",
  omega: "\\omega",
  ALPHA: "A",
  BETA: "B",
  GAMMA: "\\Gamma",
  DELTA: "\\Delta",
  EPSILON: "E",
  ZETA: "Z",
  ETA: "H",
  THETA: "\\Theta",
  IOTA: "I",
  KAPPA: "K",
  LAMBDA: "\\Lambda",
  MU: "M",
  NU: "N",
  XI: "\\Xi",
  OMICRON: "O",
  PI: "\\Pi",
  RHO: "P",
  SIGMA: "\\Sigma",
  TAU: "T",
  UPSILON: "\\Upsilon",
  PHI: "\\Phi",
  CHI: "X",
  PSI: "\\Psi",
  OMEGA: "\\Omega",
  "\u2308": "\\lceil",
  "\u2309": "\\rceil",
  // 네모 기호 — 글자 그대로 쓴다(HWP5 앞단 normalizeOperators 와 같은 뜻, 생성 \square 의 되읽기)
  "\u25A1": "\\square",
  "\u230A": "\\lfloor",
  "\u230B": "\\rfloor",
  "\u2225": "\\|",
  "\u2290": "\\sqsupset",
  "\u2292": "\\sqsupseteq",
  odint: "\\mathop \u222F",
  otint: "\\mathop \u2230",
  BIGSQCAP: "\\mathop \u2A05",
  ATT: "\\mathop \u203B",
  HUND: "\\mathop \u2030",
  THOU: "\\mathop \u2031",
  IDENTICAL: "\\mathop \u2237",
  RTANGLE: "\\mathop \u22BE",
  BASE: "\\mathop \u2302",
  BENZENE: "\\mathop \u232C"
};
var MIDDLE_CONVERT_MAP = {
  matrix: "HULKMATRIX",
  pmatrix: "HULKPMATRIX",
  bmatrix: "HULKBMATRIX",
  dmatrix: "HULKDMATRIX",
  eqalign: "HULKEQALIGN",
  cases: "HULKCASE",
  vec: "HULKVEC",
  dyad: "HULKDYAD",
  acute: "HULKACUTE",
  grave: "HULKGRAVE",
  dot: "HULKDOT",
  ddot: "HULKDDOT",
  bar: "HULKBAR",
  hat: "HULKHAT",
  check: "HULKCHECK",
  arch: "HULKARCH",
  tilde: "HULKTILDE",
  BOX: "HULKBOX",
  OVERBRACE: "HULKOVERBRACE",
  UNDERBRACE: "HULKUNDERBRACE"
};
var BAR_CONVERT_MAP = {
  HULKVEC: "\\overrightarrow",
  HULKDYAD: "\\overleftrightarrow",
  HULKACUTE: "\\acute",
  HULKGRAVE: "\\grave",
  HULKDOT: "\\dot",
  HULKDDOT: "\\ddot",
  HULKBAR: "\\overline",
  HULKHAT: "\\widehat",
  HULKCHECK: "\\check",
  HULKARCH: "\\overset{\\frown}",
  HULKTILDE: "\\widetilde",
  HULKBOX: "\\boxed"
};
var MATRIX_CONVERT_MAP = {
  HULKMATRIX: { begin: "\\begin{matrix}", end: "\\end{matrix}", removeOutterBrackets: true },
  HULKPMATRIX: { begin: "\\begin{pmatrix}", end: "\\end{pmatrix}", removeOutterBrackets: true },
  HULKBMATRIX: { begin: "\\begin{bmatrix}", end: "\\end{bmatrix}", removeOutterBrackets: true },
  HULKDMATRIX: { begin: "\\begin{vmatrix}", end: "\\end{vmatrix}", removeOutterBrackets: true },
  HULKCASE: { begin: "\\begin{cases}", end: "\\end{cases}", removeOutterBrackets: true },
  HULKEQALIGN: { begin: "\\eqalign{", end: "}", removeOutterBrackets: false }
};
var BRACE_CONVERT_MAP = {
  HULKOVERBRACE: "\\overbrace",
  HULKUNDERBRACE: "\\underbrace"
};
function findBrackets(eqString, startIdx) {
  const startCur = eqString.indexOf("{", startIdx);
  if (startCur === -1) throw new Error("cannot find bracket");
  let bracketCount = 1;
  for (let i = startCur + 1; i < eqString.length; i++) {
    const ch = eqString[i];
    if (ch === "{") bracketCount += 1;
    else if (ch === "}") bracketCount -= 1;
    if (bracketCount === 0) return [startCur, i + 1];
  }
  throw new Error("cannot find bracket");
}
function findEnclosingBrackets(eqString, startIdx) {
  let depth = 0;
  for (let idx = startIdx - 1; idx >= 0; idx--) {
    const ch = eqString[idx];
    if (ch === "}") {
      depth += 1;
    } else if (ch === "{") {
      if (depth > 0) {
        depth -= 1;
        continue;
      }
      try {
        const [start, end] = findBrackets(eqString, idx);
        if (start === idx && end > startIdx) return [start, end];
      } catch {
        return null;
      }
      return null;
    }
  }
  return null;
}
function maskLiteralSpans(eqString) {
  return eqString.replace(/"[^"]*"/g, (m) => "\uFFFF".repeat(m.length)).replace(/\\text\{[^}]*\}/g, (m) => "\uFFFF".repeat(m.length));
}
function findKeywordToken(eqString, word, from = 0) {
  const masked = maskLiteralSpans(eqString);
  for (let i = masked.indexOf(word, from); i !== -1; i = masked.indexOf(word, i + 1)) {
    const okL = i === 0 || /\s/.test(masked[i - 1]);
    const okR = i + word.length === masked.length || /\s/.test(masked[i + word.length]);
    if (okL && okR) return i;
  }
  return -1;
}
function replaceFrac(eqString) {
  const hmlFrac = "over";
  const masked = maskLiteralSpans(eqString);
  const out = [];
  let pos = 0;
  for (let cursor = masked.indexOf(hmlFrac); cursor !== -1; cursor = masked.indexOf(hmlFrac, cursor + 1)) {
    const okL = cursor === 0 || /\s/.test(masked[cursor - 1]);
    const okR = cursor + hmlFrac.length === masked.length || /\s/.test(masked[cursor + hmlFrac.length]);
    if (!okL || !okR) continue;
    for (; pos < cursor; pos++) out.push(eqString[pos]);
    let end = out.length;
    while (end > 0 && /\s/.test(out[end - 1])) end--;
    let numStart = end;
    if (end > 0 && out[end - 1] === "}") {
      let depth = 0;
      for (numStart = end - 1; numStart >= 0; numStart--) {
        if (out[numStart] === "}") depth++;
        else if (out[numStart] === "{" && --depth === 0) break;
      }
      if (numStart < 0) break;
      out.length = end;
      out.splice(numStart, 0, "\\frac");
    } else {
      while (numStart > 0 && !/\s/.test(out[numStart - 1])) numStart--;
      if (numStart === end) break;
      out.length = end;
      out.splice(numStart, 0, "\\frac", "{");
      out.push("}");
    }
    pos = cursor + hmlFrac.length;
  }
  return out.join("") + eqString.slice(pos);
}
function replaceRootOf(eqString) {
  while (true) {
    const rootCursor = findKeywordToken(eqString, "root");
    if (rootCursor === -1) break;
    try {
      const elem1 = findBrackets(eqString, rootCursor);
      const e1 = eqString.slice(elem1[0] + 1, elem1[1] - 1);
      const ofCursor = findKeywordToken(eqString, "of", elem1[1]);
      if (ofCursor === -1 || eqString.slice(elem1[1], ofCursor).trim()) {
        eqString = eqString.slice(0, rootCursor) + "\\sqrt{" + e1 + "}" + eqString.slice(elem1[1]);
        continue;
      }
      const elem2 = findBrackets(eqString, ofCursor);
      const e2 = eqString.slice(elem2[0] + 1, elem2[1] - 1);
      eqString = eqString.slice(0, rootCursor) + "\\sqrt[" + e1 + "]{" + e2 + "}" + eqString.slice(elem2[1] + 1);
    } catch {
      return eqString;
    }
  }
  return eqString;
}
function replaceAllMatrix(eqString) {
  const replaceElements = (bracketStr) => {
    let inner = bracketStr.slice(1, -1);
    inner = inner.replace(/#/g, " \\\\ ");
    inner = inner.replace(/&amp;/g, "&");
    return inner;
  };
  const replaceMatrix = (input, matStr, matElem) => {
    while (true) {
      const cursor = input.indexOf(matStr);
      if (cursor === -1) break;
      try {
        const [eStart, eEnd] = findBrackets(input, cursor);
        const elem = replaceElements(input.slice(eStart, eEnd));
        let beforeMat;
        let afterMat;
        const outer = matElem.removeOutterBrackets ? findEnclosingBrackets(input, cursor) : null;
        if (outer && outer[1] >= eEnd) {
          const [bStart, bEnd] = outer;
          beforeMat = input.slice(0, bStart);
          afterMat = input.slice(bEnd);
        } else {
          beforeMat = input.slice(0, cursor);
          afterMat = input.slice(eEnd);
        }
        input = beforeMat + matElem.begin + elem + matElem.end + afterMat;
      } catch {
        return input;
      }
    }
    return input;
  };
  for (const [matKey, matElem] of Object.entries(MATRIX_CONVERT_MAP)) {
    eqString = replaceMatrix(eqString, matKey, matElem);
  }
  return eqString;
}
function replaceAllBar(eqString) {
  const replaceBar = (input, barStr, barElem) => {
    while (true) {
      const cursor = input.indexOf(barStr);
      if (cursor === -1) break;
      try {
        const [eStart, eEnd] = findBrackets(input, cursor);
        const elem = input.slice(eStart, eEnd);
        const outer = findEnclosingBrackets(input, cursor);
        const pure = outer && outer[1] >= eEnd && !input.slice(outer[0] + 1, cursor).trim() && !input.slice(eEnd, outer[1] - 1).trim() && !/(?:\\frac|\\sqrt|[}\]^_])\s*$/.test(input.slice(0, outer[0]));
        const [replaceStart, replaceEnd] = pure ? outer : [cursor, eEnd];
        const beforeBar = input.slice(0, replaceStart);
        const afterBar = input.slice(replaceEnd);
        input = beforeBar + barElem + elem + afterBar;
      } catch {
        return input;
      }
    }
    return input;
  };
  for (const [barKey, barElem] of Object.entries(BAR_CONVERT_MAP)) {
    eqString = replaceBar(eqString, barKey, barElem);
  }
  return eqString;
}
function replaceAllBrace(eqString) {
  const replaceBrace = (input, braceStr, braceElem) => {
    while (true) {
      const cursor = input.indexOf(braceStr);
      if (cursor === -1) break;
      try {
        const [eStart1, eEnd1] = findBrackets(input, cursor);
        const [eStart2, eEnd2] = findBrackets(input, eEnd1);
        const elem1 = input.slice(eStart1, eEnd1);
        const elem2 = input.slice(eStart2, eEnd2);
        const beforeBrace = input.slice(0, cursor);
        const afterBrace = input.slice(eEnd2);
        input = beforeBrace + braceElem + elem1 + "^" + elem2 + afterBrace;
      } catch {
        return input;
      }
    }
    return input;
  };
  for (const [braceKey, braceElem] of Object.entries(BRACE_CONVERT_MAP)) {
    eqString = replaceBrace(eqString, braceKey, braceElem);
  }
  return eqString;
}
var FUNCTION_WORDS = ["sin", "cos", "tan", "cot", "sec", "csc", "log", "ln", "exp"];
var FONT_WORDS = /* @__PURE__ */ new Set(["rm", "it"]);
var GLUE_WORDS = new Set(
  [...Object.keys(CONVERT_MAP), ...Object.keys(MIDDLE_CONVERT_MAP), "over", "root", "of", ...FUNCTION_WORDS, ...FONT_WORDS].filter((w) => /^[A-Za-z]{2,}$/.test(w))
);
var KEEP_WORDS = /* @__PURE__ */ new Set(["pile", "lpile", "rpile"]);
function splitIntoWords(w, has) {
  const memo = /* @__PURE__ */ new Map();
  const go = (i) => {
    if (i === w.length) return [];
    if (memo.has(i)) return memo.get(i);
    let found = null;
    for (let j = w.length; j > i + 1 && !found; j--) {
      if (!has(w.slice(i, j))) continue;
      const rest = go(j);
      if (rest) found = [w.slice(i, j), ...rest];
    }
    memo.set(i, found);
    return found;
  };
  return go(0);
}
function splitGluedWords(s, extra) {
  const has = (w) => GLUE_WORDS.has(w) || !!extra?.has(w);
  return s.replace(/"[^"]*"|(?<![\\A-Za-z])[A-Za-z]+/g, (w) => {
    if (w[0] === '"' || KEEP_WORDS.has(w)) return w;
    if (has(w)) return ` ${w} `;
    const tail = /^([a-z]+)([A-Z]+)$/.exec(w);
    const head = tail ? splitIntoWords(tail[1], has) : null;
    const parts = splitIntoWords(w, has) ?? (head ? [...head, tail[2]] : null);
    return parts ? ` ${parts.join(" ")} ` : w;
  });
}
var PREFIX_OPS = /* @__PURE__ */ new Set(["\\sqrt", ...Object.keys(BAR_CONVERT_MAP)]);
function matchForward(t, i) {
  for (let d = 0, k = i; k < t.length; k++) {
    if (t[k] === "{") d++;
    else if (t[k] === "}" && --d === 0) return k;
  }
  return -1;
}
function matchBackward(t, j) {
  for (let d = 0, k = j; k >= 0; k--) {
    if (t[k] === "}") d++;
    else if (t[k] === "{" && --d === 0) return k;
  }
  return -1;
}
var NOT_ATOM = /^(?:over|root|of|[{}^_&#]|\\right)$/;
var endsWithScript = (tok) => tok.length > 1 && /[\^_]$/.test(tok);
function atomEnd(t, i) {
  const tok = t[i];
  if (tok === "{") return matchForward(t, i);
  if (tok === "root") {
    const e = atomEnd(t, i + 1);
    return e >= 0 && t[e + 1] === "of" ? atomEnd(t, e + 2) : e;
  }
  if (tok === void 0 || NOT_ATOM.test(tok)) return -1;
  if (tok === "\\left") {
    for (let d = 0, k = i; k < t.length; k++) {
      if (t[k] === "\\left") d++;
      else if (t[k] === "\\right" && --d === 0) return k + 1 < t.length ? k + 1 : -1;
    }
    return -1;
  }
  if (PREFIX_OPS.has(tok)) return atomEnd(t, i + 1);
  return i;
}
function atomStart(t, j) {
  const tok = t[j];
  if (tok === void 0) return -1;
  if (tok === "}") {
    const s = matchBackward(t, j);
    if (s > 0 && (PREFIX_OPS.has(t[s - 1]) || t[s - 1] === "root")) return s - 1;
    if (s > 1 && t[s - 1] === "of" && t[s - 2] === "}") {
      const g = matchBackward(t, s - 2);
      if (g > 0 && t[g - 1] === "root") return g - 1;
    }
    return s;
  }
  if (j > 0 && t[j - 1] === "\\right") {
    for (let d = 0, k = j - 1; k >= 0; k--) {
      if (t[k] === "\\right") d++;
      else if (t[k] === "\\left" && --d === 0) return k;
    }
    return -1;
  }
  if (NOT_ATOM.test(tok) || tok === "\\left" || PREFIX_OPS.has(tok)) return -1;
  return j;
}
function elemEnd(t, i) {
  let e = atomEnd(t, i);
  while (e >= 0) {
    const k = t[e + 1] === "^" || t[e + 1] === "_" ? e + 2 : endsWithScript(t[e]) ? e + 1 : -1;
    const e2 = k < 0 ? -1 : atomEnd(t, k);
    if (e2 < 0) break;
    e = e2;
  }
  return e;
}
function elemStart(t, j) {
  let s = atomStart(t, j);
  while (s > 0) {
    const p = t[s - 1];
    if (p === "^" || p === "_") {
      const s2 = s >= 2 ? atomStart(t, s - 2) : -1;
      if (s2 < 0) break;
      s = s2;
    } else if (endsWithScript(p) && !NOT_ATOM.test(p)) s = s - 1;
    else break;
  }
  return s;
}
var isGroup = (t, s, e) => t[s] === "{" && matchForward(t, s) === e;
function braceBareOperands(t) {
  const inQuote = [];
  for (let i = 0, open = false; i < t.length; i++) {
    inQuote.push(open);
    if ((t[i].match(/"/g) ?? []).length % 2) open = !open;
  }
  const quoted = (k) => inQuote[k];
  const wrap = (s, e) => {
    t.splice(e + 1, 0, "}");
    t.splice(s, 0, "{");
    inQuote.splice(e + 1, 0, false);
    inQuote.splice(s, 0, false);
  };
  for (let i = 0; i < t.length; i++) {
    if (quoted(i)) continue;
    if (PREFIX_OPS.has(t[i]) && t[i + 1] !== "{") {
      const e = atomEnd(t, i + 1);
      if (e >= 0) wrap(i + 1, e);
    } else if (t[i] === "root") {
      let e = atomEnd(t, i + 1);
      if (e >= 0 && !isGroup(t, i + 1, e)) {
        wrap(i + 1, e);
        e += 2;
      }
      if (e >= 0 && t[e + 1] === "of") {
        const e2 = atomEnd(t, e + 2);
        if (e2 >= 0 && !isGroup(t, e + 2, e2)) wrap(e + 2, e2);
      }
    }
  }
  for (let k = t.length - 1; k > 0; k--) {
    if (t[k] !== "over" || quoted(k)) continue;
    const e = elemEnd(t, k + 1);
    if (e >= 0 && !isGroup(t, k + 1, e)) wrap(k + 1, e);
    const s = elemStart(t, k - 1);
    if (s >= 0 && !isGroup(t, s, k - 1)) wrap(s, k - 1);
  }
  return t;
}
function replaceBracket(strList) {
  for (let i = 0; i < strList.length; i++) {
    if (strList[i] === "{" && i > 0 && strList[i - 1] === "\\left") strList[i] = "\\{";
    if (strList[i] === "}" && i > 0 && strList[i - 1] === "\\right") strList[i] = "\\}";
  }
  return strList;
}
function hmlToLatex(hmlEqStr) {
  if (!hmlEqStr) return "";
  let s = splitGluedWords(hmlEqStr.replace(/[\r\n\t]+/g, " ").replace(/`/g, " "));
  s = s.replace(/\{/g, " { ").replace(/\}/g, " } ").replace(/&/g, " & ");
  let tokens = s.split(" ");
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (FONT_WORDS.has(t)) tokens[i] = "";
    else if (Object.hasOwn(CONVERT_MAP, t)) tokens[i] = CONVERT_MAP[t];
    else if (Object.hasOwn(MIDDLE_CONVERT_MAP, t)) tokens[i] = MIDDLE_CONVERT_MAP[t];
    else {
      const quoted = /^"(.+)"$/.exec(t);
      if (quoted) tokens[i] = `\\text{${quoted[1]}}`;
    }
  }
  tokens = tokens.filter((tok) => tok.length !== 0);
  tokens = braceBareOperands(replaceBracket(tokens));
  let out = tokens.join(" ");
  out = replaceFrac(out);
  out = replaceRootOf(out);
  out = replaceAllMatrix(out);
  out = replaceAllBar(out);
  out = replaceAllBrace(out);
  return out;
}

// src/hwp5/equation.ts
var WORD_ALIASES = {
  // 삼각/로그 함수 — 정본 맵 부재
  sin: "\\sin",
  cos: "\\cos",
  tan: "\\tan",
  sec: "\\sec",
  csc: "\\csc",
  cot: "\\cot",
  log: "\\log",
  ln: "\\ln",
  // 연산자·관계 기호 (정본은 대문자 키만 보유)
  divide: "\\div",
  div: "\\div",
  le: "\\leq",
  ge: "\\geq",
  geq: "\\geq",
  deg: "^\\circ",
  rarrow: "\\rightarrow",
  lrarrow: "\\leftrightarrow",
  rightarrow: "\\rightarrow",
  leftarrow: "\\leftarrow",
  in: "\\in",
  notin: "\\notin",
  emptyset: "\\emptyset",
  subset: "\\subset",
  nsubset: "\\nsubseteq",
  cup: "\\cup",
  cap: "\\cap",
  smallinter: "\\cap",
  smallsum: "\\sum",
  sim: "\\sim",
  circ: "\\circ",
  bot: "\\perp",
  partial: "\\partial",
  nabla: "\\nabla",
  angle: "\\angle",
  triangle: "\\triangle",
  inf: "\\infty",
  left: "\\left",
  right: "\\right",
  // 글꼴 지시자 — 제거
  rm: "",
  it: ""
};
var ALIAS_WORDS = new Set(Object.keys(WORD_ALIASES).filter((w) => w.length >= 2));
var STRUCTURAL_FOLD = /* @__PURE__ */ new Set(["over", "root", "of"]);
function normalizeWords(input) {
  return input.replace(/(?<![\\A-Za-z0-9])([A-Za-z][A-Za-z0-9]*)(?![A-Za-z0-9])/g, (word) => {
    if (Object.hasOwn(CONVERT_MAP, word) || Object.hasOwn(MIDDLE_CONVERT_MAP, word)) return word;
    const lower = word.toLowerCase();
    if (STRUCTURAL_FOLD.has(lower)) return lower;
    if (Object.hasOwn(WORD_ALIASES, lower)) return WORD_ALIASES[lower];
    if (lower !== word && (Object.hasOwn(CONVERT_MAP, lower) || Object.hasOwn(MIDDLE_CONVERT_MAP, lower))) return lower;
    return word;
  });
}
function normalizeScripts(input) {
  return input.replace(/\s*\^\s*/g, "^").replace(/\s*_\s*/g, "_").replace(/\^(?!\{)([^\s{}_^]+)/g, "^{$1}").replace(/_(?!\{)([^\s{}_^]+)/g, "_{$1}").replace(/([_^])/g, " $1 ");
}
function normalizeOperators(input) {
  return input.replace(/\+-/g, " \\pm ").replace(/-\+/g, " \\mp ").replace(/\/\//g, " \\parallel ").replace(/!=/g, " \\neq ").replace(/<=/g, " \\leq ").replace(/>=/g, " \\geq ").replace(/==/g, " \\equiv ").replace(/△/g, " \\triangle ").replace(/□/g, " \\square ").replace(/‧/g, " \\cdot ");
}
function hwpEquationToLatex(equation) {
  let s = equation.replace(/\0/g, "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  s = splitGluedWords(s.replace(/`/g, " "), ALIAS_WORDS).replace(/\s+/g, " ").trim();
  s = normalizeScripts(s);
  s = normalizeOperators(s);
  s = normalizeWords(s);
  s = s.replace(/\broot\s+(?!\{)(\S+)\s+of(?![A-Za-z0-9])/gi, "root { $1 } of");
  return hmlToLatex(s).replace(/\s+/g, " ").trim();
}

export {
  CONVERT_MAP,
  MIDDLE_CONVERT_MAP,
  hwpEquationToLatex
};
