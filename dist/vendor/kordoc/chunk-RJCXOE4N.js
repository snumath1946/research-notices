// src/shared/symbol-fonts.ts
var WINGDINGS = [
  "\u{1F589}",
  "\u2702",
  "\u2701",
  "\u{1F453}",
  "\u{1F56D}",
  "\u{1F56E}",
  "\u{1F56F}",
  "\u{1F57F}",
  "\u2706",
  "\u{1F582}",
  "\u{1F583}",
  "\u{1F4EA}",
  "\u{1F4EB}",
  "\u{1F4EC}",
  "\u{1F4ED}",
  "\u{1F4C1}",
  "\u{1F4C2}",
  "\u{1F4C4}",
  "\u{1F5CF}",
  "\u{1F5D0}",
  "\u{1F5C4}",
  "\u231B",
  "\u{1F5AE}",
  "\u{1F5B0}",
  "\u{1F5B2}",
  "\u{1F5B3}",
  "\u{1F5B4}",
  "\u{1F5AB}",
  "\u{1F5AC}",
  "\u2707",
  "\u270D",
  "\u{1F58E}",
  "\u270C",
  "\u{1F44C}",
  "\u{1F44D}",
  "\u{1F44E}",
  "\u261C",
  "\u261E",
  "\u261D",
  "\u261F",
  "\u{1F590}",
  "\u263A",
  "\u{1F610}",
  "\u2639",
  "\u{1F4A3}",
  "\u2620",
  "\u{1F3F3}",
  "\u{1F3F1}",
  "\u2708",
  "\u263C",
  "\u{1F4A7}",
  "\u2744",
  "\u{1F546}",
  "\u271E",
  "\u{1F548}",
  "\u2720",
  "\u2721",
  "\u262A",
  "\u262F",
  "\u0950",
  "\u2638",
  "\u2648",
  "\u2649",
  "\u264A",
  "\u264B",
  "\u264C",
  "\u264D",
  "\u264E",
  "\u264F",
  "\u2650",
  "\u2651",
  "\u2652",
  "\u2653",
  "\u{1F670}",
  "\u{1F675}",
  "\u25CF",
  "\u25CB",
  "\u25A0",
  "\u25A1",
  "\u25A1",
  "\u2751",
  "\u2752",
  "\u2B27",
  "\u29EB",
  "\u25C6",
  "\u2756",
  "\u2B25",
  "\u2327",
  "\u2BB9",
  "\u2318",
  "\u{1F3F5}",
  "\u{1F3F6}",
  "\u{1F676}",
  "\u{1F677}",
  "",
  "\u24EA",
  "\u2460",
  "\u2461",
  "\u2462",
  "\u2463",
  "\u2464",
  "\u2465",
  "\u2466",
  "\u2467",
  "\u2468",
  "\u2469",
  "\u24FF",
  "\u2776",
  "\u2777",
  "\u2778",
  "\u2779",
  "\u277A",
  "\u277B",
  "\u277C",
  "\u277D",
  "\u277E",
  "\u277F",
  "\u{1F662}",
  "\u{1F660}",
  "\u{1F661}",
  "\u{1F663}",
  "\u{1F65E}",
  "\u{1F65C}",
  "\u{1F65D}",
  "\u{1F65F}",
  "\xB7",
  "\u2022",
  "\u25AA",
  "\u26AA",
  "\u25CB",
  "\u25EF",
  "\u25C9",
  "\u25CE",
  "\u{1F53F}",
  "\u25AA",
  "\u25FB",
  "\u{1F7C2}",
  "\u2726",
  "\u2605",
  "\u2736",
  "\u2734",
  "\u2739",
  "\u2735",
  "\u2BD0",
  "\u2316",
  "\u27E1",
  "\u2311",
  "\u2BD1",
  "\u272A",
  "\u2730",
  "\u{1F550}",
  "\u{1F551}",
  "\u{1F552}",
  "\u{1F553}",
  "\u{1F554}",
  "\u{1F555}",
  "\u{1F556}",
  "\u{1F557}",
  "\u{1F558}",
  "\u{1F559}",
  "\u{1F55A}",
  "\u{1F55B}",
  "\u2BB0",
  "\u2BB1",
  "\u2BB2",
  "\u2BB3",
  "\u2BB4",
  "\u2BB5",
  "\u2BB6",
  "\u2BB7",
  "\u{1F66A}",
  "\u{1F66B}",
  "\u{1F655}",
  "\u{1F654}",
  "\u{1F657}",
  "\u{1F656}",
  "\u{1F650}",
  "\u{1F651}",
  "\u{1F652}",
  "\u{1F653}",
  "\u232B",
  "\u2326",
  "\u2B98",
  "\u2B9A",
  "\u2B99",
  "\u2B9B",
  "\u2B88",
  "\u2B8A",
  "\u2B89",
  "\u2B8B",
  "\u2190",
  "\u2192",
  "\u2191",
  "\u2193",
  "\u2196",
  "\u2197",
  "\u2199",
  "\u2198",
  "\u2B05",
  "\u2794",
  "\u2B06",
  "\u2B07",
  "\u2B09",
  "\u2B08",
  "\u2B0B",
  "\u2B0A",
  "\u21E6",
  "\u21E8",
  "\u21E7",
  "\u21E9",
  "\u2B04",
  "\u21F3",
  "\u2B00",
  "\u2B01",
  "\u2B03",
  "\u2B02",
  "\u{1F8AC}",
  "\u{1F8AD}",
  "\u2717",
  "\u2714",
  "\u2612",
  "\u2611",
  ""
];
function wingdingsChar(code) {
  if (code < 33 || code > 255) return void 0;
  return WINGDINGS[code - 33] || void 0;
}

// src/shared/numbering.ts
var HANGUL_INITIALS = [0, 2, 3, 5, 6, 7, 9, 11, 12, 14, 15, 16, 17, 18];
var HANGUL_MEDIALS = [0, 4, 8, 13, 18, 20];
function hangulOrdinal(n) {
  const cols = HANGUL_INITIALS.length;
  const vowel = HANGUL_MEDIALS[Math.min(Math.floor(n / cols), HANGUL_MEDIALS.length - 1)];
  const init = HANGUL_INITIALS[n % cols];
  return String.fromCodePoint(44032 + init * 588 + vowel * 28);
}
function circledNumber(n) {
  if (n < 20) return String.fromCodePoint(9312 + n);
  if (n < 35) return String.fromCodePoint(12881 + (n - 20));
  if (n < 50) return String.fromCodePoint(12977 + (n - 35));
  return `(${n + 1})`;
}
function circledHangul(n) {
  return n < 14 ? String.fromCodePoint(12910 + n) : hangulOrdinal(n);
}
var AMOUNT_DIGITS = "\uC601\uC77C\uC774\uC0BC\uC0AC\uC624\uC721\uCE60\uD314\uAD6C";
var AMOUNT_SMALL = ["", "\uC2ED", "\uBC31", "\uCC9C"];
var AMOUNT_BIG = ["", "\uB9CC", "\uC5B5", "\uC870", "\uACBD", "\uD574"];
function hangulAmount(n) {
  const digits = String(n).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (!digits || digits === "0") return "\uC601";
  const groups = [];
  for (let end = digits.length; end > 0; end -= 4) groups.unshift(digits.slice(Math.max(0, end - 4), end));
  let out = "";
  groups.forEach((g, i) => {
    let part = "";
    const padded = g.padStart(4, "0");
    for (let k = 0; k < 4; k++) {
      const d = Number(padded[k]);
      if (d) part += AMOUNT_DIGITS[d] + AMOUNT_SMALL[3 - k];
    }
    if (part) out += part + (AMOUNT_BIG[groups.length - 1 - i] ?? "");
  });
  return out;
}
function romanNumeral(n, upper) {
  if (n <= 0 || n > 3999) return String(n);
  const values = [1e3, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const symbols = upper ? ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"] : ["m", "cm", "d", "cd", "c", "xc", "l", "xl", "x", "ix", "v", "iv", "i"];
  let result = "";
  let num = n;
  for (let i = 0; i < values.length; i++) {
    while (num >= values[i]) {
      result += symbols[i];
      num -= values[i];
    }
  }
  return result;
}

// src/shared/pua.ts
var BMP_SYMBOL_MAP = {
  // 도형/기호
  108: "\u25CF",
  // ●
  109: "\u25CF",
  // ● (그림자 원 근사)
  110: "\u25A0",
  // ■
  111: "\u25A1",
  // □
  112: "\u25A1",
  // □ (굵은 흰 사각 근사)
  113: "\u25A1",
  // □ (그림자 근사)
  114: "\u25A1",
  // □ (그림자 근사)
  115: "\u2B27",
  // ⬧
  116: "\u29EB",
  // ⧫
  117: "\u25C6",
  // ◆
  118: "\u2756",
  // ❖
  119: "\u2B25",
  // ⬥
  // 체크/별/점
  158: "\xB7",
  // ·
  159: "\u2022",
  // •
  160: "\xB7",
  // · (한컴 PDF 정답지 정합 — ▪ 아님)
  161: "\u26AA",
  // ⚪
  162: "\u25CB",
  // ○
  163: "\u25CB",
  // ○
  164: "\u25C9",
  // ◉
  165: "\u25CE",
  // ◎
  167: "\u25AA",
  // ▪
  168: "\u25FB",
  // ◻
  170: "\u2726",
  // ✦
  171: "\u2605",
  // ★
  172: "\u2736",
  // ✶
  173: "\u2734",
  // ✴
  174: "\u2739",
  // ✹
  // 손 모양
  69: "\u261C",
  // ☜
  70: "\u261E",
  // ☞
  71: "\u261D",
  // ☝
  72: "\u261F",
  // ☟
  // 체크마크
  251: "\u2717",
  // ✗
  252: "\u2714",
  // ✔
  253: "\u2612",
  // ☒
  254: "\u2611",
  // ☑
  // 화살표
  232: "\u2794",
  // ➔ (heavy wide-headed — 한컴 PDF 정답지 정합)
  239: "\u21E6",
  // ⇦
  240: "\u21E8",
  // ⇨
  241: "\u21E7",
  // ⇧
  242: "\u21E9",
  // ⇩
  // 기타
  34: "\u2702",
  // ✂
  54: "\u231B",
  // ⌛
  74: "\u263A",
  // ☺
  78: "\u2620",
  // ☠
  82: "\u263C",
  // ☼
  84: "\u2744",
  // ❄
  88: "\u2720",
  // ✠
  89: "\u2721"
  // ✡
};
var SUPPLEMENTARY_MAP = {
  983099: "\u2193",
  // ↓
  983791: "\xB7",
  // ·
  985172: "\u300A",
  // 《
  985173: "\u300B",
  // 》
  // 네모 안 "예" — 예시 표지(편람 "[예] 여자(女子)", 시험지 "관계([예]단풍 철:철 성분)"). 한컴 글꼴 6종의 글리프와
  // 시험지 PDF 에 찍힌 윤곽 모두 네모 안 예다(종전 ▸)
  983258: "[\uC608]",
  985103: "\u2501",
  // ━
  985127: "\u25A0",
  // ■
  984005: "\u25A1",
  // □ 글머리 — HWP3→HWP5 한컴 변환본 보존 코드, 한컴오피스 표시값 (rhwp #1105)
  // 아래 5종 — rhwp 44cabad9 verified_hancom_pua 표 (한컴 PDF 대조 확정)
  983339: "(\uC778)",
  // 결재·서명란
  // 한컴 PDF 실렌더 대조(v4.12.3): 네모 테두리 안 "인" 글리프 — 결재 위치("수련치과병원장"·"청원주"·"경찰서장"
  // 뒤, licbyl2 17754757·17975885). HWP5 에는 A0E1 로 접혀 저장(record.ts PUA-A 접힘 해제)
  983265: "(\uC778)",
  983804: "\u25BA",
  // 2025 행정업무운영 편람 callout 글머리
  983836: "\u25A0",
  // 2025 행정업무운영 편람 목차 글머리
  983968: "\u21B5",
  // 하이퍼텍스트 안내문의 Enter 키 픽토그램
  // 머리말 회사명 6자 (HWP3 johab 0x37C0~0x37C5의 HWP5/HWPX 변환본 대응 코드)
  984047: "\uD55C",
  984048: "\uAE00",
  984049: "\uACFC",
  984050: "\uCEF4",
  984051: "\uD4E8",
  984052: "\uD130",
  // 아래는 rhwp VERIFIED_HANCOM_PUA_DISPLAY(한컴 PDF 대조 확정표)에서 kordoc 에만
  // 빠져 있던 항목. 매핑이 없으면 sanitizeText 가 지워 글자가 사라진다 —
  // hwp3-sample11 한 문서에서만 괘선 조각·원문자 57자가 그렇게 증발했다.
  983184: "\u273A",
  // 물방울 asterisk 글머리
  // 원 숫자·네모 숫자(U+F0288~F029B·F02B0~F02CC)는 아래 번호 글리프 규칙
  983788: "\u25C7",
  // 작은 빈 마름모 글머리
  983803: "\u25B8",
  // 중첩 표 글머리
  983975: "\u229F",
  // 둥근 네모 안 −
  983976: "\u229E",
  // 둥근 네모 안 +
  984026: "\u25A1",
  // 둥근 모서리 빈 네모 글머리
  984063: "\u25A1",
  // 표 셀 제목 빈 네모 글머리
  985094: "\u250C",
  // 텍스트 다이어그램 괘선 조각
  985095: "\u252C",
  985096: "\u2510",
  985100: "\u2514",
  985102: "\u2518",
  985104: "\u2502",
  985116: "\u2508",
  // 점선 괘선 조각
  985138: "\u2550",
  // 이중 가로 괘선 조각
  985160: "\u2501"
  // 굵은 가로 막대 글머리
};
function enclosedNumber(n) {
  return n === 0 ? "\u24EA" : circledNumber(n - 1);
}
function tensDigit(code) {
  if (code >= 983688 && code <= 983697) return code - 983688;
  if (code >= 983738 && code <= 983746) return code - 983737;
  return void 0;
}
function unitsDigit(code) {
  if (code >= 983698 && code <= 983707) return code - 983698;
  if (code >= 983747 && code <= 983756) return code - 983747;
  return void 0;
}
function numberGlyph(code) {
  const t = tensDigit(code);
  if (t !== void 0) return enclosedNumber(t);
  if (code >= 983728 && code <= 983737) return enclosedNumber(code - 983728);
  const u = unitsDigit(code);
  return u === void 0 ? void 0 : String(u);
}
function composeDigits(text) {
  let out = "";
  for (const c of text) {
    const code = c.codePointAt(0);
    const d = code >= 9312 && code <= 9331 ? code - 9311 : code === 9450 ? 0 : code >= 983728 && code <= 983737 ? code - 983728 : tensDigit(code) ?? unitsDigit(code);
    if (d === void 0) return text;
    out += String(d);
  }
  return out || text;
}
function pairedNumber(a, b) {
  const t = tensDigit(a.codePointAt(0) ?? 0), u = unitsDigit(b.codePointAt(0) ?? 0);
  return t !== void 0 && u !== void 0 ? enclosedNumber(t * 10 + u) : void 0;
}
function composeText(chars, enclosed) {
  return enclosed && /^\d{1,2}$/.test(chars) ? enclosedNumber(Number(chars)) : chars;
}
function mapPuaChar(code) {
  if (code >= 61472 && code <= 61695) {
    return BMP_SYMBOL_MAP[code - 61440] ?? wingdingsChar(code - 61440);
  }
  if (code >= 983040 && code <= 985599) {
    return numberGlyph(code) ?? SUPPLEMENTARY_MAP[code];
  }
  return void 0;
}
function mapPuaText(text) {
  let out = "";
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const pair = i + 1 < chars.length ? pairedNumber(chars[i], chars[i + 1]) : void 0;
    if (pair !== void 0) {
      out += pair;
      i++;
      continue;
    }
    out += mapPuaChar(chars[i].codePointAt(0)) ?? chars[i];
  }
  return out;
}

export {
  WINGDINGS,
  hangulOrdinal,
  circledNumber,
  circledHangul,
  hangulAmount,
  romanNumeral,
  enclosedNumber,
  composeDigits,
  pairedNumber,
  composeText,
  mapPuaText
};
