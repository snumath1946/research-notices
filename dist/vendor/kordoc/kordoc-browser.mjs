import './node-shims.js';
import { parse, parsePdf, parseHwpx, parseHwp, parseDocx, parseXlsx, parseXls } from './chunk-BVJX756H.js';
import { markdownToHwpx } from './chunk-A36NOLXN.js';
import { blocksToMarkdown } from './chunk-ZMLZVD3J.js';
import { VERSION } from './chunk-CEYITKNO.js';

export { VERSION, parse, parsePdf, parseHwpx, parseHwp, parseDocx, parseXlsx, parseXls, markdownToHwpx, blocksToMarkdown };

export async function parseGongmunBytes(bytes, options = {}) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const ab = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  return parse(ab, { images: false, ocr: false, htmlCellLinks: true, ...options });
}
