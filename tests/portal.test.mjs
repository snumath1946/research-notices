import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { Script } from 'node:vm';
import { mkdir, mkdtemp, readFile, rm, copyFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handlePortalRequest } from '../server.mjs';
import { runGitSync, mergeCatalogThreeWay } from '../scripts/git-sync.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

await import(join(rootDir, 'dist/assets/gongmun-engine.js'));
await import(join(rootDir, 'dist/assets/model.js'));
await import(join(rootDir, 'dist/assets/i18n.js'));

const G = globalThis.GongmunEngine;
const M = globalThis.ResearchNoticesModel;

const UNLOCKED_LOCK_JS = `window.ResearchNoticesAdminLock = {\n  "enabled": false,\n  "hideEntryButtonsForGuests": true,\n  "algorithm": "PBKDF2-SHA256",\n  "iterations": 120000,\n  "saltHex": "",\n  "hashHex": "",\n  "updatedAt": null\n};\n`;

function readJpegDimensions(buf) {
  let offset = 2;
  while (offset + 8 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    if (marker === 0xc0 || marker === 0xc2) {
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      return { width, height };
    }
    const segLen = buf.readUInt16BE(offset + 2);
    offset += 2 + segLen;
  }
  return null;
}

async function withTemporaryUnlockedAuth(fn) {
  const authStoragePath = join(rootDir, 'storage/admin-auth.json');
  const distLockPath = join(rootDir, 'dist/data/admin-lock.js');
  const hadAuthStorage = existsSync(authStoragePath);
  const backupAuthStorage = hadAuthStorage ? await readFile(authStoragePath, 'utf8') : null;
  const backupLock = existsSync(distLockPath) ? await readFile(distLockPath, 'utf8') : UNLOCKED_LOCK_JS;

  await rm(authStoragePath, { force: true });
  await writeFile(distLockPath, UNLOCKED_LOCK_JS, 'utf8');

  try {
    return await fn({ authStoragePath, distLockPath });
  } finally {
    if (hadAuthStorage && backupAuthStorage !== null) {
      await mkdir(dirname(authStoragePath), { recursive: true });
      await writeFile(authStoragePath, backupAuthStorage, 'utf8');
    } else {
      await rm(authStoragePath, { force: true });
    }
    await writeFile(distLockPath, backupLock, 'utf8');
  }
}

async function invokeServer(method, reqUrl, { headers = {}, body = null } = {}) {
  const chunks = [];
  if (body !== null && body !== undefined) {
    chunks.push(
      Buffer.isBuffer(body)
        ? body
        : (body instanceof Uint8Array ? Buffer.from(body) : Buffer.from(String(body)))
    );
  }
  const req = Readable.from(chunks);
  req.method = method;
  req.url = reqUrl;
  req.headers = { host: 'localhost', ...headers };
  req.socket = { remoteAddress: '127.0.0.1' };

  let statusCode = 200;
  let resHeaders = {};
  const outChunks = [];

  let resolveDone;
  const donePromise = new Promise(r => { resolveDone = r; });

  const res = {
    writeHead(status, hdrs = {}) {
      statusCode = status;
      resHeaders = Object.fromEntries(Object.entries(hdrs).map(([k, v]) => [k.toLowerCase(), v]));
    },
    end(chunk) {
      if (chunk !== undefined && chunk !== null) {
        outChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      resolveDone();
    }
  };

  await Promise.all([handlePortalRequest(req, res), donePromise]);
  const rawBuffer = Buffer.concat(outChunks);
  return {
    status: statusCode,
    headers: resHeaders,
    buffer: rawBuffer,
    text: () => rawBuffer.toString('utf8'),
    json: () => JSON.parse(rawBuffer.toString('utf8'))
  };
}

test('1. Catalog contains all core SNU 2027 notices in authentic Gongmun format & privacy-redacted', async () => {
  const scriptText = await readFile(join(rootDir, 'dist/data/notices.js'), 'utf8');
  const catalog = M.parseCatalogScript(scriptText);
  assert.ok(catalog.notices.length >= 7);

  const coreIds = ['2027-leader-r1', '2027-early-career-r1', '2027-deep-focus-r1', '2027-core-r1'];
  for (const id of coreIds) {
    const notice = catalog.notices.find(n => n.id === id);
    assert.ok(notice, `Missing core notice ${id}`);
    assert.ok(notice.bodyMarkdown.includes('가. 사업내용'), `${notice.id} missing 가. 사업내용`);
    assert.ok(notice.bodyMarkdown.includes('나. 신청기간'), `${notice.id} missing 나. 신청기간`);
    assert.ok(notice.bodyMarkdown.includes('사. 문의처'), `${notice.id} missing 사. 문의처`);
    assert.ok(notice.bodyMarkdown.includes('rowspan='), `${notice.id} should preserve merged HTML table cells`);
    assert.ok(notice.bodyMarkdown.includes('<u>'), `${notice.id} should preserve original underline emphasis`);
    assert.ok(notice.schedules.length >= 1, `${notice.id} should have extracted KST schedules`);
    assert.ok(!notice.bodyMarkdown.includes('전결 권순덕'), `${notice.id} should strip approval signature table`);
    assert.ok(!notice.bodyMarkdown.includes('안예린 대리'), `${notice.id} should redact individual staff names`);
    assert.ok(!notice.bodyMarkdown.includes('김주한'), `${notice.id} should redact personal name next to reg number`);

    const rendered = G.renderGongmunHtml(notice.bodyMarkdown);
    assert.ok(rendered.includes('class="gm-line gm-ga"'), 'renders 가. section hierarchy');
    assert.ok(rendered.includes('class="gm-table"'), 'renders Gongmun styled tables');
    assert.ok(rendered.includes('class="gm-attach"'), 'renders 붙임 block');
  }

  const leader = catalog.notices.find(n => n.id === '2027-leader-r1');
  assert.ok(Array.isArray(leader.revisions) && leader.revisions.length >= 1, 'leader notice preserves amendment revision diff');

  const early = catalog.notices.find(n => n.id === '2027-early-career-r1');
  assert.equal(early.schedules[0].researcherEnd, '2026-12-08T13:00:00+09:00');
  assert.equal(early.schedules[0].internalDocEnd, '2026-12-07T13:00:00+09:00');
});

test('2. Full-stack portal routes, /api/parse-gongmun, attachment upload, CRUD, and HWPX export + browser WASM roundtrip', async () => {
  await withTemporaryUnlockedAuth(async () => {
    const backupCatalogPath = join(rootDir, 'storage/catalog.backup.json');
    const liveCatalogPath = join(rootDir, 'storage/catalog.json');
    const distNoticesPath = join(rootDir, 'dist/data/notices.js');
    const backupDistNoticesPath = join(rootDir, 'storage/notices.backup.js');

    if (existsSync(liveCatalogPath)) await copyFile(liveCatalogPath, backupCatalogPath);
    if (existsSync(distNoticesPath)) await copyFile(distNoticesPath, backupDistNoticesPath);

    try {
      const initialNoticesRes = await invokeServer('GET', '/api/notices');
      const initialCount = initialNoticesRes.json().notices.length;

      const healthRes = await invokeServer('GET', '/api/health');
      assert.equal(healthRes.status, 200);
      const health = healthRes.json();
      assert.equal(health.ok, true);
      assert.equal(health.kordocVersion, '4.25.2');
      assert.equal(health.gitPushAvailable, true);

      const indexRes = await invokeServer('GET', '/');
      assert.equal(indexRes.status, 200);
      assert.ok(indexRes.text().includes('수리과학부 연구과제 공모 안내'));
      assert.ok(indexRes.text().includes('theme-toggle'));

      const adminRes = await invokeServer('GET', '/admin.html');
      assert.equal(adminRes.status, 200);
      assert.ok(adminRes.text().includes('접수 공문 파일 바로 분석'));
      assert.ok(adminRes.text().includes('게시판 등록 + GitHub 자동 푸시'));
      assert.ok(adminRes.text().includes('admin-lock-gate'));

      const wasmRes = await invokeServer('GET', '/vendor/kordoc/hayro-pdf.wasm');
      assert.equal(wasmRes.status, 200);
      assert.equal(wasmRes.headers['content-type'], 'application/wasm');
      assert.ok(wasmRes.buffer.length > 1000000);

      const leaderPdf = await readFile(join(rootDir, 'tests/fixtures/2027-leader-r1.pdf'));
      const parseRes = await invokeServer('POST', '/api/parse-gongmun', {
        headers: { 'content-type': 'application/pdf' },
        body: leaderPdf
      });
      assert.equal(parseRes.status, 200);
      const parsedJson = parseRes.json();
      assert.equal(parsedJson.ok, true);
      assert.equal(parsedJson.inferred.family, '리더연구');
      assert.equal(parsedJson.docHeader.execNumber, '자연과학대학-58107(2026.11.18.)');
      assert.ok(parsedJson.gongmunBody.includes('1) 시스템 관련 문의: IRIS운영단(1877-2041)'));
      assert.ok(parsedJson.gongmunBody.includes('붙임 1. 공고문 및 과제 신청 요강 각 1부.'));

      const attRes = await invokeServer('POST', '/api/attachments?filename=sample-guide.txt&year=2027&noticeId=2027-test-post', {
        body: Buffer.from('샘플 신청요강 안내문')
      });
      assert.equal(attRes.status, 200);
      const attJson = attRes.json();
      assert.equal(attJson.ok, true);

      const dlRes = await invokeServer('GET', `/${attJson.attachment.href}`);
      assert.equal(dlRes.status, 200);
      assert.equal(dlRes.text(), '샘플 신청요강 안내문');

      const createRes = await invokeServer('POST', '/api/notices', {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          notice: {
            id: '2027-test-post',
            year: 2027,
            title: '테스트 연구사업',
            fullTitle: '2027년도 테스트 신규과제 공모 안내',
            family: '테스트연구',
            round: '1차 신규과제',
            bodyMarkdown: G.buildStandardTemplate(2027),
            schedules: parsedJson.inferred.schedules,
            attachments: [attJson.attachment]
          }
        })
      });
      assert.equal(createRes.status, 200);
      const created = createRes.json();
      assert.equal(created.catalog.notices.length, initialCount + 1);

      const hwpxRes = await invokeServer('POST', '/api/export-hwpx', {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(created.notice)
      });
      assert.equal(hwpxRes.status, 200);
      assert.equal(hwpxRes.headers['content-type'], 'application/hwp+zip');
      assert.ok(hwpxRes.buffer.byteLength > 5000);

      const browserKd = await import(join(rootDir, 'dist/vendor/kordoc/kordoc-browser.mjs'));
      const roundtripHwpx = await browserKd.parseGongmunBytes(new Uint8Array(hwpxRes.buffer));
      assert.equal(roundtripHwpx.success, true, `HWPX roundtrip failed: ${roundtripHwpx.error}`);
      assert.ok(roundtripHwpx.markdown.includes('사업내용'));

      const roundtripPdf = await browserKd.parseGongmunBytes(new Uint8Array(leaderPdf));
      assert.equal(roundtripPdf.success, true);
      const gmFromBrowser = G.extractGongmunFromKordoc(roundtripPdf);
      assert.ok(gmFromBrowser.gongmunBody.includes('▪'));
      assert.ok(gmFromBrowser.gongmunBody.includes('rowspan='));

      const earlyPdf = await readFile(join(rootDir, 'tests/fixtures/2027-early-career-r1.pdf'));
      const roundtripEarly = await browserKd.parseGongmunBytes(new Uint8Array(earlyPdf));
      assert.equal(roundtripEarly.success, true);
      const gmEarlyBrowser = G.extractGongmunFromKordoc(roundtripEarly);
      assert.ok(gmEarlyBrowser.gongmunBody.includes('①'));
      assert.ok(gmEarlyBrowser.gongmunBody.includes('②'));

      const delRes = await invokeServer('DELETE', '/api/notices/2027-test-post');
      assert.equal(delRes.status, 200);
      await rm(join(rootDir, 'dist/files/2027/2027-test-post'), { recursive: true, force: true });
    } finally {
      if (existsSync(backupCatalogPath)) {
        await copyFile(backupCatalogPath, liveCatalogPath);
        await rm(backupCatalogPath, { force: true });
      }
      if (existsSync(backupDistNoticesPath)) {
        await copyFile(backupDistNoticesPath, distNoticesPath);
        await rm(backupDistNoticesPath, { force: true });
      }
    }
  });
});

test('3. All frontend classic scripts pass JS syntax validation cleanly', async () => {
  const classicAssets = [
    'dist/assets/gongmun-engine.js',
    'dist/assets/model.js',
    'dist/assets/i18n.js',
    'dist/assets/draft-store.js',
    'dist/assets/github-store.js',
    'dist/assets/app.js',
    'dist/data/notices.js',
    'dist/data/admin-lock.js'
  ];
  for (const rel of classicAssets) {
    const code = await readFile(join(rootDir, rel), 'utf8');
    assert.doesNotThrow(() => new Script(code, { filename: rel }), `Syntax check failed for ${rel}`);
  }
});

test('4. Admin password protection (PBKDF2 + HttpOnly cookie + static lock sync) & Git auto-sync engine', async () => {
  await withTemporaryUnlockedAuth(async ({ authStoragePath, distLockPath }) => {
    const setupRes = await invokeServer('POST', '/api/auth/setup', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        password: 'snu-math-test-pw-2027',
        syncStaticLock: true,
        hideEntryButtonsForGuests: true
      })
    });
    assert.equal(setupRes.status, 200);
    const setupJson = setupRes.json();
    assert.equal(setupJson.authRequired, true);
    assert.ok(setupRes.headers['set-cookie']?.includes('snu_notice_admin='));

    const lockJsContent = await readFile(distLockPath, 'utf8');
    assert.ok(lockJsContent.includes('"enabled": true'));
    assert.ok(lockJsContent.includes('PBKDF2-SHA256'));
    assert.ok(!lockJsContent.includes('snu-math-test-pw-2027'));

    const unauthHealth = await invokeServer('GET', '/api/health');
    assert.equal(unauthHealth.json().authRequired, true);
    assert.equal(unauthHealth.json().authenticated, false);

    const unauthPost = await invokeServer('POST', '/api/notices', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ notice: { title: '차단 테스트', bodyMarkdown: '본문' } })
    });
    assert.equal(unauthPost.status, 401);

    const unauthParse = await invokeServer('POST', '/api/parse-gongmun', {
      body: Buffer.from('dummy')
    });
    assert.equal(unauthParse.status, 401);

    const badLogin = await invokeServer('POST', '/api/auth/login', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'wrong-password' })
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await invokeServer('POST', '/api/auth/login', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'snu-math-test-pw-2027' })
    });
    assert.equal(goodLogin.status, 200);
    const cookieHeader = goodLogin.headers['set-cookie'].split(';')[0];

    const authHealth = await invokeServer('GET', '/api/health', {
      headers: { cookie: cookieHeader }
    });
    assert.equal(authHealth.json().authenticated, true);

    const disableRes = await invokeServer('POST', '/api/auth/setup', {
      headers: { 'content-type': 'application/json', cookie: cookieHeader },
      body: JSON.stringify({ disable: true })
    });
    assert.equal(disableRes.status, 200);
    assert.equal(disableRes.json().authRequired, false);
    assert.equal(existsSync(authStoragePath), false);

    const tempRepo = await mkdtemp(join(tmpdir(), 'snu-git-sync-test-'));
    try {
      await mkdir(join(tempRepo, 'dist/data'), { recursive: true });
      await mkdir(join(tempRepo, 'dist/assets'), { recursive: true });
      await mkdir(join(tempRepo, 'storage'), { recursive: true });
      await copyFile(join(rootDir, 'dist/assets/gongmun-engine.js'), join(tempRepo, 'dist/assets/gongmun-engine.js'));
      await copyFile(join(rootDir, 'dist/assets/model.js'), join(tempRepo, 'dist/assets/model.js'));
      await writeFile(join(tempRepo, '.gitignore'), 'storage/\n', 'utf8');
      await writeFile(
        join(tempRepo, 'storage/catalog.json'),
        JSON.stringify({
          meta: { title: '연구과제 공모 안내', repository: 'snumath1946/research-notices' },
          notices: [{ id: '2027-sample', year: 2027, title: '자동푸시 테스트', bodyMarkdown: '1. 관련' }]
        }, null, 2),
        'utf8'
      );

      const syncRes = await runGitSync({ rootDir: tempRepo, skipPush: true });
      assert.equal(syncRes.ok, true);
      assert.equal(syncRes.initialized, true);
      assert.equal(syncRes.committed, true);
      assert.ok(syncRes.commitSha.length >= 7);
      assert.ok(existsSync(join(tempRepo, 'dist/data/notices.js')));
      assert.ok(syncRes.commitMessage.includes('연구과제 공모 안내 게시판 업데이트'));

      const secondSync = await runGitSync({ rootDir: tempRepo, skipPush: true });
      assert.equal(secondSync.ok, true);
      assert.equal(secondSync.committed, false);
    } finally {
      await rm(tempRepo, { recursive: true, force: true });
    }
  });
});

test('5. All 4 existing notices and future unmerged tables merge repeated category cells once & sort 유형A -> 유형B -> 유형C', async () => {
  const catalog = M.parseCatalogScript(await readFile(join(rootDir, 'dist/data/notices.js'), 'utf8'));
  const byId = Object.fromEntries(catalog.notices.map(n => [n.id, n]));

  const firstTable = md => md.match(/<table[\s\S]*?<\/table>/)?.[0] || '';

  const leaderT1 = firstTable(byId['2027-leader-r1'].bodyMarkdown);
  assert.equal((leaderT1.match(/>리더연구<\/td>/g) || []).length, 1);
  assert.ok(leaderT1.includes('rowspan="6" data-align="center">리더연구</td>'));
  assert.ok(leaderT1.includes('rowspan="3" data-align="center">유형A</td>'));
  assert.ok(leaderT1.includes('rowspan="3" data-align="center">유형B<br>(Top-tier)</td>'));
  assert.ok(leaderT1.indexOf('유형A') < leaderT1.indexOf('유형B'), '리더연구: 유형A must appear above 유형B');

  const earlyMd = byId['2027-early-career-r1'].bodyMarkdown;
  const earlyT1 = firstTable(earlyMd);
  assert.ok(earlyT1.includes('rowspan="4" data-align="center">신진연구</td>'));
  assert.ok(earlyT1.includes('rowspan="4" data-align="center">유형A<br>유형B</td>'));
  assert.ok(earlyT1.indexOf('▪유형A: 최대 연간 직접비 0.8억원') < earlyT1.indexOf('▪유형B: 최대 연간 직접비 1.2억원'));
  assert.ok(earlyT1.indexOf('▪유형A: 1년~3년') < earlyT1.indexOf('▪유형B: 1년~5년'));
  assert.ok(earlyMd.indexOf('신진연구(유형A)') < earlyMd.indexOf('신진연구(유형B)'));

  const deepT1 = firstTable(byId['2027-deep-focus-r1'].bodyMarkdown);
  assert.ok(deepT1.includes('rowspan="4" data-align="center">핵심연구</td>'));
  assert.ok(deepT1.includes('rowspan="4" data-align="center">한우물파기<br>기초연구</td>'));

  const coreMd = byId['2027-core-r1'].bodyMarkdown;
  const coreT1 = firstTable(coreMd);
  assert.ok(coreT1.includes('rowspan="8" data-align="center">핵심연구</td>'));
  assert.ok(coreT1.includes('rowspan="4" data-align="center">유형A<br>유형B<br>유형C</td>'));
  assert.ok(coreT1.includes('rowspan="4" data-align="center">도약형</td>'));
  assert.ok(coreT1.indexOf('▪유형A: 최대 연간 직접비 0.8억원') < coreT1.indexOf('▪유형B: 최대 연간 직접비 1.6억원'));
  assert.ok(coreT1.indexOf('▪유형B: 최대 연간 직접비 1.6억원') < coreT1.indexOf('▪유형C: 최대 연간 직접비 2.4억원'));
  assert.ok(coreMd.includes('<th>핵심연구</th><th>유형A</th><th>유형B</th><th>유형C</th><th>도약형</th><th>공통번호</th>'));

  const unmergedPipe = [
    '| 사 업 |  | 세부 내용 |  |',
    '| --- | --- | --- | --- |',
    '| 신규미래연구 | 유형B | 지원대상 | ▪교원 |',
    '| 신규미래연구 | 유형B | 연구비 | ▪10억원 |',
    '| 신규미래연구 | 유형B | 연구기간 | ▪5년 |',
    '| 신규미래연구 | 유형A | 지원대상 | ▪교원 |',
    '| 신규미래연구 | 유형A | 연구비 | ▪5억원 |',
    '| 신규미래연구 | 유형A | 연구기간 | ▪5년 |'
  ].join('\n');
  const renderedFuture = G.renderGongmunHtml(unmergedPipe);
  assert.equal((renderedFuture.match(/신규미래연구/g) || []).length, 1);
  assert.equal((renderedFuture.match(/유형A/g) || []).length, 1);
  assert.equal((renderedFuture.match(/유형B/g) || []).length, 1);
  assert.ok(renderedFuture.indexOf('유형A') < renderedFuture.indexOf('유형B'));
  assert.ok(renderedFuture.includes('<th colspan="2"><span class="gm-cell-line">사 업</span></th>'));
});

test('6. Revision/amendment diff extraction, inline <del>/<ins> rendering, and revision search indexing', async () => {
  const amendmentTable = [
    '1. 관련: 한국연구재단 기초연구본부-1234(2026.11.30.)',
    '<table>',
    '  <tr><th>구분</th><th>변경 전 (당초)</th><th>변경 후 (수정)</th></tr>',
    '  <tr><td>연구책임자 접수 마감</td><td>2026. 12. 08.(화) 13:00</td><td>2026. 12. 11.(금) 13:00</td></tr>',
    '  <tr><td>확약서 서식</td><td>기존 붙임2 서식</td><td>수정된 붙임2-1 서식</td></tr>',
    '</table>'
  ].join('\n');

  const diffs = G.extractRevisionFromGongmun(amendmentTable);
  assert.equal(diffs.length, 2);
  assert.equal(diffs[0].field, '연구책임자 접수 마감');
  assert.equal(diffs[0].before, '2026. 12. 08.(화) 13:00');
  assert.equal(diffs[0].after, '2026. 12. 11.(금) 13:00');
  assert.equal(diffs[1].field, '확약서 서식');

  const inlineDiffHtml = G.renderGongmunHtml('나. 신청기간: <del>12월 8일</del> → <ins>12월 11일</ins>');
  assert.ok(inlineDiffHtml.includes('<del>12월 8일</del>'));
  assert.ok(inlineDiffHtml.includes('<ins>12월 11일</ins>'));

  const sampleNotice = {
    id: '2027-rev-test',
    year: 2027,
    title: '리더연구',
    fullTitle: '2027년도 리더연구 공모 안내',
    bodyMarkdown: '원본 공문',
    schedules: [],
    revisions: [{
      revNumber: 1,
      date: '2026-11-30',
      title: '접수기한 연장 안내',
      changes: diffs
    }]
  };
  const foundByRevision = M.filterNotices([sampleNotice], { query: '12. 11.' });
  assert.equal(foundByRevision.length, 1);
});

test('7. Inline/merged-table/rolling schedule support, active-only filtering (hides closed calls), and 3-way Git merge', async () => {
  const catalog = M.parseCatalogScript(await readFile(join(rootDir, 'dist/data/notices.js'), 'utf8'));
  const now = new Date('2026-12-29T16:00:00+09:00');

  const gradNotice = catalog.notices.find(n => n.id === '2027-notice-cqx9l9');
  assert.ok(gradNotice, '2027-notice-cqx9l9 exists');
  assert.equal(gradNotice.year, 2027, '2027년 우수 대학원생 자율연구 must be classified under 2027년도');
  assert.deepEqual(M.getYears(catalog.notices), [2027], 'Archive contains only 2027년도 without bogus 2026 bucket');
  assert.equal(gradNotice.family, '대학원생 자율연구');
  assert.equal(gradNotice.schedules[0].researcherEnd, '2026-12-02T23:59:00+09:00');
  assert.equal(M.getStatus(gradNotice, now).key, 'closed');

  const runtimeGradClone = { ...structuredClone(gradNotice), year: 2026, schedules: [] };
  assert.equal(M.getStatus(runtimeGradClone, now).key, 'closed');
  assert.equal(runtimeGradClone.year, 2027);

  const largeGrant = catalog.notices.find(n => n.id === '2026-notice-998tw8');
  assert.ok(largeGrant, '2026-notice-998tw8 exists');
  assert.equal(largeGrant.year, 2027);
  assert.equal(largeGrant.fullTitle, '2027년도「대형 연구과제 유치 지원 사업」시행 안내');
  assert.equal(largeGrant.title, '대형 연구과제 유치 지원 사업');
  assert.equal(largeGrant.family, '대형과제 유치지원');
  assert.equal(largeGrant.agency, '서울대학교 연구정책과');
  assert.ok(!largeGrant.fullTitle.includes('수신자 참조'), 'stripped 수신자 참조 from title');
  assert.ok(!largeGrant.bodyMarkdown.includes('서울대학교자연과학대학장'), 'stripped sign-off footer from body');
  assert.ok(!largeGrant.bodyMarkdown.includes('수신자 각 학부(과)장'), 'stripped recipient footer from body');
  assert.ok(largeGrant.bodyMarkdown.trim().endsWith('끝.'), 'body ends cleanly at 끝.');
  assert.equal(M.getStatus(largeGrant, now).key, 'rolling');
  assert.equal(M.getStatus(largeGrant, now).label, '상시 신청');
  assert.equal(M.isNoticeActive(largeGrant, now), true);

  assert.equal(G.cleanGongmunTitle('수신자 참조2027년도「대형 연구과제 유치 지원 사업」시행 안내'), '2027년도「대형 연구과제 유치 지원 사업」시행 안내');
  assert.equal(G.shortenFamilyLabel('수신자 참조2027년도「대형 연구과제 유치 지원 사업」시행 안내'), '대형과제 유치지원');
  const rawBodyWithFooter = `${largeGrant.bodyMarkdown}\n서울대학교자연과학대학장\n수신자 각 학부(과)장, 연구소, 바이러스연구소장 2026.12.28.`;
  assert.ok(!G.stripTrailingAdminFooter(rawBodyWithFooter).includes('서울대학교자연과학대학장'));
  const autoRollingScheds = G.extractSchedulesFromText(largeGrant.bodyMarkdown, largeGrant.title);
  assert.equal(autoRollingScheds.length, 1);
  assert.equal(autoRollingScheds[0].rolling, true);

  const brlNotice = catalog.notices.find(n => n.id === '2026-notice-q40dpy');
  assert.ok(brlNotice, '2026-notice-q40dpy exists');
  assert.equal(brlNotice.year, 2027);
  assert.equal(brlNotice.schedules[0].researcherStart, '2027-02-25T09:00:00+09:00');
  assert.equal(brlNotice.schedules[0].researcherEnd, '2027-03-09T13:00:00+09:00');
  assert.equal(brlNotice.schedules[0].internalDocEnd, '2027-03-02T11:00:00+09:00');
  assert.equal(M.getStatus(brlNotice, now).key, 'upcoming');
  assert.equal(M.isNoticeActive(brlNotice, now), true);

  const activeOnly = M.filterNotices(catalog.notices, { status: 'active' }, now);
  assert.deepEqual(activeOnly.map(n => n.id), ['2026-notice-998tw8', '2026-notice-q40dpy']);
  const rollingOnly = M.filterNotices(catalog.notices, { status: 'rolling' }, now);
  assert.deepEqual(rollingOnly.map(n => n.id), ['2026-notice-998tw8']);

  const merged = mergeCatalogThreeWay(
    { notices: [{ id: 'dup-deleted' }, { id: 'kept-1' }] },
    { notices: [{ id: 'kept-1', year: 2027, updatedAt: '2026-12-29T05:00:00Z', schedules: [{ researcherEnd: '2027-03-09T13:00:00+09:00' }] }] },
    { notices: [{ id: 'new-remote', year: 2026, fullTitle: '수신자 참조2027년 신규 대학원 지원 안내', bodyMarkdown: '나. 제출기한: 2027. 4. 10.(금)까지\n서울대학교자연과학대학장', schedules: [] }, { id: 'kept-1', updatedAt: '2026-12-28T01:00:00Z', schedules: [] }] },
    G
  );
  assert.deepEqual(merged.notices.map(n => n.id), ['kept-1', 'new-remote']);
  assert.equal(merged.notices[1].year, 2027);
  assert.equal(merged.notices[1].fullTitle, '2027년 신규 대학원 지원 안내');
  assert.ok(!merged.notices[1].bodyMarkdown.includes('서울대학교자연과학대학장'));
  assert.equal(merged.notices[1].schedules[0].researcherEnd, '2027-04-10T23:59:00+09:00');
});

test('8. UI/UX v3.2 design contract: highlight-cropped 1280x440 panoramic full-bleed stage, sequential 3-photo rotation, removed dochead, rolling badge, WCAG AA & >=44px touch targets', async () => {
  const indexHtml = await readFile(join(rootDir, 'dist/index.html'), 'utf8');
  const stylesCss = await readFile(join(rootDir, 'dist/assets/styles.css'), 'utf8');
  const appJs = await readFile(join(rootDir, 'dist/assets/app.js'), 'utf8');
  const adminMjs = await readFile(join(rootDir, 'dist/assets/admin.mjs'), 'utf8');

  for (const photoName of ['snu-gate-day.jpg', 'snu-gate-night.jpg', 'snu-gate-aerial.jpg']) {
    const photoPath = join(rootDir, 'dist/assets', photoName);
    assert.equal(existsSync(photoPath), true, `${photoName} exists in dist/assets`);
    const dims = readJpegDimensions(await readFile(photoPath));
    assert.deepEqual(dims, { width: 1280, height: 440 }, `${photoName} is highlight-cropped 1280x440 panorama`);
    assert.ok(appJs.includes(`assets/${photoName}`), `${photoName} referenced in app.js`);
    assert.ok(indexHtml.includes(`assets/${photoName}`), `${photoName} referenced in index.html global bleed canvas`);
  }

  // v3.2 Highlight-Centered Full-Bleed Panorama & 3-Photo Sequential Rotation (night -> day -> aerial)
  assert.ok(indexHtml.includes('data-layout="bleed-fade"'), 'top full-bleed panorama layout enabled on public portal');
  assert.ok(stylesCss.includes('34.375vw'), 'hero stage aspect-matches 1280x440 highlight panorama without outer crop');
  assert.ok(stylesCss.includes('.hero-photo-ambient') && appJs.includes('class="hero-photo-ambient"'), 'ultrawide ambient edge-fill layer prevents vertical clipping');
  assert.ok(indexHtml.includes('id="global-photo-canvas"') && stylesCss.includes('.global-photo-canvas'), 'global top full-bleed photo canvas rendered for detail route');
  assert.ok(indexHtml.includes('class="global-photo-scrim"') && stylesCss.includes('.global-photo-scrim'), 'multi-stop directional scrim rendered on full-bleed canvas');
  assert.ok(stylesCss.includes('mask-image: linear-gradient'), 'full-bleed canvas fades smoothly');
  assert.ok(appJs.includes("HERO_PHOTO_SEQUENCE = ['night', 'day', 'aerial']"), 'enforces night -> day -> aerial sequential rotation order');
  assert.ok(appJs.includes("['cycle', '순차 전환']") && appJs.includes('data-current-slide="true"'), 'default sequential rotation mode and active slide highlight present');
  assert.ok(appJs.includes('setInterval(') && appJs.includes('clearInterval('), 'managed auto-cycle interval timer with clean teardown');

  // Unnecessary administrative routing header (공문 두문: 수신·경유·시행·제목 박스) removed from researcher notice detail & live preview
  assert.ok(!appJs.includes('gongmun-dochead'), 'removed gongmun-dochead administrative routing block from researcher notice detail');
  assert.ok(!adminMjs.includes('gongmun-dochead'), 'removed gongmun-dochead from admin live preview to match researcher post');
  assert.ok(appJs.includes('class="detail-head"') && appJs.includes('class="detail-title"'), 'renders clean editorial detail-head h1');
  assert.ok(stylesCss.includes('.badge-rolling'), 'rolling status badge styled for light & dark themes');

  assert.ok(indexHtml.includes('data-theme="dark"'), 'dark mode UI active on initial paint');
  assert.ok(indexHtml.includes('class="ambient-mesh"') && stylesCss.includes('.ambient-mesh'), 'aurora gradient mesh layer active');
  assert.ok(stylesCss.includes('.hero-scrim') && appJs.includes('class="hero-scrim"'), 'hero dark scrim rendered under overlaid text');
  assert.ok(stylesCss.includes('.cta-photo-scrim') && appJs.includes('class="cta-photo-scrim"'), 'CTA card aerial photo dark scrim rendered under overlaid text');
  assert.ok(stylesCss.includes('.hero-scene-bar') && appJs.includes('data-hero-scene='), '3-photo campus view switcher active');
  assert.ok(stylesCss.includes('.bento-card-featured') && appJs.includes('bento-card-featured'), 'asymmetric Bento showcase grid active');
  assert.ok(stylesCss.includes('.year-chapter') && appJs.includes('class="year-chapter"'), 'year-grouped editorial archive chapters active');
  assert.ok(stylesCss.includes('.truncate-1') && stylesCss.includes('text-overflow: ellipsis'), 'single-line ellipsis defined');
  assert.ok(stylesCss.includes('.clamp-2') && stylesCss.includes('-webkit-line-clamp: 2'), 'multi-line ellipsis clamp defined');
  assert.ok(stylesCss.includes('html[data-theme="dark"]'), 'dark mode UI theme tokens defined');
  assert.ok(indexHtml.includes('id="theme-toggle"'), 'dark/light mode toggle button present');
  assert.ok(!stylesCss.includes('transition: all'), 'never uses transition: all');
  assert.ok(stylesCss.includes('prefers-reduced-motion: reduce'), 'honors prefers-reduced-motion');

  assert.ok(!appJs.includes('class="stat-card"'), 'removed unnecessary stat-card boxes');
  assert.ok(!appJs.includes('class="board-panel"'), 'removed unnecessary outer board-panel card box');
  assert.ok(!appJs.includes('class="side-card"'), 'removed unnecessary side-card box around reference notes');
  assert.ok(!appJs.includes('class="schedule-banner"'), 'removed unnecessary schedule-banner wrapper box');
  assert.ok(!appJs.includes('class="attach-panel"'), 'removed unnecessary attach-panel wrapper box');
  assert.ok(appJs.includes('class="action-card-primary"'), 'kept primary submission action card');
  assert.ok(appJs.includes('class="bento-card'), 'kept selective Bento card mode');
  assert.ok(appJs.includes('class="gongmun-paper"'), 'kept core Gongmun sheet card');

  for (const selector of ['.icon-btn', '.page-mode-switch a', '.language-toggle', '.main-nav a', '.btn', '.btn-sm', '.hero-scene-btn', '.family-tab', '.view-toggle button']) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const blockMatch = stylesCss.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
    assert.ok(blockMatch, `CSS rule exists for ${selector}`);
    const minH = Number(blockMatch[0].match(/min-height:\s*(\d+)px/)?.[1] || 0);
    assert.ok(minH >= 44, `${selector} enforces min-height >= 44px (found ${minH}px)`);
  }

  const relLum = hex => {
    const n = parseInt(hex.slice(1), 16);
    const chans = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * chans[0] + 0.7152 * chans[1] + 0.0722 * chans[2];
  };
  const ratio = (a, b) => {
    const [l1, l2] = [relLum(a), relLum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };

  assert.ok(ratio('#ffffff', '#040914') >= 16, 'Hero headline over dark scrim exceeds AAA contrast');
  assert.ok(ratio('#0a1222', '#f3f6fc') >= 15, 'Light mode primary ink contrast >= 15:1');
  assert.ok(ratio('#58687f', '#f3f6fc') >= 4.5, 'Light mode muted ink meets WCAG AA >= 4.5:1');
  assert.ok(ratio('#ecf2fc', '#060a14') >= 16, 'Dark mode primary ink contrast >= 16:1');
  assert.ok(ratio('#93a4be', '#060a14') >= 4.5, 'Dark mode muted ink meets WCAG AA >= 4.5:1');
});
