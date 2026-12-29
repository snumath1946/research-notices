import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AUTH_COOKIE_NAME,
  SESSION_TTL_MS,
  checkRateLimit,
  isLoopbackRequest,
  isRequestAuthenticated,
  issueSessionToken,
  loadAdminAuthConfig,
  recordLoginResult,
  saveAdminAuthConfig,
  verifyPasswordAgainstRecord
} from './scripts/admin-security.mjs';
import { runGitSync } from './scripts/git-sync.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = join(__dirname, 'dist');
const STORAGE_DIR = join(__dirname, 'storage');
const CATALOG_JSON_PATH = join(STORAGE_DIR, 'catalog.json');
const DIST_NOTICES_JS_PATH = join(DIST_DIR, 'data/notices.js');

process.env.KORDOC_OFFLINE = '1';
process.env.KORDOC_NO_HANCOM = '1';

await import(join(DIST_DIR, 'assets/gongmun-engine.js'));
await import(join(DIST_DIR, 'assets/model.js'));

const G = globalThis.GongmunEngine;
const M = globalThis.ResearchNoticesModel;
const kordoc = await import('kordoc');

const MAX_DOC_BYTES = 50 * 1024 * 1024;
const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.hwpx': 'application/hwp+zip',
  '.hwp': 'application/x-hwp',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.txt': 'text/plain; charset=utf-8',
  '.ics': 'text/calendar; charset=utf-8'
};

async function loadCatalog() {
  await mkdir(STORAGE_DIR, { recursive: true });
  const hasStorage = existsSync(CATALOG_JSON_PATH);
  const hasDist = existsSync(DIST_NOTICES_JS_PATH);
  if (hasStorage && hasDist) {
    const [stStorage, stDist] = await Promise.all([stat(CATALOG_JSON_PATH), stat(DIST_NOTICES_JS_PATH)]);
    if (stDist.mtimeMs > stStorage.mtimeMs + 500) {
      const parsed = M.parseCatalogScript(await readFile(DIST_NOTICES_JS_PATH, 'utf8'));
      await writeFile(CATALOG_JSON_PATH, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
      return parsed;
    }
  }
  if (hasStorage) {
    return JSON.parse(await readFile(CATALOG_JSON_PATH, 'utf8'));
  }
  if (hasDist) {
    const parsed = M.parseCatalogScript(await readFile(DIST_NOTICES_JS_PATH, 'utf8'));
    await writeFile(CATALOG_JSON_PATH, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
    return parsed;
  }
  return {
    meta: {
      title: '연구과제 공모 안내',
      organization: '서울대학교 수리과학부',
      contact: 'songh2@snu.ac.kr',
      repository: 'snumath1946/research-notices',
      reviewedAt: new Date().toISOString().slice(0, 10),
      draft: false,
      schemaVersion: 3
    },
    notices: []
  };
}

async function saveCatalog(catalog) {
  catalog.meta = {
    ...catalog.meta,
    reviewedAt: new Date().toISOString().slice(0, 10)
  };
  await mkdir(STORAGE_DIR, { recursive: true });
  await mkdir(join(DIST_DIR, 'data'), { recursive: true });
  await writeFile(CATALOG_JSON_PATH, JSON.stringify(catalog, null, 2), 'utf8');
  await writeFile(DIST_NOTICES_JS_PATH, M.catalogScript(catalog), 'utf8');
  return catalog;
}

function readRawBody(req, maxBytes) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        rejectBody(Object.assign(new Error(`파일 크기가 허용 한도(${Math.round(maxBytes / 1048576)}MB)를 초과했습니다.`), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolveBody(Buffer.concat(chunks)));
    req.on('error', rejectBody);
  });
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders
  });
  res.end(JSON.stringify(payload));
}

function sanitizeId(raw) {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `notice-${randomUUID().slice(0, 8)}`;
}

function gongmunMarkupToPlainMarkdownForHwpx(gongmunBody) {
  return String(gongmunBody || '')
    .replace(/<span class="gm-cell-line[^"]*">([\s\S]*?)<\/span>/gi, '$1')
    .trim();
}

function buildAuthCookieHeader(token, maxAgeSec = Math.floor(SESSION_TTL_MS / 1000)) {
  return `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}`;
}

export async function handlePortalRequest(req, res) {
  try {
    const url = new URL(req.url || '/', `http://${req.headers?.host || '127.0.0.1'}`);
    const pathname = decodeURIComponent(url.pathname);
    const authConfig = await loadAdminAuthConfig(__dirname);
    const authenticated = isRequestAuthenticated(req, authConfig);
    const localLoopback = isLoopbackRequest(req);

    // 1. API: Server, kordoc, auth & git-push capability check
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        mode: 'server',
        kordocVersion: kordoc.VERSION || '4.25.2',
        authRequired: Boolean(authConfig.enabled),
        authenticated,
        hideEntryButtonsForGuests: Boolean(authConfig.hideEntryButtonsForGuests),
        localLoopback,
        gitPushAvailable: localLoopback,
        features: ['pdf', 'hwpx', 'hwp', 'docx', 'xlsx', 'export-hwpx', 'persistent-storage', 'admin-auth', 'git-push']
      });
    }

    // 1b. API: Auth status / Login / Logout / Local password setup
    if (req.method === 'GET' && pathname === '/api/auth/status') {
      return sendJson(res, 200, {
        ok: true,
        authRequired: Boolean(authConfig.enabled),
        authenticated,
        source: authConfig.source,
        localLoopback
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const rate = checkRateLimit(req);
      if (!rate.allowed) {
        return sendJson(res, 429, { error: `비밀번호 입력 시도가 너무 많습니다. ${rate.waitSec}초 후 다시 시도해 주세요.` });
      }
      const raw = await readRawBody(req, 64 * 1024);
      const { password } = JSON.parse(raw.toString('utf8') || '{}');
      if (!authConfig.enabled) {
        const token = issueSessionToken();
        return sendJson(res, 200, { ok: true, authenticated: true, token }, { 'Set-Cookie': buildAuthCookieHeader(token) });
      }
      const valid = verifyPasswordAgainstRecord(password, authConfig);
      recordLoginResult(req, valid);
      if (!valid) {
        return sendJson(res, 401, { error: '관리자 비밀번호가 일치하지 않습니다.' });
      }
      const token = issueSessionToken();
      return sendJson(res, 200, { ok: true, authenticated: true, token }, { 'Set-Cookie': buildAuthCookieHeader(token) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      return sendJson(res, 200, { ok: true, authenticated: false }, { 'Set-Cookie': buildAuthCookieHeader('', 0) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/setup') {
      if (!localLoopback) {
        return sendJson(res, 403, { error: '관리자 비밀번호 설정·변경은 로컬 PC(127.0.0.1) 접속에서만 가능합니다.' });
      }
      if (authConfig.enabled && !authenticated) {
        return sendJson(res, 401, { error: '기존 관리자 비밀번호로 먼저 잠금을 해제해 주세요.' });
      }
      const raw = await readRawBody(req, 64 * 1024);
      const body = JSON.parse(raw.toString('utf8') || '{}');
      if (body.disable) {
        await saveAdminAuthConfig(__dirname, { disable: true });
        return sendJson(res, 200, { ok: true, authRequired: false, authenticated: true }, { 'Set-Cookie': buildAuthCookieHeader('', 0) });
      }
      const saved = await saveAdminAuthConfig(__dirname, {
        password: body.password,
        syncStaticLock: body.syncStaticLock !== false,
        hideEntryButtonsForGuests: body.hideEntryButtonsForGuests !== false
      });
      const token = issueSessionToken();
      return sendJson(
        res,
        200,
        { ok: true, authRequired: Boolean(saved.enabled), authenticated: true, token },
        { 'Set-Cookie': buildAuthCookieHeader(token) }
      );
    }

    // 2. API: Get live notices catalog (public read)
    if (req.method === 'GET' && pathname === '/api/notices') {
      const catalog = await loadCatalog();
      return sendJson(res, 200, catalog);
    }

    // Require admin authentication for all admin / mutating APIs below when auth is enabled
    const isAdminProtectedEndpoint =
      pathname === '/api/parse-gongmun' ||
      pathname === '/api/attachments' ||
      pathname === '/api/git-push' ||
      (pathname === '/api/notices' && req.method === 'POST') ||
      (pathname.startsWith('/api/notices/') && (req.method === 'PUT' || req.method === 'DELETE'));

    if (isAdminProtectedEndpoint && !authenticated) {
      return sendJson(res, 401, { error: '관리자 잠금 해제가 필요합니다. 비밀번호를 입력해 주세요.', authRequired: true });
    }

    // 3. API: Parse official notice (공문 PDF / HWPX / HWP / DOCX) directly via kordoc + GongmunEngine
    if (req.method === 'POST' && pathname === '/api/parse-gongmun') {
      const bytes = await readRawBody(req, MAX_DOC_BYTES);
      if (!bytes.length) return sendJson(res, 400, { error: '업로드된 파일이 비어 있습니다.' });

      const options = {
        includeLeadOrder: url.searchParams.get('includeLeadOrder') !== 'false',
        includeAttachmentsList: url.searchParams.get('includeAttachmentsList') !== 'false',
        stripApprovalFooter: url.searchParams.get('stripApprovalFooter') !== 'false',
        redactPersonalContacts: url.searchParams.get('redactPersonalContacts') !== 'false'
      };

      const parsed = await kordoc.parse(bytes, { images: false, ocr: false, htmlCellLinks: true });
      if (!parsed.success) {
        return sendJson(res, 422, { error: parsed.error || '문서를 파싱하지 못했습니다. 암호 설정 및 파일 형식을 확인해 주세요.' });
      }
      if (!parsed.markdown?.trim() && (!parsed.blocks || !parsed.blocks.length)) {
        return sendJson(res, 422, { error: '텍스트 층이 없는 스캔 문서입니다. 텍스트가 포함된 원본 공문(PDF/HWPX/HWP)을 선택해 주세요.' });
      }

      const gm = G.extractGongmunFromKordoc(parsed, options);
      const sourceHash = createHash('sha256').update(bytes).digest('hex');

      return sendJson(res, 200, {
        ok: true,
        fileType: parsed.fileType,
        pageCount: parsed.pageCount || parsed.metadata?.pageCount || 1,
        gongmunBody: gm.gongmunBody,
        rawMarkdown: parsed.markdown,
        docHeader: gm.docHeader,
        inferred: gm.inferred,
        warnings: gm.warnings,
        extraction: {
          engine: 'kordoc',
          version: kordoc.VERSION || '4.25.2',
          format: 'gongmun-v2',
          sourceHash
        }
      });
    }

    // 4. API: Upload attachment file directly to server & dist/files
    if (req.method === 'POST' && pathname === '/api/attachments') {
      const bytes = await readRawBody(req, MAX_ATTACHMENT_BYTES);
      if (!bytes.length) return sendJson(res, 400, { error: '첨부파일 내용이 비어 있습니다.' });

      const rawFilename = url.searchParams.get('filename') || 'attachment.bin';
      const year = Number(url.searchParams.get('year')) || new Date().getFullYear();
      const noticeId = sanitizeId(url.searchParams.get('noticeId') || 'draft');
      const ext = (extname(rawFilename).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.bin');
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 24);
      const relPath = `files/${year}/${noticeId}/attachments/${hash}${ext}`;
      const absPath = join(DIST_DIR, relPath);

      await mkdir(dirname(absPath), { recursive: true });
      await writeFile(absPath, bytes);

      return sendJson(res, 200, {
        ok: true,
        attachment: {
          label: rawFilename,
          filename: rawFilename,
          format: ext.replace(/^\./, '').toUpperCase() || 'FILE',
          href: relPath,
          available: true,
          size: bytes.length
        }
      });
    }

    // 5. API: Create or update a notice on the board
    if ((req.method === 'POST' && pathname === '/api/notices') || (req.method === 'PUT' && pathname.startsWith('/api/notices/'))) {
      const raw = await readRawBody(req, 10 * 1024 * 1024);
      const payload = JSON.parse(raw.toString('utf8'));
      const incoming = payload.notice || payload;

      if (!incoming?.title?.trim() || !(incoming.bodyMarkdown || incoming.bodyText || '').trim()) {
        return sendJson(res, 400, { error: '공고명과 공문 본문을 모두 입력해 주세요.' });
      }

      const catalog = await loadCatalog();
      const id = sanitizeId(pathname.startsWith('/api/notices/') ? pathname.slice('/api/notices/'.length) : incoming.id || `${incoming.year || 2027}-${randomUUID().slice(0, 8)}`);
      const existingIdx = catalog.notices.findIndex(n => n.id === id);
      const nowIso = new Date().toISOString();

      const savedNotice = {
        ...(existingIdx >= 0 ? catalog.notices[existingIdx] : {}),
        ...incoming,
        id,
        year: Number(incoming.year) || new Date().getFullYear(),
        order: Number(incoming.order) || (existingIdx >= 0 ? catalog.notices[existingIdx].order : catalog.notices.length + 1),
        bodyMarkdown: String(incoming.bodyMarkdown || incoming.bodyText || '').trim(),
        bodyText: String(incoming.bodyMarkdown || incoming.bodyText || '').trim(),
        postedAt: incoming.postedAt || (existingIdx >= 0 ? catalog.notices[existingIdx].postedAt : nowIso),
        updatedAt: nowIso
      };

      if (existingIdx >= 0) {
        catalog.notices[existingIdx] = savedNotice;
      } else {
        catalog.notices.unshift(savedNotice);
      }

      await saveCatalog(catalog);
      return sendJson(res, 200, { ok: true, notice: savedNotice, catalog });
    }

    // 6. API: Delete a notice
    if (req.method === 'DELETE' && pathname.startsWith('/api/notices/')) {
      const id = decodeURIComponent(pathname.slice('/api/notices/'.length));
      const catalog = await loadCatalog();
      const before = catalog.notices.length;
      catalog.notices = catalog.notices.filter(n => n.id !== id);
      if (catalog.notices.length === before) {
        return sendJson(res, 404, { error: '삭제할 공고를 찾지 못했습니다.' });
      }
      await saveCatalog(catalog);
      return sendJson(res, 200, { ok: true, catalog });
    }

    // 6b. API: One-click Git commit & push from local server
    if (req.method === 'POST' && pathname === '/api/git-push') {
      if (!localLoopback) {
        return sendJson(res, 403, { error: 'GitHub 자동 푸시는 로컬 PC(127.0.0.1) 서버에서만 실행할 수 있습니다.' });
      }
      const raw = await readRawBody(req, 64 * 1024);
      const opts = raw.length ? JSON.parse(raw.toString('utf8')) : {};
      const result = await runGitSync({
        rootDir: __dirname,
        remoteUrl: opts.remoteUrl || '',
        branch: opts.branch || 'main',
        message: opts.message || '',
        forcePush: Boolean(opts.forcePush),
        skipPush: Boolean(opts.skipPush)
      });
      return sendJson(res, 200, result);
    }

    // 7. API: Export any notice back to Korean Official HWPX document via kordoc (public read utility)
    if (req.method === 'POST' && pathname === '/api/export-hwpx') {
      const raw = await readRawBody(req, 5 * 1024 * 1024);
      const notice = JSON.parse(raw.toString('utf8'));
      const md = gongmunMarkupToPlainMarkdownForHwpx(notice.bodyMarkdown || notice.bodyText || '');
      const hwpxBuf = await kordoc.markdownToHwpx(`# ${notice.fullTitle || notice.title || '연구과제 공모 안내'}\n\n${md}`, {
        gongmun: {
          preset: 'official',
          docHead: {
            org: '서울대학교 수리과학부',
            to: notice.docHeader?.receiver || '수리과학부 연구자',
            via: notice.via || '',
            title: notice.fullTitle || notice.title || '연구과제 공모 안내'
          }
        }
      });
      const outBytes = Buffer.from(hwpxBuf);
      const safeName = encodeURIComponent(`${notice.year || ''}_${notice.title || '연구과제공모안내'}.hwpx`);
      res.writeHead(200, {
        'Content-Type': 'application/hwp+zip',
        'Content-Disposition': `attachment; filename*=UTF-8''${safeName}`,
        'Content-Length': String(outBytes.length),
        'Cache-Control': 'no-store'
      });
      res.end(outBytes);
      return;
    }

    // 8. Static file serving from dist/
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { error: '허용되지 않은 요청 방식입니다.' });
    }

    const relReq = pathname === '/' ? '/index.html' : pathname;
    const safePath = resolve(DIST_DIR, '.' + normalize(relReq));
    if (!safePath.startsWith(DIST_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    let targetPath = safePath;
    const st = await stat(targetPath).catch(() => null);
    if (st?.isDirectory()) {
      targetPath = join(targetPath, 'index.html');
    }
    const fileStat = await stat(targetPath).catch(() => null);
    if (!fileStat || !fileStat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('요청하신 파일을 찾을 수 없습니다.');
      return;
    }

    const ext = extname(targetPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const data = await readFile(targetPath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': ext === '.wasm' ? 'public, max-age=3600' : 'no-store, no-cache, must-revalidate, max-age=0',
      'Pragma': 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (err) {
    const status = err?.status || 500;
    sendJson(res, status, { error: err?.message || '서버 처리 중 오류가 발생했습니다.' });
  }
}

export function createPortalServer() {
  return createServer((req, res) => handlePortalRequest(req, res));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4190;
  const host = process.env.HOST || '127.0.0.1';
  const authCfg = await loadAdminAuthConfig(__dirname);
  const server = createPortalServer();
  server.listen(port, host, () => {
    const addr = server.address();
    console.log(`\n============================================================`);
    console.log(` 서울대학교 수리과학부 연구과제 공모 안내 웹 포털 (kordoc ${kordoc.VERSION} 내장)`);
    console.log(` - 게시판 주소:   http://${host}:${addr.port}/`);
    console.log(` - 공문 등록/관리: http://${host}:${addr.port}/admin.html`);
    console.log(` - 관리자 잠금:   ${authCfg.enabled ? '활성화됨 (비밀번호 보호 중)' : '비활성 (npm run set-password 로 설정 가능)'}`);
    console.log(` - GitHub 배포:   관리 화면 원클릭 버튼 또는 npm run push`);
    console.log(`============================================================\n`);
  });
}
