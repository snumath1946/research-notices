/*
 * admin.mjs — 웹 내장 kordoc(서버 API + 브라우저 WASM 자동 전환) 공문 파싱, 접근 보호 잠금 및 원클릭 GitHub 자동 푸시 에디터
 */
const G = window.GongmunEngine;
const M = window.ResearchNoticesModel;
const D = window.ResearchNoticesDrafts;
const GH = window.ResearchNoticesGitHub;
const esc = G.escapeHtml;
const $ = id => document.getElementById(id);

let catalog = structuredClone(window.ResearchNoticesData || { meta: {}, notices: [] });
let staticLock = structuredClone(window.ResearchNoticesAdminLock || { enabled: false, hideEntryButtonsForGuests: true });
let serverMode = false;
let localLoopback = false;
let authRequired = false;
let isAuthenticated = false;
let browserKordoc = null;
let current = null;
let originalNoticeSnapshot = null;
let originalRevisionCount = 0;
let lastParsedResult = null;
let lastUploadedSourceFile = null;
let lastRevisionSourceFile = null;
let editingRevisionIndex = -1;
let pendingAttachmentBlobs = new Map();
let ghClient = null;
let busy = false;

function todayKstIsoDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
}

function setStatus(msg) {
  $('status-bar').textContent = msg;
  $('error-banner').hidden = true;
}

function setError(err) {
  const banner = $('error-banner');
  banner.textContent = err instanceof Error ? err.message : String(err || '오류가 발생했습니다.');
  banner.hidden = false;
  banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hexToBytes(hex) {
  const clean = String(hex || '').replace(/\s+/g, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function verifyPasswordInBrowser(password, lockCfg) {
  if (!lockCfg?.enabled || !lockCfg.saltHex || !lockCfg.hashHex) return true;
  if (!globalThis.crypto?.subtle) {
    throw new Error('이 브라우저에서는 Web Crypto 암호화 검증을 사용할 수 없습니다. HTTPS 또는 localhost로 접속해 주세요.');
  }
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(String(password || '')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: hexToBytes(lockCfg.saltHex),
      iterations: Number(lockCfg.iterations) || 120000
    },
    baseKey,
    256
  );
  const derivedHex = [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
  return derivedHex === String(lockCfg.hashHex).toLowerCase();
}

function updateSecurityHeaderButtons() {
  $('btn-open-security').hidden = !(serverMode && localLoopback);
  $('btn-lock-now').hidden = !authRequired;
}

function showLockGate(reasonText) {
  $('studio').hidden = true;
  $('admin-lock-gate').hidden = false;
  if (reasonText) $('lock-gate-desc').textContent = reasonText;
  $('lock-error-msg').hidden = true;
  $('lock-password-input').value = '';
  setTimeout(() => $('lock-password-input')?.focus(), 50);
}

function unlockStudioUI() {
  isAuthenticated = true;
  sessionStorage.setItem('snu_admin_unlocked', '1');
  if (staticLock?.hashHex) {
    sessionStorage.setItem('snu_admin_unlocked_hash', staticLock.hashHex);
  }
  $('admin-lock-gate').hidden = true;
  $('studio').hidden = false;
  updateSecurityHeaderButtons();
}

async function detectRuntime() {
  const pill = $('engine-pill');
  const modeText = $('header-mode-text');
  try {
    const res = await fetch('api/health', { cache: 'no-store' });
    if (res.ok) {
      const info = await res.json();
      if (info?.ok) {
        serverMode = true;
        localLoopback = Boolean(info.localLoopback);
        authRequired = Boolean(info.authRequired);
        isAuthenticated = Boolean(info.authenticated);

        pill.dataset.mode = 'server';
        pill.textContent = `통합 서버 + kordoc ${info.kordocVersion} 활성`;
        modeText.textContent = localLoopback
          ? '로컬 통합 서버 모드 · 원클릭 GitHub 자동 푸시 지원'
          : '기관 웹 서버 모드 · 세션 인증 활성';

        if (localLoopback) {
          $('btn-publish-and-push').hidden = false;
          $('btn-git-push-only').hidden = false;
          $('local-git-options').hidden = false;
          $('btn-publish-main').className = 'btn btn-outline';
          $('btn-publish-main').textContent = '로컬에만 먼저 저장';
          $('publish-desc').textContent = '로컬 통합 서버 모드입니다. [게시판 등록 + GitHub 자동 푸시] 버튼을 누르면 로컬 저장부터 Git 커밋·GitHub Pages 배포까지 한 번에 완료됩니다.';
        } else {
          $('publish-desc').textContent = '기관 서버 모드가 활성화되어 있습니다. [게시판에 바로 등록·적용]을 누르면 즉시 반영됩니다.';
        }

        const catRes = await fetch('api/notices', { cache: 'no-store' });
        if (catRes.ok) catalog = await catRes.json();

        updateSecurityHeaderButtons();
        if (authRequired && !isAuthenticated) {
          showLockGate('통합 서버 관리자 잠금이 활성화되어 있습니다. 설정한 관리자 비밀번호를 입력해 주세요.');
          return false;
        }
        unlockStudioUI();
        return true;
      }
    }
  } catch {
    // Fallback to pure in-browser kordoc WASM mode (GitHub Pages / static hosting)
  }

  serverMode = false;
  localLoopback = false;
  authRequired = Boolean(staticLock?.enabled && staticLock.saltHex && staticLock.hashHex);
  const cachedHash = sessionStorage.getItem('snu_admin_unlocked_hash');
  isAuthenticated = !authRequired || cachedHash === staticLock.hashHex;

  pill.dataset.mode = 'browser';
  pill.textContent = '브라우저 내장 kordoc 4.25.2 (WASM) 활성';
  modeText.textContent = '정적 웹 모드 · 브라우저 내장 kordoc 작동';
  $('publish-desc').textContent = '정적 호스팅 모드입니다. 브라우저 내장 kordoc으로 공문을 분석하며, 아래 GitHub 토큰 연결 또는 배포용 ZIP으로 공개 사이트에 반영할 수 있습니다.';
  $('github-sync-details').open = true;

  updateSecurityHeaderButtons();
  if (authRequired && !isAuthenticated) {
    showLockGate('관리자 접근 보호가 설정되어 있습니다. 비밀번호를 입력해 잠금을 해제하세요.');
    return false;
  }
  unlockStudioUI();
  return true;
}

async function ensureBrowserKordoc() {
  if (!browserKordoc) {
    browserKordoc = await import('../vendor/kordoc/kordoc-browser.mjs');
  }
  return browserKordoc;
}

function getExtractOptions() {
  return {
    includeLeadOrder: $('opt-lead').checked,
    includeAttachmentsList: $('opt-attach').checked,
    stripApprovalFooter: $('opt-footer').checked,
    redactPersonalContacts: $('opt-redact').checked
  };
}

async function parseGongmunFile(file) {
  if (!file) return;
  if (file.size > 50 * 1024 * 1024) {
    throw new Error('50MB 이하의 공문 파일을 선택해 주세요.');
  }
  lastUploadedSourceFile = file;
  setStatus(`'${file.name}' 공문을 kordoc으로 분석하고 있습니다…`);

  if (/\.(md|txt)$/i.test(file.name)) {
    const rawText = await file.text();
    lastParsedResult = null;
    $('f-body').value = rawText.trim();
    updateLivePreview();
    $('btn-attach-source-doc').hidden = false;
    setStatus(`'${file.name}' 텍스트를 본문에 불러왔습니다.`);
    return;
  }

  const opts = getExtractOptions();

  if (serverMode) {
    const qs = new URLSearchParams(Object.entries(opts).map(([k, v]) => [k, String(v)]));
    const bytes = await file.arrayBuffer();
    const res = await fetch(`api/parse-gongmun?${qs.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: bytes
    });
    const payload = await res.json();
    if (res.status === 401) {
      showLockGate('세션이 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
      return;
    }
    if (!res.ok) throw new Error(payload.error || '공문 분석에 실패했습니다.');
    applyExtractedGongmun(payload, true);
    $('btn-attach-source-doc').hidden = false;
    setStatus(`kordoc ${payload.extraction?.version || '4.25.2'} 분석 완료 (${payload.fileType?.toUpperCase() || 'DOC'} · ${payload.pageCount}쪽) — 공문 제목·일정·병합 표가 자동 입력되었습니다.`);
    return;
  }

  const kd = await ensureBrowserKordoc();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const parsed = await kd.parseGongmunBytes(bytes);
  if (!parsed.success) {
    throw new Error(parsed.error || '문서를 읽지 못했습니다. 텍스트가 포함된 PDF/HWPX/HWP 파일인지 확인해 주세요.');
  }
  lastParsedResult = parsed;
  const gm = G.extractGongmunFromKordoc(parsed, opts);
  applyExtractedGongmun({
    ...gm,
    fileType: parsed.fileType,
    pageCount: parsed.pageCount || 1,
    extraction: { engine: 'kordoc-wasm', version: kd.VERSION }
  }, true);
  $('btn-attach-source-doc').hidden = false;
  setStatus(`브라우저 내장 kordoc ${kd.VERSION} 분석 완료 (${parsed.fileType.toUpperCase()}) — 별도 PC 작업 없이 공문 양식 그대로 불러왔습니다.`);
}

function applyExtractedGongmun(gm, overwriteMeta = true) {
  const inf = gm.inferred || {};
  const hdr = gm.docHeader || {};

  if (overwriteMeta) {
    if (inf.year) $('f-year').value = inf.year;
    if (inf.round) $('f-round').value = inf.round;
    if (inf.family) $('f-family').value = inf.family;
    if (inf.title) $('f-title').value = inf.title;
    if (inf.program) $('f-program').value = inf.program;
    if (inf.fullTitle) $('f-full-title').value = inf.fullTitle;
    if (hdr.senderDept) $('f-sender-dept').value = hdr.senderDept;
    if (hdr.receiver) $('f-receiver').value = hdr.receiver;
    if (hdr.execNumber) $('f-exec-num').value = hdr.execNumber;
    if (inf.via) $('f-via').value = inf.via;

    const rollingSched = (inf.schedules || []).find(s => s.rolling === true);
    if ($('f-rolling')) {
      $('f-rolling').checked = Boolean(inf.rolling || rollingSched);
      if ($('f-rolling-note')) {
        $('f-rolling-note').value = rollingSched?.note || '';
        $('f-rolling-note').hidden = !$('f-rolling').checked;
      }
    }
    const fixedScheds = (inf.schedules || []).filter(s => !s.rolling);
    if (fixedScheds.length || rollingSched) {
      $('schedule-rows').replaceChildren();
      fixedScheds.forEach(addScheduleRow);
    }

    current.types = inf.types?.length ? inf.types : [inf.family || inf.title].filter(Boolean);
    current.agency = inf.agency || '한국연구재단';
    current.docHeader = hdr;
    current.extraction = gm.extraction || { engine: 'kordoc', version: '4.25.2' };

    const nrf = G.matchOfficialNrfEnglish(inf);
    if (nrf && !$('f-en-title').value.trim()) {
      $('f-en-title').value = nrf.title;
      $('f-en-summary').value = nrf.summary;
      $('f-en-url').value = nrf.source.url;
      $('f-en-official').value = nrf.officialBodyMarkdown;
      $('nrf-match-msg').textContent = `재단 공식 영문 공고(${nrf.title}) 정보를 자동으로 연결했습니다.`;
    }
  }

  $('f-body').value = gm.gongmunBody || '';
  updateLivePreview();
}

async function reExtractWithUpdatedOptions() {
  if (!lastUploadedSourceFile) return;
  try {
    if (lastParsedResult) {
      const gm = G.extractGongmunFromKordoc(lastParsedResult, getExtractOptions());
      $('f-body').value = gm.gongmunBody;
      updateLivePreview();
      setStatus('선택한 추출 옵션에 맞춰 공문 본문을 즉시 갱신했습니다.');
    } else if (serverMode && !/\.(md|txt)$/i.test(lastUploadedSourceFile.name)) {
      const qs = new URLSearchParams(Object.entries(getExtractOptions()).map(([k, v]) => [k, String(v)]));
      const res = await fetch(`api/parse-gongmun?${qs.toString()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: await lastUploadedSourceFile.arrayBuffer()
      });
      if (res.ok) {
        const payload = await res.json();
        $('f-body').value = payload.gongmunBody;
        updateLivePreview();
        setStatus('선택한 추출 옵션에 맞춰 공문 본문을 즉시 갱신했습니다.');
      }
    }
  } catch (err) {
    setError(err);
  }
}

function toDatetimeLocal(iso) {
  if (!iso || !Number.isFinite(Date.parse(iso))) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date(iso));
  const get = k => parts.find(p => p.type === k)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

function addScheduleRow(sched = {}) {
  const uid = 'sched-' + Math.random().toString(36).slice(2, 9);
  const div = document.createElement('div');
  div.className = 'sched-edit-card';
  div.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <input type="text" data-sched="label" value="${esc(sched.label || '')}" placeholder="일정 구분명 (예: 리더연구 / 유형A·B)" style="flex:1;padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-weight:600;">
      <button type="button" class="btn btn-subtle btn-sm" data-remove-sched>삭제</button>
    </div>
    <div class="sched-edit-grid">
      <div class="form-field">
        <label for="${uid}-rs">연구자 접수 시작 (KST)</label>
        <input id="${uid}-rs" type="datetime-local" data-sched="researcherStart" value="${esc(toDatetimeLocal(sched.researcherStart))}">
      </div>
      <div class="form-field">
        <label for="${uid}-re">연구자 IRIS 접수 마감 (KST)</label>
        <input id="${uid}-re" type="datetime-local" data-sched="researcherEnd" value="${esc(toDatetimeLocal(sched.researcherEnd))}">
      </div>
      <div class="form-field">
        <label for="${uid}-id">사전 서류·공문 제출기한 (선택)</label>
        <input id="${uid}-id" type="datetime-local" data-sched="internalDocEnd" value="${esc(toDatetimeLocal(sched.internalDocEnd))}">
      </div>
      <div class="form-field">
        <label for="${uid}-ie">주관기관 승인 마감 (KST)</label>
        <input id="${uid}-ie" type="datetime-local" data-sched="institutionEnd" value="${esc(toDatetimeLocal(sched.institutionEnd))}">
      </div>
    </div>
  `;
  div.querySelector('[data-remove-sched]').addEventListener('click', () => div.remove());
  $('schedule-rows').appendChild(div);
}

function collectSchedules() {
  return [...$('schedule-rows').querySelectorAll('.sched-edit-card')].map(card => {
    const getVal = key => card.querySelector(`[data-sched="${key}"]`)?.value?.trim() || '';
    const toKst = v => v ? `${v}:00+09:00` : null;
    const item = {
      label: getVal('label') || $('f-title').value.trim() || '신규과제',
      researcherStart: toKst(getVal('researcherStart')),
      researcherEnd: toKst(getVal('researcherEnd')),
      institutionEnd: toKst(getVal('institutionEnd'))
    };
    const internal = toKst(getVal('internalDocEnd'));
    if (internal) {
      item.internalDocEnd = internal;
      item.internalDocLabel = '사전 서류·공문 제출 기한';
    }
    return item;
  }).filter(s => s.researcherStart || s.researcherEnd);
}

function addDiffRow(item = {}) {
  const div = document.createElement('div');
  div.className = 'diff-edit-row';
  div.innerHTML = `
    <input type="text" data-diff="field" value="${esc(item.field || '')}" placeholder="항목명 (예: 신청기간)">
    <textarea rows="2" data-diff="before" placeholder="변경 전 (당초 내용)">${esc(item.before || '')}</textarea>
    <textarea rows="2" data-diff="after" placeholder="변경 후 (수정 내용)">${esc(item.after || '')}</textarea>
    <button type="button" class="btn btn-subtle btn-sm" data-remove-diff>삭제</button>
  `;
  div.querySelector('[data-remove-diff]').addEventListener('click', () => div.remove());
  $('rev-diff-rows').appendChild(div);
}

function collectDiffRows() {
  return [...$('rev-diff-rows').querySelectorAll('.diff-edit-row')].map(row => ({
    field: row.querySelector('[data-diff="field"]')?.value?.trim() || '',
    before: row.querySelector('[data-diff="before"]')?.value?.trim() || '',
    after: row.querySelector('[data-diff="after"]')?.value?.trim() || ''
  })).filter(r => r.field || r.before || r.after);
}

function resetRevisionForm() {
  editingRevisionIndex = -1;
  lastRevisionSourceFile = null;
  $('btn-attach-rev-doc').hidden = true;
  $('rev-date').value = todayKstIsoDate();
  $('rev-exec-num').value = '';
  $('rev-title').value = '';
  $('rev-summary').value = '';
  $('rev-body').value = '';
  $('rev-diff-rows').replaceChildren();
  addDiffRow();
  $('btn-save-revision').textContent = '이 수정사항을 공고 이력에 추가';
  $('btn-cancel-revision-edit').hidden = true;
}

function renderRecordedRevisions() {
  const revs = Array.isArray(current?.revisions) ? current.revisions : [];
  $('rev-recorded-wrap').hidden = revs.length === 0;
  $('rev-recorded-list').innerHTML = revs.map((rev, idx) => `
    <div class="rev-recorded-card">
      <div>
        <strong>${rev.revNumber || (idx + 1)}차 수정 (${esc(rev.date || '')}) — ${esc(rev.title || '내용 변경')}</strong>
        <div style="color:var(--secondary);font-size:0.8rem;margin-top:2px;">변경 대비 항목 ${(rev.changes || []).length}건${rev.execNumber ? ` · ${esc(rev.execNumber)}` : ''}</div>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="button" class="btn btn-outline btn-sm" data-edit-rev="${idx}">편집</button>
        <button type="button" class="btn btn-danger btn-sm" data-del-rev="${idx}">삭제</button>
      </div>
    </div>
  `).join('');

  $('rev-recorded-list').querySelectorAll('[data-edit-rev]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.editRev);
      const rev = current.revisions[idx];
      if (!rev) return;
      editingRevisionIndex = idx;
      $('rev-date').value = rev.date || todayKstIsoDate();
      $('rev-exec-num').value = rev.execNumber || '';
      $('rev-title').value = rev.title || '';
      $('rev-summary').value = rev.summary || '';
      $('rev-body').value = rev.revisionGongmunBody || '';
      $('rev-diff-rows').replaceChildren();
      if (rev.changes?.length) rev.changes.forEach(addDiffRow); else addDiffRow();
      $('btn-save-revision').textContent = `${rev.revNumber || (idx + 1)}차 수정 이력 저장`;
      $('btn-cancel-revision-edit').hidden = false;
    });
  });

  $('rev-recorded-list').querySelectorAll('[data-del-rev]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.delRev);
      if (!confirm('이 수정공고 이력을 삭제할까요?')) return;
      current.revisions.splice(idx, 1);
      current.revisions.forEach((r, i) => { r.revNumber = i + 1; });
      if (editingRevisionIndex === idx) resetRevisionForm();
      renderRecordedRevisions();
      updateLivePreview();
    });
  });
}

function hasDraftRevisionInput() {
  return Boolean(
    $('rev-title').value.trim() ||
    $('rev-summary').value.trim() ||
    $('rev-body').value.trim() ||
    collectDiffRows().length > 0
  );
}

function saveCurrentRevision({ silentIfEmpty = false } = {}) {
  const title = $('rev-title').value.trim();
  const summary = $('rev-summary').value.trim();
  const body = $('rev-body').value.trim();
  const changes = collectDiffRows();
  if (!title && !summary && !body && !changes.length) {
    if (silentIfEmpty) return false;
    throw new Error('수정 공고 제목, 변경 요약, 변경 전/후 항목 또는 수정 공문 본문 중 하나 이상을 입력해 주세요.');
  }
  if (!Array.isArray(current.revisions)) current.revisions = [];
  const entry = {
    id: editingRevisionIndex >= 0 ? (current.revisions[editingRevisionIndex]?.id || `rev-${Date.now()}`) : `rev-${Date.now()}`,
    revNumber: editingRevisionIndex >= 0 ? editingRevisionIndex + 1 : current.revisions.length + 1,
    date: $('rev-date').value || todayKstIsoDate(),
    execNumber: $('rev-exec-num').value.trim(),
    title: title || '공모 내용 일부 변경 안내',
    summary,
    changes,
    revisionGongmunBody: body,
    createdAt: new Date().toISOString()
  };
  if (editingRevisionIndex >= 0) {
    current.revisions[editingRevisionIndex] = entry;
  } else {
    current.revisions.push(entry);
  }
  current.revisions.forEach((r, i) => { r.revNumber = i + 1; });
  resetRevisionForm();
  renderRecordedRevisions();
  renderCatalogSidebar();
  updateLivePreview();
  setStatus(`${entry.revNumber}차 수정공고 이력을 반영했습니다. 아래 [게시판 등록 + GitHub 자동 푸시]를 누르면 공개 사이트에 적용됩니다.`);
  return true;
}

async function parseRevisionFile(file) {
  if (!file) return;
  if (file.size > 50 * 1024 * 1024) throw new Error('50MB 이하의 수정 공문 파일을 선택해 주세요.');
  lastRevisionSourceFile = file;
  setStatus(`수정 요청 공문 '${file.name}'를 kordoc으로 분석하고 있습니다 (기존 원문은 유지됩니다)…`);

  let gm = null;
  if (/\.(md|txt)$/i.test(file.name)) {
    const rawText = (await file.text()).trim();
    gm = { gongmunBody: rawText, docHeader: {}, inferred: {} };
  } else if (serverMode) {
    const qs = new URLSearchParams(Object.entries(getExtractOptions()).map(([k, v]) => [k, String(v)]));
    const res = await fetch(`api/parse-gongmun?${qs.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: await file.arrayBuffer()
    });
    const payload = await res.json();
    if (res.status === 401) {
      showLockGate('세션이 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
      return;
    }
    if (!res.ok) throw new Error(payload.error || '수정 공문 분석에 실패했습니다.');
    gm = payload;
  } else {
    const kd = await ensureBrowserKordoc();
    const parsed = await kd.parseGongmunBytes(new Uint8Array(await file.arrayBuffer()));
    if (!parsed.success) throw new Error(parsed.error || '수정 공문을 읽지 못했습니다.');
    gm = G.extractGongmunFromKordoc(parsed, getExtractOptions());
  }

  if (gm.docHeader?.execNumber) $('rev-exec-num').value = gm.docHeader.execNumber;
  if (gm.docHeader?.title || gm.inferred?.fullTitle) {
    $('rev-title').value = gm.docHeader?.title || gm.inferred?.fullTitle;
  }
  $('rev-body').value = gm.gongmunBody || '';
  $('btn-attach-rev-doc').hidden = false;

  const extractedDiffs = G.extractRevisionFromGongmun(gm.gongmunBody || '');
  if (extractedDiffs.length) {
    $('rev-diff-rows').replaceChildren();
    extractedDiffs.forEach(addDiffRow);
    setStatus(`수정 공문 분석 완료 — 변경 전/후 항목 ${extractedDiffs.length}건을 자동 추출했습니다. 확인 후 [이 수정사항을 공고 이력에 추가]를 눌러 주세요.`);
  } else {
    setStatus('수정 공문 본문을 불러왔습니다. 변경 전/후 대비표에 핵심 바뀐 내용을 정리한 뒤 [이 수정사항을 공고 이력에 추가]를 눌러 주세요.');
  }
}

function updateLivePreview() {
  const body = $('f-body').value;
  const revs = Array.isArray(current?.revisions) ? current.revisions : [];
  const latestRev = revs.length ? revs[revs.length - 1] : null;

  const revPreviewHtml = latestRev ? `
    <div class="gongmun-revised-ribbon">
      <span>★ ${latestRev.revNumber || revs.length}차 수정공고 (${esc(latestRev.date || '')}): ${esc(latestRev.title || '내용 변경')} — 변경 대비 항목 ${(latestRev.changes || []).length}건</span>
    </div>
  ` : '';

  $('live-gongmun-preview').innerHTML = `
    ${revPreviewHtml}
    ${G.renderGongmunHtml(body)}
  `;
}

function renderAttachments() {
  const list = current?.attachments || [];
  $('attachment-list').innerHTML = list.length
    ? list.map((a, idx) => {
      const st = a.status || 'current';
      return `
      <li>
        <div style="min-width:0;flex:1;">
          <strong style="${st === 'superseded' ? 'text-decoration:line-through;color:var(--muted);' : ''}">${esc(a.label || a.filename)}</strong>
          <span style="color:var(--muted);margin-left:8px;">${esc(a.format || '')}${a.size ? ` · ${esc(M.formatBytes(a.size))}` : ''}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
          <select class="att-status-select" data-att-status="${idx}" data-status="${esc(st)}" aria-label="첨부파일 버전 상태">
            <option value="current"${st === 'current' ? ' selected' : ''}>기존 유효</option>
            <option value="revised"${st === 'revised' ? ' selected' : ''}>★ 수정·추가 (최신본)</option>
            <option value="superseded"${st === 'superseded' ? ' selected' : ''}>변경 전 구버전 (보관)</option>
          </select>
          <button type="button" class="btn btn-subtle btn-sm" data-del-att="${idx}">제외</button>
        </div>
      </li>
    `;
    }).join('')
    : '<li style="color:var(--muted);justify-content:center;">등록된 첨부파일이 없습니다.</li>';

  $('attachment-list').querySelectorAll('[data-att-status]').forEach(sel => {
    sel.addEventListener('change', () => {
      const idx = Number(sel.dataset.attStatus);
      const nextStatus = sel.value;
      if (current.attachments[idx]) {
        current.attachments[idx].status = nextStatus;
        if (nextStatus === 'revised' && !current.attachments[idx].revisionNote) {
          current.attachments[idx].revisionNote = `수정공고 반영 (${todayKstIsoDate()})`;
        } else if (nextStatus === 'superseded') {
          current.attachments[idx].revisionNote = `구버전 전환 (${todayKstIsoDate()})`;
        } else if (nextStatus === 'current') {
          delete current.attachments[idx].revisionNote;
        }
      }
      renderAttachments();
    });
  });

  $('attachment-list').querySelectorAll('[data-del-att]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.delAtt);
      const [removed] = current.attachments.splice(idx, 1);
      if (removed?.href) pendingAttachmentBlobs.delete(removed.href);
      renderAttachments();
    });
  });
}

async function addAttachmentFiles(fileList, defaultStatus = 'current') {
  const year = Number($('f-year').value) || new Date().getFullYear();
  const revisionNote = defaultStatus === 'revised' ? `수정공고 반영 (${todayKstIsoDate()})` : undefined;
  for (const file of fileList) {
    if (serverMode) {
      const qs = new URLSearchParams({ filename: file.name, year: String(year), noticeId: current.id });
      const res = await fetch(`api/attachments?${qs.toString()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: await file.arrayBuffer()
      });
      const data = await res.json();
      if (res.status === 401) {
        showLockGate('세션이 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
        return;
      }
      if (!res.ok) throw new Error(data.error || '첨부파일 업로드에 실패했습니다.');
      const attObj = { ...data.attachment, status: defaultStatus, ...(revisionNote ? { revisionNote } : {}) };
      const existIdx = current.attachments.findIndex(a => a.href === attObj.href);
      if (existIdx >= 0) current.attachments[existIdx] = attObj;
      else current.attachments.push(attObj);
      pendingAttachmentBlobs.set(attObj.href, file);
    } else {
      const buf = await file.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      const hash = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
      const relPath = `files/${year}/${current.id}/attachments/${hash}.${ext}`;
      const attObj = {
        label: file.name,
        filename: file.name,
        format: ext.toUpperCase(),
        href: relPath,
        available: true,
        size: file.size,
        status: defaultStatus,
        ...(revisionNote ? { revisionNote } : {})
      };
      const existIdx = current.attachments.findIndex(a => a.href === relPath);
      if (existIdx >= 0) current.attachments[existIdx] = attObj;
      else current.attachments.push(attObj);
      pendingAttachmentBlobs.set(relPath, file);
    }
  }
  renderAttachments();
  setStatus(defaultStatus === 'revised'
    ? `${fileList.length}개 수정·추가 첨부파일을 [최신본]으로 등록했습니다. 기존 구버전 파일은 아래 4번에서 [변경 전 구버전]으로 전환해 주세요.`
    : `${fileList.length}개 첨부파일을 목록에 준비했습니다.`);
}

function renderCatalogSidebar() {
  const notices = catalog.notices || [];
  $('catalog-count').textContent = `(${notices.length}건)`;
  $('catalog-list').innerHTML = notices.length
    ? notices.map(n => {
      const revCount = (n.revisions || []).length;
      return `
      <button type="button" class="catalog-btn" data-open-id="${esc(n.id)}" aria-current="${n.id === current?.id}">
        <strong>${esc(n.title)}${revCount ? ` <span class="badge-revised" style="margin-left:4px;">수정 ${revCount}차</span>` : ''}</strong>
        <span>${n.year}년도 · ${esc(n.round || '')} · 첨부 ${(n.attachments || []).length}개</span>
      </button>
    `;
    }).join('')
    : '<p style="color:var(--muted);font-size:0.84rem;margin:0;">등록된 공고가 없습니다.</p>';

  $('catalog-list').querySelectorAll('[data-open-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const found = catalog.notices.find(n => n.id === btn.dataset.openId);
      if (found) {
        loadNoticeIntoForm(found);
        setStatus(`'${found.title}' 기존 공고를 불러왔습니다. 위 주황색 상자에서 수정 공문을 올리거나 아래 내용을 바로 고친 뒤 저장하면 변경 전·후 비교와 제목 [수정공고] 표시가 자동 반영됩니다.`);
        $('revision-studio-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  const families = [...new Set(notices.map(n => n.family).filter(Boolean))];
  $('family-datalist').innerHTML = families.map(f => `<option value="${esc(f)}"></option>`).join('');
}

async function refreshDraftsSidebar() {
  try {
    const drafts = await D.list();
    $('draft-list').innerHTML = drafts.length
      ? drafts.sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt))).map(d => `
        <button type="button" class="catalog-btn" data-draft-id="${esc(d.id)}">
          <strong>${esc(d.notice?.title || '제목 없는 초안')}</strong>
          <span>${esc(M.formatShortKst(d.savedAt))}</span>
        </button>
      `).join('')
      : '<p style="color:var(--muted);font-size:0.84rem;margin:0;">임시보관 초안 없음</p>';

    $('draft-list').querySelectorAll('[data-draft-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const rec = await D.get(btn.dataset.draftId);
        if (rec?.notice) {
          loadNoticeIntoForm(rec.notice);
          setStatus('브라우저 임시보관 초안을 불러왔습니다.');
        }
      });
    });
  } catch {
    $('draft-list').innerHTML = '<p style="color:var(--muted);font-size:0.82rem;margin:0;">사용 불가</p>';
  }
}

function loadNoticeIntoForm(notice) {
  current = structuredClone(notice);
  if (!Array.isArray(current.revisions)) current.revisions = [];
  lastParsedResult = null;
  lastUploadedSourceFile = null;
  pendingAttachmentBlobs.clear();
  $('btn-attach-source-doc').hidden = true;

  const isExisting = (catalog.notices || []).some(n => n.id === current.id);
  originalNoticeSnapshot = isExisting ? structuredClone(notice) : null;
  originalRevisionCount = isExisting ? (current.revisions?.length || 0) : 0;
  $('btn-delete-notice').hidden = !isExisting;
  $('btn-open-revision').hidden = !isExisting;
  $('revision-studio-panel').hidden = !isExisting;
  if ($('step1-panel')) $('step1-panel').hidden = isExisting;
  if ($('auto-rev-option-wrap')) $('auto-rev-option-wrap').hidden = !isExisting;
  $('btn-view-post').hidden = !isExisting;
  if (isExisting) $('btn-view-post').href = `index.html#/notice/${encodeURIComponent(current.id)}`;
  resetRevisionForm();
  renderRecordedRevisions();

  $('f-year').value = current.year || new Date().getFullYear() + 1;
  $('f-round').value = current.round || '1차 신규과제';
  $('f-family').value = current.family || '';
  $('f-pinned').value = String(Boolean(current.pinned));
  $('f-title').value = current.title || '';
  $('f-program').value = current.program || '기초연구사업';
  $('f-full-title').value = current.fullTitle || '';
  $('f-sender-dept').value = current.docHeader?.senderDept || '자연과학대학';
  $('f-receiver').value = current.docHeader?.receiver || '전체학부(과)';
  $('f-exec-num').value = current.docHeader?.execNumber || '';
  $('f-via').value = current.via || '서울대학교 산학협력단 · 자연과학대학';
  $('f-body').value = current.bodyMarkdown || current.bodyText || '';

  const rollingSched = (current.schedules || []).find(s => s.rolling === true);
  if ($('f-rolling')) {
    $('f-rolling').checked = Boolean(current.rolling || rollingSched);
    if ($('f-rolling-note')) {
      $('f-rolling-note').value = rollingSched?.note || current.rollingNote || '';
      $('f-rolling-note').hidden = !$('f-rolling').checked;
    }
  }
  $('schedule-rows').replaceChildren();
  (current.schedules || []).filter(s => !s.rolling).forEach(addScheduleRow);

  $('f-en-title').value = current.english?.title || '';
  $('f-en-url').value = current.english?.source?.url || '';
  $('f-en-summary').value = current.english?.summary || '';
  $('f-en-official').value = current.english?.officialBodyMarkdown || '';
  $('f-en-dept').value = current.english?.bodyText || '';
  $('nrf-match-msg').textContent = '';

  renderAttachments();
  renderCatalogSidebar();
  updateLivePreview();
}

function startNewNotice() {
  const defaultYear = new Date().getFullYear();
  const minOrder = Math.min(1, ...((catalog.notices || []).map(n => Number(n.order) || 1)));
  const uid = Math.random().toString(36).slice(2, 8);
  loadNoticeIntoForm({
    id: `${defaultYear}-notice-${uid}`,
    year: defaultYear,
    order: minOrder - 1,
    pinned: false,
    family: '',
    title: '',
    fullTitle: '',
    program: '기초연구사업',
    round: '1차 신규과제',
    callRound: 1,
    agency: '한국연구재단',
    via: '서울대학교 산학협력단 · 자연과학대학',
    types: [],
    contentStatus: 'verified',
    docHeader: {
      senderDept: '자연과학대학',
      receiver: '전체학부(과)',
      execNumber: ''
    },
    schedules: [],
    attachments: [],
    bodyMarkdown: '',
    bodyText: ''
  });
  setStatus('새 공모 안내 작성을 시작합니다. 공문 파일을 끌어다 놓거나 [표준 공모 공문 양식 넣기]를 눌러 작성하세요.');
}

function detectAutoRevisionChanges(prev, next) {
  const changes = [];
  if (!prev) return changes;
  if ((prev.fullTitle || '').trim() !== (next.fullTitle || '').trim()) {
    changes.push({ field: '공문 제목', before: prev.fullTitle || '', after: next.fullTitle || '' });
  }
  const prevSched = prev.schedules?.[0] || {};
  const nextSched = next.schedules?.[0] || {};
  if ((prevSched.researcherEnd || '') !== (nextSched.researcherEnd || '')) {
    changes.push({
      field: '연구책임자 IRIS 접수 마감',
      before: prevSched.researcherEnd ? M.formatKst(prevSched.researcherEnd) : '미지정',
      after: nextSched.researcherEnd ? M.formatKst(nextSched.researcherEnd) : '미지정'
    });
  }
  if ((prevSched.internalDocEnd || '') !== (nextSched.internalDocEnd || '')) {
    changes.push({
      field: '사전 서류·공문 제출 기한',
      before: prevSched.internalDocEnd ? M.formatKst(prevSched.internalDocEnd) : '해당 없음',
      after: nextSched.internalDocEnd ? M.formatKst(nextSched.internalDocEnd) : '해당 없음'
    });
  }
  const prevAttNames = (prev.attachments || []).filter(a => a.status !== 'superseded').map(a => a.label || a.filename);
  const nextAttNames = (next.attachments || []).filter(a => a.status !== 'superseded').map(a => a.label || a.filename);
  if (JSON.stringify(prevAttNames) !== JSON.stringify(nextAttNames)) {
    changes.push({
      field: '첨부파일·신청서식',
      before: prevAttNames.length ? prevAttNames.join(', ') : '없음',
      after: nextAttNames.length ? nextAttNames.join(', ') : '없음'
    });
  }
  if ((prev.bodyMarkdown || '').trim() !== (next.bodyMarkdown || '').trim() && changes.length === 0) {
    changes.push({
      field: '공문 본문 안내 내용',
      before: '당초 게시된 공문 본문',
      after: '수정된 공문 본문 (아래 본문 참조)'
    });
  }
  return changes;
}

function buildNoticePayload() {
  if (!$('revision-studio-panel').hidden && hasDraftRevisionInput()) {
    saveCurrentRevision({ silentIfEmpty: true });
  }
  const cleanTitleFn = typeof G.cleanGongmunTitle === 'function' ? G.cleanGongmunTitle : s => s;
  const stripFooterFn = typeof G.stripTrailingAdminFooter === 'function' ? G.stripTrailingAdminFooter : s => s;
  const title = cleanTitleFn($('f-title').value.trim());
  const fullTitle = cleanTitleFn($('f-full-title').value.trim() || title);
  const family = cleanTitleFn($('f-family').value.trim()) || title;
  const body = stripFooterFn($('f-body').value.trim());

  if (!title) throw new Error('짧은 공고명을 입력해 주세요.');
  if (!body) throw new Error('공문 본문을 입력하거나 공문 파일을 불러와 주세요.');

  const year = Number($('f-year').value) || new Date().getFullYear();
  const isRollingChecked = Boolean($('f-rolling')?.checked);
  const round = $('f-round').value.trim() || (isRollingChecked ? '상시·수시 신청' : '신규과제');
  const roundMatch = round.match(/([1-9])\s*차/);
  const schedules = collectSchedules();
  if (isRollingChecked && !schedules.length) {
    const prevRolling = (current.schedules || []).find(s => s.rolling === true);
    const rollingEntry = {
      label: title,
      rolling: true,
      note: $('f-rolling-note')?.value?.trim() || prevRolling?.note || '연중 상시·수시 신청'
    };
    if (prevRolling?.effectiveDate) rollingEntry.effectiveDate = prevRolling.effectiveDate;
    schedules.push(rollingEntry);
  }

  const notice = {
    ...current,
    year,
    round,
    callRound: roundMatch ? Number(roundMatch[1]) : 1,
    pinned: $('f-pinned').value === 'true',
    family,
    title,
    fullTitle,
    program: $('f-program').value.trim() || '연구사업',
    via: $('f-via').value.trim() || '서울대학교 산학협력단',
    agency: current.agency || '한국연구재단',
    types: current.types?.length ? current.types : [family],
    docHeader: {
      ...(current.docHeader || {}),
      senderDept: $('f-sender-dept').value.trim(),
      receiver: $('f-receiver').value.trim(),
      execNumber: $('f-exec-num').value.trim(),
      title: fullTitle
    },
    rolling: schedules.some(s => s.rolling === true),
    schedules,
    contentStatus: schedules.length ? 'verified' : 'body-reviewed',
    summary: `${year}년도 ${title} 공모 안내 공문입니다.`,
    bodyMarkdown: body,
    bodyText: body,
    bodyImages: []
  };

  const autoRevChecked = $('opt-auto-revision') ? $('opt-auto-revision').checked : true;
  if (originalNoticeSnapshot && autoRevChecked && (notice.revisions?.length || 0) === originalRevisionCount) {
    const autoChanges = detectAutoRevisionChanges(originalNoticeSnapshot, notice);
    if (autoChanges.length) {
      if (!Array.isArray(notice.revisions)) notice.revisions = [];
      notice.revisions.push({
        id: `rev-${Date.now()}`,
        revNumber: notice.revisions.length + 1,
        date: todayKstIsoDate(),
        execNumber: notice.docHeader?.execNumber || '',
        title: '공고 내용 일부 수정 안내',
        summary: `${autoChanges.map(c => c.field).join(', ')} 항목이 수정되었습니다.`,
        changes: autoChanges,
        revisionGongmunBody: '',
        createdAt: new Date().toISOString()
      });
    }
  }

  const enTitle = $('f-en-title').value.trim();
  const enSummary = $('f-en-summary').value.trim();
  const enUrl = $('f-en-url').value.trim();
  const enOfficial = $('f-en-official').value.trim();
  const enDept = $('f-en-dept').value.trim();

  if (enTitle || enSummary || enOfficial || enDept) {
    notice.english = {
      ...(notice.english || {}),
      title: enTitle || title,
      summary: enSummary,
      officialBodyMarkdown: enOfficial,
      bodyText: enDept,
      ...(enUrl ? {
        source: {
          kind: 'nrf-official',
          year,
          callRound: notice.callRound || 1,
          title: notice.english?.source?.title || `${year} Official English Call`,
          url: enUrl,
          reviewed: true
        }
      } : {})
    };
  } else {
    delete notice.english;
  }

  return notice;
}

async function saveNoticeLocally() {
  const notice = buildNoticePayload();
  const exists = (catalog.notices || []).some(n => n.id === notice.id);
  const endpoint = exists ? `api/notices/${encodeURIComponent(notice.id)}` : 'api/notices';
  const method = exists ? 'PUT' : 'POST';
  const res = await fetch(endpoint, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notice })
  });
  const data = await res.json();
  if (res.status === 401) {
    showLockGate('세션이 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
    throw new Error('관리자 잠금 해제가 필요합니다.');
  }
  if (!res.ok) throw new Error(data.error || '게시판 저장에 실패했습니다.');
  catalog = data.catalog;
  loadNoticeIntoForm(data.notice);
  await D.remove(notice.id).catch(() => {});
  await refreshDraftsSidebar();
  return data.notice;
}

async function runLocalGitPush(defaultCommitMsg = '') {
  const customMsg = $('f-git-msg')?.value?.trim() || defaultCommitMsg;
  const forcePush = Boolean($('opt-force-push')?.checked);
  setStatus('로컬 변경사항을 Git 커밋하고 GitHub(origin/main)로 자동 푸시하는 중입니다…');

  const res = await fetch('api/git-push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: customMsg, forcePush })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'GitHub 자동 푸시에 실패했습니다.');
  if ($('f-git-msg')) $('f-git-msg').value = '';
  if ($('opt-force-push')) $('opt-force-push').checked = false;
  setStatus(data.summary || 'GitHub 자동 푸시가 완료되었습니다.');
  return data;
}

async function publishMain() {
  if (serverMode) {
    const saved = await saveNoticeLocally();
    setStatus(`'${saved.fullTitle}' 공고가 로컬 게시판에 저장되었습니다. 공개 사이트에도 반영하려면 [현재 로컬 상태 GitHub 푸시]를 눌러 주세요.`);
    return;
  }

  const notice = buildNoticePayload();
  if ($('gh-token').value.trim() || ghClient) {
    await publishToGitHub();
  } else {
    await D.put({ id: notice.id, notice, savedAt: new Date().toISOString() });
    await refreshDraftsSidebar();
    throw new Error('정적 호스팅 모드입니다. 아래 [GitHub 저장소 연결]에 Access Token을 입력해 원격 배포하거나, [정적 배포용 ZIP 내보내기]를 이용해 주세요. (현재 작성본은 임시보관함에 안전하게 저장되었습니다.)');
  }
}

async function publishAndAutoPush() {
  const saved = await saveNoticeLocally();
  const revCount = (saved.revisions || []).length;
  const prefix = revCount ? `수정공고(${revCount}차) 반영` : '공모 안내 등록·수정';
  await runLocalGitPush(`${prefix}: ${saved.year} ${saved.title}`);
}

async function ensureGitHubClient() {
  const owner = $('gh-owner').value.trim() || 'snumath1946';
  const repo = $('gh-repo').value.trim() || 'research-notices';
  const token = $('gh-token').value.trim();
  if (token) {
    ghClient?.disconnect();
    ghClient = GH.createClient({ owner, repo, token });
    await ghClient.connect();
    $('gh-token').value = '';
  }
  if (!ghClient) {
    $('github-sync-details').open = true;
    $('gh-token').focus();
    throw new Error('아래 [GitHub 저장소 연결] 칸에 Fine-grained Access Token(github_pat_...)을 먼저 입력해 주세요.');
  }
  return { client: ghClient, owner, repo };
}

async function publishToGitHub() {
  const notice = buildNoticePayload();
  const { client, owner, repo } = await ensureGitHubClient();

  $('gh-status-text').textContent = '원격 저장소 최신 상태를 확인하고 커밋 중입니다…';
  const remote = await client.load();
  const latestCatalog = M.parseCatalogScript(remote.script);
  const idx = latestCatalog.notices.findIndex(n => n.id === notice.id);
  notice.updatedAt = new Date().toISOString();
  if (idx >= 0) latestCatalog.notices[idx] = notice;
  else latestCatalog.notices.unshift(notice);

  const uploadEntries = [];
  for (const [href, file] of pendingAttachmentBlobs.entries()) {
    uploadEntries.push({ path: href, bytes: new Uint8Array(await file.arrayBuffer()) });
  }

  const revCount = (notice.revisions || []).length;
  const prefix = revCount ? `수정공고(${revCount}차) 반영` : '공모 안내 업데이트';
  const commit = await client.save({
    expectedHead: remote.head,
    catalogData: latestCatalog,
    files: uploadEntries,
    message: `${prefix}: ${notice.year} ${notice.title}`
  });

  catalog = latestCatalog;
  pendingAttachmentBlobs.clear();
  loadNoticeIntoForm(notice);
  $('gh-status-text').textContent = `GitHub 커밋 완료 (${commit.sha.slice(0, 7)}) · 공개 사이트 반영까지 약 30~60초 소요됩니다.`;
  setStatus(`GitHub 저장소(${owner}/${repo})에 저장했습니다. 공개 웹사이트 반영까지 약 30~60초 걸리니 중복 등록하지 마시고 잠시 후 새로고침해 주세요.`);
}

async function deleteCurrentNotice() {
  if (!current?.id) return;
  const targetTitle = current.title || current.fullTitle || current.id;
  const targetYear = current.year || '';
  if (!confirm(`'${targetTitle}' 공고를 게시판에서 삭제할까요?`)) return;

  if (serverMode) {
    const res = await fetch(`api/notices/${encodeURIComponent(current.id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.status === 401) {
      showLockGate('세션이 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
      return;
    }
    if (!res.ok) throw new Error(data.error || '삭제에 실패했습니다.');
    catalog = data.catalog;
    startNewNotice();
    if (localLoopback && confirm('로컬 게시판에서 삭제했습니다. 공개 GitHub 웹사이트에서도 지금 바로 삭제를 반영할까요?')) {
      await runLocalGitPush(`공모 안내 삭제: ${targetYear} ${targetTitle}`);
    } else {
      setStatus('선택한 공고를 로컬에서 삭제했습니다. 공개 사이트에도 반영하려면 [현재 로컬 상태 GitHub 푸시]를 눌러 주세요.');
    }
    return;
  }

  const { client, owner, repo } = await ensureGitHubClient();
  $('gh-status-text').textContent = '원격 저장소에서 해당 공고를 삭제하는 중입니다…';
  const remote = await client.load();
  const latestCatalog = M.parseCatalogScript(remote.script);
  const beforeLen = latestCatalog.notices.length;
  latestCatalog.notices = latestCatalog.notices.filter(n => n.id !== current.id);
  if (latestCatalog.notices.length === beforeLen) {
    throw new Error('원격 저장소에서 삭제할 공고를 찾지 못했습니다. 새로고침 후 다시 확인해 주세요.');
  }
  const commit = await client.save({
    expectedHead: remote.head,
    catalogData: latestCatalog,
    files: [],
    message: `공모 안내 삭제: ${targetYear} ${targetTitle}`
  });
  catalog = latestCatalog;
  startNewNotice();
  $('gh-status-text').textContent = `GitHub 삭제 커밋 완료 (${commit.sha.slice(0, 7)}) · 약 30~60초 뒤 공개 사이트에서 사라집니다.`;
  setStatus(`'${targetTitle}' 공고를 GitHub 저장소(${owner}/${repo})에서 삭제했습니다. 약 1분 뒤 공개 웹사이트에도 반영됩니다.`);
}

async function exportStaticZip() {
  const notice = buildNoticePayload();
  if (!window.JSZip) throw new Error('JSZip 모듈을 불러오지 못했습니다.');
  const zip = new window.JSZip();
  const nextCatalog = structuredClone(catalog);
  const idx = nextCatalog.notices.findIndex(n => n.id === notice.id);
  notice.updatedAt = new Date().toISOString();
  if (idx >= 0) nextCatalog.notices[idx] = notice;
  else nextCatalog.notices.unshift(notice);

  zip.file('dist/data/notices.js', M.catalogScript(nextCatalog));
  for (const [href, file] of pendingAttachmentBlobs.entries()) {
    zip.file('dist/' + href, await file.arrayBuffer());
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u;
  a.download = `research-notices-update-${notice.id}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
  setStatus('배포용 업데이트 ZIP 파일을 생성했습니다.');
}

function insertAtCursor(snippet) {
  const ta = $('f-body');
  const start = ta.selectionStart ?? ta.value.length;
  const end = ta.selectionEnd ?? ta.value.length;
  const selected = ta.value.slice(start, end);

  if (snippet === 'template') {
    if (ta.value.trim() && !confirm('현재 작성 중인 본문을 표준 공모 공문 양식으로 바꿀까요?')) return;
    ta.value = G.buildStandardTemplate(Number($('f-year').value) || 2027);
    updateLivePreview();
    return;
  }
  if (snippet === 'underline') {
    const wrapped = `<u>${selected || '강조할 내용'}</u>`;
    ta.setRangeText(wrapped, start, end, 'end');
    ta.focus();
    updateLivePreview();
    return;
  }
  if (snippet === 'diff') {
    const wrapped = `<del>${selected || '변경 전 내용'}</del> → <ins>변경 후 내용</ins>`;
    ta.setRangeText(wrapped, start, end, 'end');
    ta.focus();
    updateLivePreview();
    return;
  }

  const snippets = {
    ga: '\n가. 항목 제목\n',
    paren: '\n1) 세부 내용을 입력하세요.\n',
    square: '\n▪ 주요 항목 내용을 입력하세요.\n',
    dash: '\n- 세부 기준을 입력하세요.\n',
    note: '\n※ 유의사항 내용을 입력하세요.\n',
    attach: '\n붙임 1. 공고문 및 과제 신청 요강 각 1부.\n2. 신청 서식 1부. 끝.\n',
    table: [
      '\n<table>',
      '  <tr><th colspan="2">사 업</th><th colspan="2">세부 내용</th></tr>',
      '  <tr><td rowspan="4" data-align="center">사업명</td><td rowspan="2" data-align="center">유형A</td><td data-align="center">지원대상</td><td>▪ 지원 자격 요건 입력</td></tr>',
      '  <tr><td data-align="center">연구비·기간</td><td>▪ 연간 직접비 ○억원 이내</td></tr>',
      '  <tr><td rowspan="2" data-align="center">유형B</td><td data-align="center">지원대상</td><td>▪ 지원 자격 요건 입력</td></tr>',
      '  <tr><td data-align="center">연구비·기간</td><td>▪ 연간 직접비 ○억원 이내</td></tr>',
      '</table>\n'
    ].join('\n')
  };

  const textToInsert = snippets[snippet] || '';
  ta.setRangeText(textToInsert, start, end, 'end');
  ta.focus();
  updateLivePreview();
}

async function runGuarded(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (err) {
    setError(err);
  } finally {
    busy = false;
  }
}

// Lock Gate Submit Handler
$('admin-unlock-form').addEventListener('submit', e => {
  e.preventDefault();
  runGuarded(async () => {
    const pwd = $('lock-password-input').value;
    $('lock-error-msg').hidden = true;
    try {
      if (serverMode) {
        const res = await fetch('api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: pwd })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '비밀번호가 일치하지 않습니다.');
      } else {
        const ok = await verifyPasswordInBrowser(pwd, staticLock);
        if (!ok) throw new Error('관리자 비밀번호가 일치하지 않습니다.');
      }
      unlockStudioUI();
      initializeStudioAfterUnlock();
    } catch (err) {
      const el = $('lock-error-msg');
      el.textContent = err instanceof Error ? err.message : String(err);
      el.hidden = false;
    }
  });
});

// Header Security Buttons
$('btn-open-security').addEventListener('click', () => {
  const panel = $('security-panel');
  panel.hidden = !panel.hidden;
  if (!panel.hidden) $('sec-new-password').focus();
});

$('btn-close-security').addEventListener('click', () => {
  $('security-panel').hidden = true;
});

$('btn-save-password').addEventListener('click', () => runGuarded(async () => {
  const pwd = $('sec-new-password').value.trim();
  if (pwd.length < 4) throw new Error('비밀번호는 4자 이상 입력해 주세요.');
  const res = await fetch('api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      password: pwd,
      syncStaticLock: $('sec-sync-static').checked,
      hideEntryButtonsForGuests: $('sec-hide-guests').checked
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '비밀번호 설정에 실패했습니다.');
  authRequired = true;
  isAuthenticated = true;
  $('sec-new-password').value = '';
  $('security-panel').hidden = true;
  updateSecurityHeaderButtons();
  setStatus('관리자 비밀번호가 안전하게 적용되었습니다. 공개 사이트에도 적용하려면 [현재 로컬 상태 GitHub 푸시]를 눌러 주세요.');
}));

$('btn-disable-password').addEventListener('click', () => runGuarded(async () => {
  if (!confirm('관리자 페이지 비밀번호 잠금을 해제할까요?')) return;
  const res = await fetch('api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ disable: true })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '잠금 해제 실패');
  authRequired = false;
  $('security-panel').hidden = true;
  updateSecurityHeaderButtons();
  setStatus('관리자 비밀번호 잠금을 해제했습니다.');
}));

$('btn-lock-now').addEventListener('click', async () => {
  sessionStorage.removeItem('snu_admin_unlocked');
  sessionStorage.removeItem('snu_admin_unlocked_hash');
  if (serverMode) {
    await fetch('api/auth/logout', { method: 'POST' }).catch(() => {});
  }
  isAuthenticated = false;
  showLockGate('화면이 잠겼습니다. 다시 작업하려면 관리자 비밀번호를 입력해 주세요.');
});

// Wire Revision / Amendment Studio listeners
$('btn-open-revision').addEventListener('click', () => {
  const panel = $('revision-studio-panel');
  panel.hidden = false;
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

const revDropzone = $('rev-dropzone');
revDropzone.addEventListener('dragover', e => { e.preventDefault(); revDropzone.classList.add('dragover'); });
revDropzone.addEventListener('dragleave', () => revDropzone.classList.remove('dragover'));
revDropzone.addEventListener('drop', e => {
  e.preventDefault();
  revDropzone.classList.remove('dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file) runGuarded(() => parseRevisionFile(file));
});

$('rev-file-input').addEventListener('change', e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (file) runGuarded(() => parseRevisionFile(file));
});

$('btn-attach-rev-doc').addEventListener('click', () => {
  if (lastRevisionSourceFile) {
    runGuarded(() => addAttachmentFiles([lastRevisionSourceFile], 'revised'));
  }
});

$('btn-add-diff-row').addEventListener('click', () => addDiffRow());
$('btn-save-revision').addEventListener('click', () => runGuarded(async () => saveCurrentRevision()));
$('btn-cancel-revision-edit').addEventListener('click', () => resetRevisionForm());

$('rev-attachment-input').addEventListener('change', e => {
  const selected = [...(e.target.files || [])];
  e.target.value = '';
  if (selected.length) runGuarded(() => addAttachmentFiles(selected, 'revised'));
});

// Wire editor & kordoc listeners
const dropzone = $('kordoc-dropzone');
dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', e => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file) runGuarded(() => parseGongmunFile(file));
});

$('gongmun-file-input').addEventListener('change', e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (file) runGuarded(() => parseGongmunFile(file));
});

['opt-lead', 'opt-attach', 'opt-footer', 'opt-redact'].forEach(id => {
  $(id).addEventListener('change', () => reExtractWithUpdatedOptions());
});

$('btn-attach-source-doc').addEventListener('click', () => {
  if (lastUploadedSourceFile) {
    runGuarded(() => addAttachmentFiles([lastUploadedSourceFile]));
  }
});

['f-sender-dept', 'f-receiver', 'f-via', 'f-exec-num', 'f-full-title', 'f-title', 'f-body'].forEach(id => {
  $(id).addEventListener('input', updateLivePreview);
});

document.querySelectorAll('[data-insert]').forEach(btn => {
  btn.addEventListener('click', () => insertAtCursor(btn.dataset.insert));
});

$('f-rolling')?.addEventListener('change', () => {
  const checked = $('f-rolling').checked;
  if ($('f-rolling-note')) $('f-rolling-note').hidden = !checked;
  if (checked && $('f-round').value.trim() === '1차 신규과제') {
    $('f-round').value = '상시·수시 신청';
  }
});

$('btn-add-sched').addEventListener('click', () => addScheduleRow());
$('btn-reextract-sched').addEventListener('click', () => {
  const extracted = G.extractSchedulesFromText($('f-body').value, $('f-title').value.trim() || '신규과제');
  if (!extracted.length) {
    setError(new Error("본문에서 신청 일정이나 상시·수시 신청 항목을 찾지 못했습니다. 직접 일정을 추가하거나 [상시·수시 신청 사업]을 선택해 주세요."));
    return;
  }
  const rollingSched = extracted.find(s => s.rolling === true);
  if ($('f-rolling')) {
    $('f-rolling').checked = Boolean(rollingSched);
    if ($('f-rolling-note')) {
      $('f-rolling-note').value = rollingSched?.note || '';
      $('f-rolling-note').hidden = !Boolean(rollingSched);
    }
  }
  $('schedule-rows').replaceChildren();
  extracted.filter(s => !s.rolling).forEach(addScheduleRow);
  setStatus(rollingSched ? `본문에서 상시·수시 신청 사업('${rollingSched.note}')을 자동으로 인식했습니다.` : `본문 신청기간 표에서 일정 ${extracted.length}건을 추출했습니다.`);
});

$('attachment-input').addEventListener('change', e => {
  const selected = [...(e.target.files || [])];
  e.target.value = '';
  if (selected.length) runGuarded(() => addAttachmentFiles(selected));
});

$('btn-match-nrf').addEventListener('click', () => {
  const match = G.matchOfficialNrfEnglish({
    year: Number($('f-year').value),
    round: $('f-round').value,
    family: $('f-family').value,
    title: $('f-title').value
  });
  if (!match) {
    $('nrf-match-msg').textContent = '등록된 재단 공식 영문 대조표에 일치하는 사업이 없습니다. 영문 PDF를 업로드하거나 직접 입력해 주세요.';
    return;
  }
  $('f-en-title').value = match.title;
  $('f-en-summary').value = match.summary;
  $('f-en-url').value = match.source.url;
  $('f-en-official').value = match.officialBodyMarkdown;
  $('nrf-match-msg').textContent = `${match.source.year}년 ${match.source.callRound}차 '${match.title}' 공식 영문 정보를 채웠습니다.`;
});

$('en-pdf-input').addEventListener('change', e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  runGuarded(async () => {
    setStatus(`영문 문서 '${file.name}'를 kordoc으로 추출 중입니다…`);
    if (serverMode && !/\.(md|txt)$/i.test(file.name)) {
      const res = await fetch('api/parse-gongmun?includeLeadOrder=true&stripApprovalFooter=false&redactPersonalContacts=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: await file.arrayBuffer()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '영문 문서 추출 실패');
      $('f-en-official').value = data.rawMarkdown || data.gongmunBody || '';
    } else if (/\.(md|txt)$/i.test(file.name)) {
      $('f-en-official').value = await file.text();
    } else {
      const kd = await ensureBrowserKordoc();
      const parsed = await kd.parseGongmunBytes(new Uint8Array(await file.arrayBuffer()));
      if (!parsed.success) throw new Error(parsed.error || '영문 문서 파싱 실패');
      $('f-en-official').value = parsed.markdown || '';
    }
    setStatus('영문 문서 텍스트를 추출하여 [재단 공식 영문 발췌 본문] 칸에 입력했습니다.');
  });
});

$('btn-new-notice').addEventListener('click', () => startNewNotice());
$('btn-delete-notice').addEventListener('click', () => runGuarded(deleteCurrentNotice));

$('btn-save-draft').addEventListener('click', () => runGuarded(async () => {
  const draftNotice = { ...current, title: $('f-title').value.trim() || '작성 중 초안', fullTitle: $('f-full-title').value.trim(), year: Number($('f-year').value), round: $('f-round').value.trim(), family: $('f-family').value.trim(), bodyMarkdown: $('f-body').value };
  await D.put({ id: draftNotice.id, notice: draftNotice, savedAt: new Date().toISOString() });
  await refreshDraftsSidebar();
  setStatus('브라우저 임시보관함에 저장했습니다.');
}));

$('btn-publish-and-push').addEventListener('click', () => runGuarded(publishAndAutoPush));
$('btn-publish-main').addEventListener('click', () => runGuarded(publishMain));
$('btn-git-push-only').addEventListener('click', () => runGuarded(() => runLocalGitPush()));
$('btn-publish-github').addEventListener('click', () => runGuarded(publishToGitHub));
$('btn-export-zip').addEventListener('click', () => runGuarded(exportStaticZip));

let studioInitialized = false;
async function initializeStudioAfterUnlock() {
  if (studioInitialized) return;
  studioInitialized = true;
  renderCatalogSidebar();
  await refreshDraftsSidebar();

  const editId = new URLSearchParams(location.search).get('edit');
  const target = editId ? (catalog.notices || []).find(n => n.id === editId) : null;
  if (target) {
    loadNoticeIntoForm(target);
    setStatus(`'${target.title}' 공고를 편집 중입니다.`);
  } else {
    startNewNotice();
  }
}

const unlockedImmediately = await detectRuntime();
if (unlockedImmediately) {
  await initializeStudioAfterUnlock();
}
