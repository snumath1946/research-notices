import {
  KordocError
} from "./chunk-CEYITKNO.js";

// src/roundtrip/zip-patch.ts
import { deflateRawSync } from "./node-shims.js";
var EOCD_SIG = 101010256;
var CD_SIG = 33639248;
var LOCAL_SIG = 67324752;
var ZIP64_EOCD_LOC_SIG = 117853008;
function readZipEntries(buf) {
  const { entries } = parseCentralDirectory(buf);
  const result = /* @__PURE__ */ new Map();
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  for (const e of entries) {
    const dataStart = localDataStart(view, e.localOffset);
    result.set(e.name, { method: e.method, compData: buf.subarray(dataStart, dataStart + e.compSize) });
  }
  return result;
}
function localDataStart(view, localOffset) {
  if (view.getUint32(localOffset, true) !== LOCAL_SIG) {
    throw new KordocError("ZIP \uB85C\uCEEC \uD5E4\uB354 \uC2DC\uADF8\uB2C8\uCC98 \uBD88\uC77C\uCE58");
  }
  const nameLen = view.getUint16(localOffset + 26, true);
  const extraLen = view.getUint16(localOffset + 28, true);
  return localOffset + 30 + nameLen + extraLen;
}
function copyBytes(buf, start, end) {
  return new Uint8Array(buf.subarray(start, end));
}
function parseCentralDirectory(buf) {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const minEocd = Math.max(0, buf.length - 22 - 65535);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= minEocd; i--) {
    if (view.getUint32(i, true) === EOCD_SIG && i + 22 + view.getUint16(i + 20, true) === buf.length) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    for (let i = buf.length - 22; i >= minEocd; i--) {
      if (view.getUint32(i, true) !== EOCD_SIG) continue;
      if (i + 22 + view.getUint16(i + 20, true) > buf.length) continue;
      const cand = view.getUint32(i + 16, true);
      if (cand < buf.length - 4 && view.getUint32(cand, true) === CD_SIG) {
        eocdOffset = i;
        break;
      }
    }
  }
  if (eocdOffset < 0) throw new KordocError("ZIP EOCD\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdSize = view.getUint32(eocdOffset + 12, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset === 4294967295 || totalEntries === 65535) throw new KordocError("ZIP64\uB294 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  if (eocdOffset >= 20 && view.getUint32(eocdOffset - 20, true) === ZIP64_EOCD_LOC_SIG) {
    throw new KordocError("ZIP64\uB294 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  }
  const decoder = new TextDecoder("utf-8");
  const entries = [];
  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (view.getUint32(pos, true) !== CD_SIG) throw new KordocError("ZIP Central Directory \uC190\uC0C1");
    const flags = view.getUint16(pos + 8, true);
    const method = view.getUint16(pos + 10, true);
    const crc = view.getUint32(pos + 16, true);
    const compSize = view.getUint32(pos + 20, true);
    const uncompSize = view.getUint32(pos + 24, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    if (compSize === 4294967295 || uncompSize === 4294967295 || localOffset === 4294967295) {
      throw new KordocError("ZIP64\uB294 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
    }
    const name = decoder.decode(buf.subarray(pos + 46, pos + 46 + nameLen));
    const cdEnd = pos + 46 + nameLen + extraLen + commentLen;
    entries.push({ cdStart: pos, cdEnd, name, flags, method, crc, compSize, uncompSize, localOffset });
    pos = cdEnd;
  }
  return { entries, cdOffset, cdSize, eocdOffset };
}
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(data) {
  let crc = 4294967295;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 255] ^ crc >>> 8;
  }
  return (crc ^ 4294967295) >>> 0;
}
function patchZipEntries(original, replacements, additions) {
  const { entries, cdOffset, eocdOffset } = parseCentralDirectory(original);
  const view = new DataView(original.buffer, original.byteOffset, original.byteLength);
  for (const name of replacements.keys()) {
    if (!entries.some((e) => e.name === name)) throw new KordocError(`ZIP\uC5D0 \uC5C6\uB294 \uC5D4\uD2B8\uB9AC: ${name}`);
  }
  if (additions) {
    for (const name of additions.keys()) {
      if (entries.some((e) => e.name === name)) throw new KordocError(`ZIP\uC5D0 \uC774\uBBF8 \uC788\uB294 \uC5D4\uD2B8\uB9AC: ${name}`);
    }
  }
  const byLocal = [...entries].sort((a, b) => a.localOffset - b.localOffset);
  const segments = [];
  const newLocalOffset = /* @__PURE__ */ new Map();
  const newMeta = /* @__PURE__ */ new Map();
  let offset = 0;
  for (let i = 0; i < byLocal.length; i++) {
    const e = byLocal[i];
    const segEnd = i + 1 < byLocal.length ? byLocal[i + 1].localOffset : cdOffset;
    newLocalOffset.set(e, offset);
    const newData = replacements.get(e.name);
    if (newData === void 0) {
      const seg = original.subarray(e.localOffset, segEnd);
      segments.push(seg);
      offset += seg.length;
      continue;
    }
    if (view.getUint32(e.localOffset, true) !== LOCAL_SIG) throw new KordocError("ZIP \uB85C\uCEEC \uD5E4\uB354 \uC2DC\uADF8\uB2C8\uCC98 \uBD88\uC77C\uCE58");
    const nameLen = view.getUint16(e.localOffset + 26, true);
    const extraLen = view.getUint16(e.localOffset + 28, true);
    const headerLen = 30 + nameLen + extraLen;
    const header = copyBytes(original, e.localOffset, e.localOffset + headerLen);
    const hview = new DataView(header.buffer, header.byteOffset, header.byteLength);
    const method = e.method;
    if (method !== 0 && method !== 8) {
      throw new KordocError(`\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 ZIP \uC555\uCD95 \uBC29\uC2DD(method=${method}): ${e.name} \u2014 STORE(0)/DEFLATE(8)\uB9CC \uAD50\uCCB4 \uAC00\uB2A5`);
    }
    const compData = method === 0 ? newData : new Uint8Array(deflateRawSync(newData));
    const crc = crc32(newData);
    const flags = e.flags & ~8;
    hview.setUint16(6, flags, true);
    hview.setUint32(14, crc, true);
    hview.setUint32(18, compData.length, true);
    hview.setUint32(22, newData.length, true);
    segments.push(header, compData);
    offset += headerLen + compData.length;
    newMeta.set(e, { crc, compSize: compData.length, uncompSize: newData.length, flags });
  }
  const added = [];
  if (additions) {
    const encoder = new TextEncoder();
    for (const [name, data] of additions) {
      const nameBytes = encoder.encode(name);
      const deflated = new Uint8Array(deflateRawSync(data));
      const method = deflated.length < data.length ? 8 : 0;
      const compData = method === 8 ? deflated : data;
      const crc = crc32(data);
      const header = new Uint8Array(30 + nameBytes.length);
      const hv = new DataView(header.buffer);
      hv.setUint32(0, LOCAL_SIG, true);
      hv.setUint16(4, 20, true);
      hv.setUint16(6, 2048, true);
      hv.setUint16(8, method, true);
      hv.setUint16(10, 0, true);
      hv.setUint16(12, 33, true);
      hv.setUint32(14, crc, true);
      hv.setUint32(18, compData.length, true);
      hv.setUint32(22, data.length, true);
      hv.setUint16(26, nameBytes.length, true);
      hv.setUint16(28, 0, true);
      header.set(nameBytes, 30);
      added.push({ nameBytes, crc, compSize: compData.length, uncompSize: data.length, method, localOffset: offset });
      segments.push(header, compData);
      offset += header.length + compData.length;
    }
  }
  const newCdOffset = offset;
  for (const e of entries) {
    const cd = copyBytes(original, e.cdStart, e.cdEnd);
    const cview = new DataView(cd.buffer, cd.byteOffset, cd.byteLength);
    cview.setUint32(42, newLocalOffset.get(e), true);
    const meta = newMeta.get(e);
    if (meta) {
      cview.setUint16(8, meta.flags, true);
      cview.setUint32(16, meta.crc, true);
      cview.setUint32(20, meta.compSize, true);
      cview.setUint32(24, meta.uncompSize, true);
    }
    segments.push(cd);
    offset += cd.length;
  }
  for (const a of added) {
    const cd = new Uint8Array(46 + a.nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, CD_SIG, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 2048, true);
    cv.setUint16(10, a.method, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 33, true);
    cv.setUint32(16, a.crc, true);
    cv.setUint32(20, a.compSize, true);
    cv.setUint32(24, a.uncompSize, true);
    cv.setUint16(28, a.nameBytes.length, true);
    cv.setUint32(42, a.localOffset, true);
    cd.set(a.nameBytes, 46);
    segments.push(cd);
    offset += cd.length;
  }
  const newCdSize = offset - newCdOffset;
  const eocd = copyBytes(original, eocdOffset);
  const eview = new DataView(eocd.buffer, eocd.byteOffset, eocd.byteLength);
  if (added.length > 0) {
    eview.setUint16(8, view.getUint16(eocdOffset + 8, true) + added.length, true);
    eview.setUint16(10, view.getUint16(eocdOffset + 10, true) + added.length, true);
  }
  eview.setUint32(12, newCdSize, true);
  eview.setUint32(16, newCdOffset, true);
  segments.push(eocd);
  offset += eocd.length;
  const result = new Uint8Array(offset);
  let pos = 0;
  for (const seg of segments) {
    result.set(seg, pos);
    pos += seg.length;
  }
  return result;
}

export {
  readZipEntries,
  patchZipEntries
};
