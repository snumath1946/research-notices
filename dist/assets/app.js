/*
 * app.js — 서울대학교 수리과학부 연구과제 공모 안내 게시판 (공문 원형 열람 + 통합검색 + 캘린더/HWPX 내보내기)
 */
(function () {
  'use strict';

  const G = window.GongmunEngine;
  const M = window.ResearchNoticesModel;
  const I = window.ResearchNoticesI18n;
  const esc = G.escapeHtml;

  const lang = I.getLang(location.search);
  const isEn = lang === 'en';
  document.documentElement.lang = lang;

  const lockCfg = window.ResearchNoticesAdminLock || { enabled: false, hideEntryButtonsForGuests: true };
  let catalog = structuredClone(window.ResearchNoticesData || { meta: {}, notices: [] });
  let serverActive = false;
  let showAdminControls = sessionStorage.getItem('snu_admin_unlocked') === '1' || lockCfg.hideEntryButtonsForGuests === false;
  let viewMode = localStorage.getItem('snu_notice_view') || 'table';
  let paperFont = localStorage.getItem('snu_gongmun_font') || 'serif';
  let paperSize = localStorage.getItem('snu_gongmun_size') || 'md';
  let lastListHash = '#/';

  const main = document.getElementById('main');
  const langToggle = document.getElementById('language-toggle');

  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 17v3h16v-3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>'
  };
  const icon = name => `<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[name] || ICONS.file}</svg></span>`;

  function syncTopNavStrings() {
    langToggle.textContent = isEn ? '한국어' : 'English';
    langToggle.lang = isEn ? 'ko' : 'en';
    langToggle.href = I.toggleLangUrl(location.href, isEn ? 'ko' : 'en');
    const navWrite = document.getElementById('nav-write');
    if (navWrite) navWrite.hidden = !showAdminControls;
    if (isEn) {
      document.getElementById('brand-title').textContent = 'Dept. of Mathematical Sciences · Funding Calls';
      document.getElementById('nav-list').textContent = 'Funding Calls';
      document.getElementById('nav-guide').textContent = 'Application Guide';
      document.getElementById('nav-archive').textContent = 'Archive';
      const swPub = document.getElementById('switch-public');
      const swAdm = document.getElementById('switch-admin');
      if (swPub) swPub.textContent = 'Notice Board';
      if (swAdm) swAdm.textContent = 'Admin Page';
      if (navWrite) navWrite.textContent = '+ Post Notice';
    }
  }

  async function syncFromServerIfAvailable() {
    try {
      const [res, healthRes] = await Promise.all([
        fetch('api/notices', { cache: 'no-store' }),
        fetch('api/health', { cache: 'no-store' }).catch(() => null)
      ]);
      if (healthRes && healthRes.ok) {
        const health = await healthRes.json();
        if (health?.ok) {
          if (health.authRequired) {
            showAdminControls = Boolean(health.authenticated) || !health.hideEntryButtonsForGuests;
          } else if (health.localLoopback) {
            showAdminControls = true;
          }
        }
      }
      if (res.ok) {
        const remote = await res.json();
        if (remote && Array.isArray(remote.notices)) {
          catalog = remote;
          serverActive = true;
          const badge = document.getElementById('runtime-badge');
          if (badge) badge.textContent = isEn ? 'Live Portal · kordoc Active' : '통합 웹 서버 · kordoc 실시간 연동';
          route(true);
        }
      }
    } catch {
      // Static / GitHub Pages mode — uses bundled notices.js
    }
  }

  function statusBadge(notice) {
    const s = M.getStatus(notice);
    const label = isEn ? s.en : s.label;
    return `<span class="badge badge-${s.key}">${esc(label)}</span>`;
  }

  function renderSidebar(programTitle = '') {
    if (isEn) {
      return `<aside class="sidebar" aria-label="Submission guidance">
        <section class="side-card">
          <h2>Before Applying</h2>
          <ul class="side-list">
            <li><strong>Check Both Deadlines</strong>Internal SNU seal/official-letter requests often close 1 day before the researcher IRIS deadline.</li>
            <li><strong>Apply via IRIS</strong>Submit online through the Integrated R&amp;D Information System (IRIS), selecting Seoul National University R&amp;DB Foundation.</li>
            <li><strong>Official Seal Requests</strong>Send the first page of the application, research plan, and pledge form to the department office.</li>
          </ul>
          <a class="btn btn-outline btn-sm" style="width:100%;margin-top:14px;" href="#/guide">View Full Guide</a>
        </section>
        <section class="side-card side-card-navy">
          <h2>Report Your Submission</h2>
          <p>After submitting on IRIS, please email your <strong>application number, program name, and project title</strong> to the department office.</p>
          <a class="btn btn-white" href="${esc(M.buildReportMailto(programTitle))}">${icon('mail')}Email Submission Info</a>
        </section>
      </aside>`;
    }
    return `<aside class="sidebar" aria-label="실무 신청 유의사항">
      <section class="side-card">
        <h2>신청 전 필수 확인사항</h2>
        <ul class="side-list">
          <li>
            <strong>사전 공문·직인 제출기한 확인</strong>
            확약서 직인 날인 또는 비전임 교원 산단 공문이 필요한 과제는 <u>연구자 접수 마감일보다 앞서</u> 서류 제출이 마감됩니다.
          </li>
          <li>
            <strong>IRIS 주관연구기관 선택</strong>
            범부처통합연구지원시스템(IRIS) 신청 시 주관연구기관은 <strong>서울대학교 산학협력단</strong>으로 선택해 주세요.
          </li>
          <li>
            <strong>관인 날인·공문 요청 서류</strong>
            처리가 필요한 경우 과제 신청서 첫 페이지, 연구계획서, 확약서를 행정실로 먼저 보내주셔야 진행됩니다.
          </li>
        </ul>
        <a class="btn btn-outline btn-sm" style="width:100%;margin-top:14px;" href="#/guide">신청·직인 절차 자세히 보기</a>
      </section>
      <section class="side-card side-card-navy">
        <h2>접수 완료 후 알려주세요</h2>
        <p>학부 연구과제 신청 현황 파악을 위해 IRIS 접수 완료 후 <strong>접수번호 · 사업명 · 과제명</strong>을 담당자에게 보내주세요.</p>
        <a class="btn btn-white" href="${esc(M.buildReportMailto(programTitle))}">${icon('mail')}접수 정보 이메일 작성</a>
      </section>
    </aside>`;
  }

  function renderBoard(archiveMode, params) {
    const notices = (catalog.notices || []).map(n => I.localizeNotice(n, lang));
    const years = M.getYears(notices);
    const latestYear = years[0] || new Date().getFullYear();
    const state = {
      year: params.get('year') || 'all',
      query: params.get('q') || '',
      family: params.get('family') || 'all',
      status: params.get('status') || 'all'
    };
    const families = [...new Set(notices.map(n => n.family).filter(Boolean))];

    const openCount = notices.filter(n => M.getStatus(n).key === 'open').length;
    const upcomingCount = notices.filter(n => M.getStatus(n).key === 'upcoming').length;
    const internalCount = notices.filter(n => (n.schedules || []).some(s => s.internalDocEnd)).length;

    document.title = (archiveMode ? '연도별 공고 보관함' : '연구과제 공모 안내') + ' | 서울대학교 수리과학부';

    main.innerHTML = `
      <section class="hero-band">
        <div class="container hero-grid">
          <div>
            <p class="hero-eyebrow">${isEn ? 'Department of Mathematical Sciences · Research Support' : (archiveMode ? '연도별 연구지원 공문 아카이브' : '한국연구재단 · 산학협력단 시행 공문 원형 안내')}</p>
            <h1 class="hero-title">${isEn ? (archiveMode ? 'Funding Call Archive' : 'Research Funding Calls') : (archiveMode ? '연도별 공고 보관함' : '연구과제 공모 안내 게시판')}</h1>
            <p class="hero-desc">${isEn
              ? 'Official university funding calls parsed with kordoc, preserving tables, schedules, and attachments.'
              : '접수된 시행 공문을 원문 양식(병합 표·항목 위계·밑줄 강조) 그대로 열람하고 신청 일정과 첨부서식을 바로 내려받으세요.'}</p>
          </div>
          <div class="stat-cards" aria-label="공고 현황 요약">
            <div class="stat-card"><span class="stat-label">${isEn ? 'Active Year' : '최신 사업연도'}</span><span class="stat-num">${esc(latestYear)}</span></div>
            <div class="stat-card"><span class="stat-label">${isEn ? 'Open / Upcoming' : '접수 중 · 예정'}</span><span class="stat-num">${openCount + upcomingCount}건</span></div>
            <div class="stat-card"><span class="stat-label">${isEn ? 'Prior Seal Req.' : '사전 공문제출'}</span><span class="stat-num">${internalCount}건</span></div>
          </div>
        </div>
      </section>

      <div class="container portal-body">
        <div class="portal-grid">
          <section class="board-panel" aria-label="연구과제 공모 목록">
            <form class="board-toolbar" id="board-filter-form" role="search" data-guest="${showAdminControls ? 'false' : 'true'}">
              <select class="control-select" id="f-year" aria-label="사업연도">
                <option value="all">${isEn ? 'All Years' : '전체 연도'}</option>
                ${years.map(y => `<option value="${y}"${String(y) === state.year ? ' selected' : ''}>${y}${isEn ? '' : '년도'}</option>`).join('')}
              </select>
              <div class="search-wrap">
                ${icon('search')}
                <input class="control-input" id="f-query" type="search" placeholder="${isEn ? 'Search title, program, keywords...' : '공고명·사업내용·본문 키워드 통합 검색'}" value="${esc(state.query)}" autocomplete="off">
              </div>
              <select class="control-select" id="f-status" aria-label="접수 상태">
                ${[
                  ['all', isEn ? 'All Statuses' : '전체 상태'],
                  ['open', isEn ? 'Open Now' : '접수 중'],
                  ['upcoming', isEn ? 'Upcoming' : '접수 예정'],
                  ['internal-doc', isEn ? 'Prior Seal Deadline' : '사전 공문제출 대상'],
                  ['closed', isEn ? 'Closed' : '접수 마감']
                ].map(([v, l]) => `<option value="${v}"${v === state.status ? ' selected' : ''}>${l}</option>`).join('')}
              </select>
              ${showAdminControls ? `<a class="btn btn-primary" href="admin.html">${isEn ? '+ New Post' : '+ 공문 등록'}</a>` : ''}
            </form>

            <div class="family-bar">
              <div class="family-tabs" role="group" aria-label="연구유형 필터">
                ${['all', ...families].map(f => `<button type="button" class="family-tab" data-family="${esc(f)}" aria-pressed="${f === state.family}">${f === 'all' ? (isEn ? 'All' : '전체') : esc(isEn ? (I.FAMILY_EN[f] || f) : f)}</button>`).join('')}
              </div>
              <div style="display:flex;align-items:center;gap:12px;">
                <span id="board-count" style="font-size:0.85rem;color:var(--muted);font-weight:600;"></span>
                <div class="view-toggle" role="group" aria-label="목록 보기 방식">
                  <button type="button" data-view="table" aria-pressed="${viewMode === 'table'}">${isEn ? 'Board' : '게시판형'}</button>
                  <button type="button" data-view="card" aria-pressed="${viewMode === 'card'}">${isEn ? 'Cards' : '카드형'}</button>
                </div>
              </div>
            </div>

            <div id="board-results-mount"></div>
          </section>
          ${renderSidebar()}
        </div>
      </div>
    `;

    function applyAndRender() {
      state.year = document.getElementById('f-year').value;
      state.query = document.getElementById('f-query').value;
      state.status = document.getElementById('f-status').value;

      const nextParams = new URLSearchParams();
      if (state.year && state.year !== 'all') nextParams.set('year', state.year);
      if (state.query.trim()) nextParams.set('q', state.query.trim());
      if (state.family !== 'all') nextParams.set('family', state.family);
      if (state.status !== 'all') nextParams.set('status', state.status);

      const nextHash = `#/${archiveMode ? 'archive' : ''}${nextParams.size ? '?' + nextParams.toString() : ''}`;
      history.replaceState(null, '', nextHash);
      lastListHash = nextHash;
      syncTopNavStrings();

      const filtered = M.filterNotices(notices, state);
      document.getElementById('board-count').textContent = isEn ? `${filtered.length} notices` : `총 ${filtered.length}건`;
      const mount = document.getElementById('board-results-mount');

      if (!filtered.length) {
        mount.innerHTML = `<div class="empty-box"><p style="font-size:1.05rem;font-weight:700;color:var(--ink);margin-bottom:6px;">${isEn ? 'No matching notices found.' : '검색 조건에 맞는 공모 안내가 없습니다.'}</p><p style="margin-bottom:16px;">${isEn ? 'Try resetting the search filters.' : '검색어나 상태·유형 필터를 초기화해 보세요.'}</p><button type="button" class="btn btn-outline btn-sm" id="btn-reset-filters">${isEn ? 'Reset Filters' : '필터 초기화'}</button></div>`;
        document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
          state.year = 'all'; state.query = ''; state.family = 'all'; state.status = 'all';
          document.getElementById('f-year').value = 'all';
          document.getElementById('f-query').value = '';
          document.getElementById('f-status').value = 'all';
          document.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.family === 'all')));
          applyAndRender();
        });
        return;
      }

      const revisionBadge = n => {
        const revs = Array.isArray(n.revisions) ? n.revisions : [];
        if (!revs.length) return '';
        const latest = revs[revs.length - 1];
        const revNum = latest.revNumber || revs.length;
        const shortDate = latest.date ? String(latest.date).slice(5).replace('-', '.') + '.' : '';
        const label = isEn
          ? `Amended (Rev.${revNum}${shortDate ? ' · ' + shortDate : ''})`
          : `수정공고 ${revNum}차${shortDate ? ' · ' + shortDate : ''}`;
        return `<span class="badge-revised">${esc(label)}</span>`;
      };

      const titleRevPrefix = n => {
        const revs = Array.isArray(n.revisions) ? n.revisions : [];
        if (!revs.length) return '';
        const revNum = revs[revs.length - 1].revNumber || revs.length;
        return `<span class="title-rev-tag">${isEn ? `[Amended #${revNum}]` : `[수정공고 ${revNum}차]`}</span> `;
      };

      if (viewMode === 'card') {
        mount.innerHTML = `<div class="card-grid">${filtered.map(n => {
          const sched = M.getPrimarySchedule(n);
          const dday = sched ? M.getDdayBadge(sched.researcherEnd) : null;
          const filesCount = (n.attachments || []).filter(a => M.getAttachmentHref(a) && a.status !== 'superseded').length;
          return `<a class="notice-card" href="#/notice/${encodeURIComponent(n.id)}">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
                <span style="font-size:0.8rem;font-weight:700;color:var(--navy);">${n.year} · ${esc(n.displayRound || n.round)}</span>
                <span style="display:inline-flex;gap:6px;align-items:center;">${revisionBadge(n)}${statusBadge(n)}</span>
              </div>
              <h3 style="margin:0 0 6px;font-size:1.15rem;">${titleRevPrefix(n)}${esc(n.displayTitle || n.title)}</h3>
              <p style="margin:0 0 14px;font-size:0.86rem;color:var(--secondary);line-height:1.5;">${esc(n.displayFullTitle || n.fullTitle)}</p>
            </div>
            <div style="border-top:1px solid var(--line-soft);padding-top:12px;font-size:0.83rem;">
              <div class="deadline-primary">IRIS 마감: ${sched ? esc(M.formatShortKst(sched.researcherEnd)) : '원문 확인'}${dday && !dday.closed ? `<span class="dday${dday.urgent ? ' dday-urgent' : ''}">${esc(dday.text)}</span>` : ''}</div>
              ${sched?.internalDocEnd ? `<div class="deadline-internal">사전서류: ~ ${esc(M.formatShortKst(sched.internalDocEnd))}</div>` : ''}
              <div style="margin-top:6px;color:var(--muted);">유효 첨부파일 ${filesCount}개</div>
            </div>
          </a>`;
        }).join('')}</div>`;
        return;
      }

      mount.innerHTML = `
        <table class="board-table" aria-label="연구과제 공모 게시판 목록">
          <thead>
            <tr>
              <th class="col-no">${isEn ? 'No.' : '구분'}</th>
              <th>${isEn ? 'Official Notice Title' : '공문 제목 및 사업유형'}</th>
              <th class="col-deadline">${isEn ? 'IRIS / Internal Deadline' : '연구자 마감 · 사전 공문기한'}</th>
              <th class="col-status">${isEn ? 'Status' : '상태'}</th>
              <th class="col-files">${isEn ? 'Files' : '첨부'}</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((n, idx) => {
              const sched = M.getPrimarySchedule(n);
              const dday = sched ? M.getDdayBadge(sched.researcherEnd) : null;
              const filesCount = (n.attachments || []).filter(a => M.getAttachmentHref(a) && a.status !== 'superseded').length;
              const subInfo = [n.displayProgram || n.program, ...(n.types || []), n.docHeader?.execNumber].filter(Boolean).join(' · ');
              return `<tr>
                <td class="col-no">${n.pinned ? `<span class="pin-badge">${isEn ? 'PIN' : '주요'}</span>` : (filtered.length - idx)}</td>
                <td>
                  <a class="board-title-link" href="#/notice/${encodeURIComponent(n.id)}">
                    <div class="board-item-meta">
                      <span>${n.year}${isEn ? '' : '년도'} ${esc(n.displayRound || n.round)}</span>
                      <span>·</span>
                      <span style="color:var(--navy);font-weight:700;">${esc(n.displayTitle || n.title)}</span>
                      ${revisionBadge(n)}
                    </div>
                    <div class="board-item-title">${titleRevPrefix(n)}${esc(n.displayFullTitle || n.fullTitle)}</div>
                    <div class="board-item-sub">${esc(subInfo)}</div>
                  </a>
                </td>
                <td class="col-deadline">
                  ${sched ? `<div class="deadline-primary">~ ${esc(M.formatShortKst(sched.researcherEnd))}${dday && !dday.closed ? `<span class="dday${dday.urgent ? ' dday-urgent' : ''}">${esc(dday.text)}</span>` : ''}</div>` : '<span style="color:var(--muted);font-size:0.85rem;">본문 일정 확인</span>'}
                  ${sched?.internalDocEnd ? `<div class="deadline-internal" title="${esc(sched.internalDocLabel || '')}">사전공문 ~ ${esc(M.formatShortKst(sched.internalDocEnd))}</div>` : ''}
                </td>
                <td class="col-status">${statusBadge(n)}</td>
                <td class="col-files"><span style="font-size:0.85rem;color:var(--secondary);font-weight:600;">${filesCount}개</span></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    document.getElementById('board-filter-form').addEventListener('submit', e => { e.preventDefault(); applyAndRender(); });
    document.getElementById('f-year').addEventListener('change', applyAndRender);
    document.getElementById('f-status').addEventListener('change', applyAndRender);
    document.getElementById('f-query').addEventListener('input', applyAndRender);

    document.querySelectorAll('[data-family]').forEach(btn => btn.addEventListener('click', () => {
      state.family = btn.dataset.family;
      document.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      applyAndRender();
    }));

    document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => {
      viewMode = btn.dataset.view;
      localStorage.setItem('snu_notice_view', viewMode);
      document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      applyAndRender();
    }));

    applyAndRender();
  }

  async function downloadHwpx(notice) {
    try {
      // Try server API first; if static hosting, use in-browser kordoc bundle!
      if (serverActive) {
        const res = await fetch('api/export-hwpx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(notice)
        });
        if (res.ok) {
          const blob = await res.blob();
          triggerBlobDownload(blob, `${notice.year}_${notice.title}_공모안내.hwpx`);
          return;
        }
      }
      const kordocBrowser = await import(new URL('vendor/kordoc/kordoc-browser.mjs', document.baseURI).href);
      const md = String(notice.bodyMarkdown || notice.bodyText || '').replace(/<span class="gm-cell-line[^"]*">([\s\S]*?)<\/span>/gi, '$1');
      const hwpxBuf = await kordocBrowser.markdownToHwpx(`# ${notice.fullTitle || notice.title}\n\n${md}`, {
        gongmun: {
          preset: 'official',
          docHead: {
            org: '서울대학교 수리과학부',
            to: notice.docHeader?.receiver || '수리과학부 연구자',
            via: notice.via || '',
            title: notice.fullTitle || notice.title
          }
        }
      });
      triggerBlobDownload(new Blob([hwpxBuf], { type: 'application/hwp+zip' }), `${notice.year}_${notice.title}_공모안내.hwpx`);
    } catch (err) {
      alert('HWPX 변환 중 오류가 발생했습니다: ' + (err?.message || err));
    }
  }

  function triggerBlobDownload(blob, filename) {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }

  function renderDetail(id) {
    const rawNotice = (catalog.notices || []).find(item => item.id === id);
    if (!rawNotice) {
      main.innerHTML = `<div class="container portal-body"><div class="board-panel empty-box"><h1>공고를 찾을 수 없습니다</h1><p>목록에서 다시 선택해 주세요.</p><a class="btn btn-primary" href="#/">공모 게시판으로 이동</a></div></div>`;
      return;
    }
    const n = I.localizeNotice(rawNotice, lang);
    document.title = `${n.displayTitle || n.title} | 서울대학교 수리과학부`;

    const sched = M.getPrimarySchedule(n);
    const icsData = M.buildIcsCalendar(n);
    const bodySource = n.bodyMarkdown || n.bodyText || '';
    const hdr = n.docHeader || {};

    const mdParser = typeof window.markdownit === 'function' ? window.markdownit({ html: false, breaks: true, linkify: true }) : null;
    const renderSupplementalMd = txt => mdParser ? mdParser.render(String(txt || '')) : `<pre>${esc(txt)}</pre>`;

    const englishSection = isEn ? `
      <section class="english-card" aria-label="English Overview">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <h2>${esc(n.english?.title || n.displayTitle || n.title)}</h2>
          ${statusBadge(n)}
        </div>
        <p style="margin:6px 0 12px;color:var(--secondary);">${esc(n.english?.summary || n.summary || '')}</p>
        ${n.english?.source?.url ? `
          <div class="english-source-box">
            <strong>Official NRF English Call Reference</strong>
            <div style="margin-top:4px;">${esc(n.english.source.title)} (${n.english.source.year} · Round ${n.english.source.callRound})</div>
            <div style="margin-top:6px;display:flex;gap:14px;flex-wrap:wrap;">
              <a href="${esc(n.english.source.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--navy);font-weight:700;text-decoration:underline;">View NRF English Notice</a>
              ${n.english.source.documentUrl ? `<a href="${esc(n.english.source.documentUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--navy);font-weight:700;text-decoration:underline;">Download Official English Call</a>` : ''}
            </div>
          </div>
        ` : ''}
        ${n.english?.officialBodyMarkdown ? `<h3>Program Parameters (NRF Call)</h3><div class="gongmun-content">${G.renderGongmunHtml(n.english.officialBodyMarkdown)}</div>` : ''}
        ${n.english?.bodyText ? `<h3>Department Submission Guidance</h3><div style="font-size:0.94rem;line-height:1.7;">${renderSupplementalMd(n.english.bodyText)}</div>` : ''}
      </section>
    ` : '';

    const revisions = Array.isArray(n.revisions) ? [...n.revisions] : [];
    const sortedRevs = revisions.map((r, i) => ({ ...r, revNumber: r.revNumber || (i + 1) })).reverse();

    const renderRevisionBody = (rev, isLatest) => {
      const changes = Array.isArray(rev.changes) ? rev.changes.filter(c => c.field || c.before || c.after) : [];
      const diffTable = changes.length ? `
        <div class="revision-diff-wrap">
          <table class="revision-diff-table" aria-label="변경 전·변경 후 대비표">
            <thead>
              <tr>
                <th>${isEn ? 'Item' : '변경 항목'}</th>
                <th class="col-before">${isEn ? 'Before (Previous)' : '변경 전 (당초)'}</th>
                <th class="col-after">${isEn ? 'After (Updated)' : '변경 후 (수정)'}</th>
              </tr>
            </thead>
            <tbody>
              ${changes.map(c => `
                <tr>
                  <td class="cell-field">${esc(c.field || '변경사항')}</td>
                  <td class="cell-before">${G.sanitizeInlineHtml(c.before || '-').replace(/\n/g, '<br>')}</td>
                  <td class="cell-after">${G.sanitizeInlineHtml(c.after || '-').replace(/\n/g, '<br>')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '';
      const letterHtml = rev.revisionGongmunBody ? `
        <details class="revision-letter-details"${isLatest ? ' open' : ''}>
          <summary>${isEn ? 'View Amendment Official Notice Text' : '수정 요청 공문 원문 보기'}</summary>
          <div class="revision-letter-body">${G.renderGongmunHtml(rev.revisionGongmunBody)}</div>
        </details>
      ` : '';
      return `
        ${rev.summary ? `<div class="revision-summary">${esc(rev.summary)}</div>` : ''}
        ${diffTable}
        ${letterHtml}
      `;
    };

    const revisionSection = sortedRevs.length ? (() => {
      const latest = sortedRevs[0];
      const older = sortedRevs.slice(1);
      return `
        <section class="revision-panel" aria-label="공고 내용 수정·변경 안내">
          <div class="revision-panel-head">
            <div>
              <span class="badge-revised">★ ${latest.revNumber}차 수정공고${latest.date ? ` · ${esc(latest.date)}` : ''}</span>
              <h2 class="revision-panel-title">${esc(latest.title || '공모 내용 일부 변경 안내')}</h2>
              ${latest.execNumber ? `<p class="revision-meta">수정 공문 시행번호: ${esc(latest.execNumber)}</p>` : ''}
            </div>
            <a class="btn btn-outline btn-sm" href="#attach-section">${isEn ? 'Check Updated Files ↓' : '변경된 첨부파일 확인 ↓'}</a>
          </div>
          ${renderRevisionBody(latest, true)}
          ${older.map(oldRev => `
            <details class="revision-history-item">
              <summary>이전 수정 이력: ${oldRev.revNumber}차 수정 (${esc(oldRev.date || '')}) — ${esc(oldRev.title || '내용 변경')}</summary>
              <div style="margin-top:10px;">
                ${oldRev.execNumber ? `<p class="revision-meta">시행번호: ${esc(oldRev.execNumber)}</p>` : ''}
                ${renderRevisionBody(oldRev, false)}
              </div>
            </details>
          `).join('')}
        </section>
      `;
    })() : '';

    const gongmunSheetHtml = `
      <article class="gongmun-paper" id="gongmun-sheet" data-font="${esc(paperFont)}" data-size="${esc(paperSize)}" lang="ko">
        ${sortedRevs.length ? `<div class="gongmun-revised-ribbon"><span>※ 아래는 당초 접수된 원본 공문입니다. 변경된 사항은 위 <strong>[${sortedRevs[0].revNumber}차 수정공고 · 변경 전/후 대비표]</strong>를 우선 확인해 주세요.</span></div>` : ''}
        <header class="gongmun-dochead">
          <div class="gongmun-dochead-org">${esc(hdr.senderDept ? `서울대학교 ${hdr.senderDept}` : '서울대학교 자연과학대학 · 수리과학부')}</div>
          <dl class="gongmun-dochead-grid">
            <dt>수 신</dt>
            <dd>${esc(hdr.receiver || '전체학부(과) · 수리과학부 연구자')}</dd>
            ${hdr.via || n.via ? `<dt>경 유</dt><dd>${esc(n.via)}</dd>` : ''}
            ${hdr.execNumber ? `<dt>시 행</dt><dd>${esc(hdr.execNumber)}</dd>` : ''}
            <dt>제 목</dt>
            <dd class="gongmun-dochead-title">${sortedRevs.length ? `<span class="title-rev-tag">[수정공고 ${sortedRevs[0].revNumber}차]</span> ` : ''}${esc(n.fullTitle)}</dd>
          </dl>
        </header>
        ${G.renderGongmunHtml(bodySource)}
      </article>
    `;

    const attachments = n.attachments || [];
    const revisedAtts = attachments.filter(a => a.status === 'revised');
    const currentAtts = attachments.filter(a => !a.status || a.status === 'current');
    const supersededAtts = attachments.filter(a => a.status === 'superseded');

    const renderAttachmentRow = (att, mode) => {
      const href = M.getAttachmentHref(att);
      const sizeStr = M.formatBytes(att.size);
      const rowClass = mode === 'revised' ? 'attach-item attach-item-revised' : (mode === 'superseded' ? 'attach-item attach-item-superseded' : 'attach-item');
      const tagHtml = mode === 'revised'
        ? `<span class="attach-tag attach-tag-revised">수정·최신</span>`
        : (mode === 'superseded' ? `<span class="attach-tag attach-tag-superseded">변경 전 구버전</span>` : '');
      return `<li class="${rowClass}">
        <span class="attach-ext">${esc(att.format || 'FILE')}</span>
        <div class="attach-info">
          <p class="attach-name">${esc(att.label || att.filename)}${tagHtml}</p>
          <p class="attach-size">${esc(att.filename)}${sizeStr ? ` · ${esc(sizeStr)}` : ''}${att.revisionNote ? ` · ${esc(att.revisionNote)}` : ''}</p>
        </div>
        ${href
          ? `<a class="btn btn-outline btn-sm" href="${esc(href)}" download>${icon('download')}${mode === 'superseded' ? (isEn ? 'Old File' : '구버전 보기') : (isEn ? 'Download' : '다운로드')}</a>`
          : `<span style="font-size:0.82rem;color:var(--muted);">원격 저장소 파일</span>`}
      </li>`;
    };

    main.innerHTML = `
      <div class="container portal-body">
        <div class="detail-topbar">
          <nav class="breadcrumb" aria-label="현재 위치">
            <a href="${esc(lastListHash)}">${isEn ? '← Back to Board' : '← 공모 게시판 목록'}</a>
            <span>/</span>
            <span>${n.year}${isEn ? '' : '년도'}</span>
            <span>/</span>
            <span>${esc(n.displayTitle || n.title)}</span>
          </nav>
          <div class="viewer-controls" role="toolbar" aria-label="공문 열람 도구">
            <button type="button" class="btn btn-subtle btn-sm" id="btn-font-toggle" title="공문 서체 전환">
              ${paperFont === 'serif' ? '서체: 바탕(명조)' : '서체: 본문 고딕'}
            </button>
            <button type="button" class="btn btn-subtle btn-sm" id="btn-size-toggle">
              ${paperSize === 'lg' ? '글자: 기본으로' : '글자: 크게'}
            </button>
            ${icsData ? `<button type="button" class="btn btn-outline btn-sm" id="btn-ics">${icon('calendar')}${isEn ? 'Add to Calendar (.ics)' : '일정 등록(.ics)'}</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="btn-hwpx">${icon('download')}HWPX 공문 저장</button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-print">${icon('print')}${isEn ? 'Print' : '인쇄'}</button>
            ${showAdminControls ? `<a class="btn btn-primary btn-sm" href="admin.html?edit=${encodeURIComponent(n.id)}">${icon('edit')}${isEn ? 'Edit / Amend' : '공고 수정·정정'}</a>` : ''}
          </div>
        </div>

        <div class="portal-grid">
          <div>
            <section class="schedule-banner" aria-label="핵심 신청 일정 요약">
              <div class="sched-box">
                <span class="sched-label">${isEn ? 'Status & Program' : '접수 상태 · 공모 차수'}</span>
                <span class="sched-val" style="display:flex;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap;">
                  ${statusBadge(n)}
                  ${sortedRevs.length ? `<span class="badge-revised">수정공고 ${sortedRevs[0].revNumber}차</span>` : ''}
                  <span style="font-size:0.88rem;color:var(--secondary);">${n.year} · ${esc(n.displayRound || n.round)}</span>
                </span>
              </div>
              <div class="sched-box">
                <span class="sched-label">${isEn ? 'Researcher IRIS Application' : '연구책임자 온라인 접수 (IRIS)'}</span>
                <span class="sched-val">${sched ? `${esc(M.formatKst(sched.researcherStart, false))} ~<br>${esc(M.formatKst(sched.researcherEnd))}` : '본문 신청기간 표 참조'}</span>
              </div>
              ${sched?.internalDocEnd ? `
                <div class="sched-box sched-box-warn">
                  <span class="sched-label">★ ${esc(sched.internalDocLabel || '사전 서류·공문 제출 기한')}</span>
                  <span class="sched-val">~ ${esc(M.formatKst(sched.internalDocEnd))}</span>
                </div>
              ` : `
                <div class="sched-box">
                  <span class="sched-label">${isEn ? 'Institutional Approval' : '주관연구기관 검토·승인 마감'}</span>
                  <span class="sched-val">${sched?.institutionEnd ? `~ ${esc(M.formatKst(sched.institutionEnd))}` : '본문 참조'}</span>
                </div>
              `}
            </section>

            ${revisionSection}

            ${englishSection}

            ${isEn
              ? `<details open style="background:#fff;border:1px solid var(--line);border-radius:10px;padding:16px;"><summary style="cursor:pointer;font-weight:700;color:var(--navy);margin-bottom:12px;">Original Korean University Official Notice (원문 공문 양식)</summary>${gongmunSheetHtml}</details>`
              : gongmunSheetHtml}

            <section class="attach-panel" id="attach-section" aria-label="첨부파일 및 신청서식">
              <h2>${isEn ? 'Attachments & Application Forms' : '첨부파일 및 신청 요강·서식'}</h2>
              ${attachments.length ? `
                ${revisedAtts.length ? `
                  <div class="attach-group-label attach-group-revised">★ ${isEn ? 'Updated / Added Files (Use These)' : '수정·추가된 최신 첨부파일 (신청 시 이 파일을 사용하세요)'}</div>
                  <ul class="attach-items" style="margin-bottom:14px;">${revisedAtts.map(a => renderAttachmentRow(a, 'revised')).join('')}</ul>
                ` : ''}
                ${currentAtts.length ? `
                  ${revisedAtts.length || supersededAtts.length ? `<div class="attach-group-label">${isEn ? 'Original Valid Files' : '기존 유효 첨부파일'}</div>` : ''}
                  <ul class="attach-items">${currentAtts.map(a => renderAttachmentRow(a, 'current')).join('')}</ul>
                ` : ''}
                ${supersededAtts.length ? `
                  <details class="attach-superseded-box">
                    <summary>${isEn ? `Previous Version Files (${supersededAtts.length}) — Reference Only` : `변경 전 구버전 첨부파일 (${supersededAtts.length}건 · 참고용)`}</summary>
                    <p style="margin:8px 0 10px;font-size:0.82rem;color:#991b1b;">※ 수정공고 반영 이전의 구버전 파일입니다. 실제 신청 시 위 <strong>[수정·최신]</strong> 파일을 사용해 주세요.</p>
                    <ul class="attach-items">${supersededAtts.map(a => renderAttachmentRow(a, 'superseded')).join('')}</ul>
                  </details>
                ` : ''}
              ` : `<p style="color:var(--muted);font-size:0.9rem;margin:0;">등록된 별도 첨부파일이 없습니다.</p>`}
            </section>

            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-top:22px;">
              <a class="btn btn-outline" href="${esc(lastListHash)}">${isEn ? '← Back to List' : '← 공모 목록으로'}</a>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <a class="btn btn-outline" href="${esc(M.buildSealRequestMailto(n.title))}">${icon('mail')}직인·공문 처리 요청 메일</a>
                <a class="btn btn-primary" href="https://www.iris.go.kr/" target="_blank" rel="noopener noreferrer">IRIS 온라인 신청 ${icon('external')}</a>
              </div>
            </div>
          </div>
          ${renderSidebar(n.title)}
        </div>
      </div>
    `;

    document.getElementById('btn-font-toggle')?.addEventListener('click', () => {
      paperFont = paperFont === 'serif' ? 'sans' : 'serif';
      localStorage.setItem('snu_gongmun_font', paperFont);
      const sheet = document.getElementById('gongmun-sheet');
      if (sheet) sheet.dataset.font = paperFont;
      document.getElementById('btn-font-toggle').textContent = paperFont === 'serif' ? '서체: 바탕(명조)' : '서체: 본문 고딕';
    });

    document.getElementById('btn-size-toggle')?.addEventListener('click', () => {
      paperSize = paperSize === 'lg' ? 'md' : 'lg';
      localStorage.setItem('snu_gongmun_size', paperSize);
      const sheet = document.getElementById('gongmun-sheet');
      if (sheet) sheet.dataset.size = paperSize;
      document.getElementById('btn-size-toggle').textContent = paperSize === 'lg' ? '글자: 기본으로' : '글자: 크게';
    });

    document.getElementById('btn-print')?.addEventListener('click', () => window.print());
    document.getElementById('btn-hwpx')?.addEventListener('click', () => downloadHwpx(rawNotice));
    document.getElementById('btn-ics')?.addEventListener('click', () => {
      if (!icsData) return;
      triggerBlobDownload(new Blob([icsData], { type: 'text/calendar;charset=utf-8' }), `${n.year}_${n.id}.ics`);
    });
  }

  function renderGuide() {
    document.title = '신청·직인 절차 안내 | 서울대학교 수리과학부';
    main.innerHTML = `
      <section class="hero-band">
        <div class="container">
          <p class="hero-eyebrow">서울대학교 수리과학부 연구지원 안내</p>
          <h1 class="hero-title">연구과제 신청 및 사전 공문·직인 절차</h1>
          <p class="hero-desc">공고 확인부터 주관연구기관 직인 날인 요청, IRIS 최종 접수 및 접수번호 공유까지의 실무 절차입니다.</p>
        </div>
      </section>
      <div class="container portal-body">
        <div class="portal-grid">
          <div class="board-panel" style="line-height:1.8;">
            <h2 style="color:var(--navy);margin-top:0;">1. 과제별 두 가지 마감 기한 확인</h2>
            <p>같은 기초연구사업 공고라도 사업 유형(리더·신진·한우물파기·핵심 등)에 따라 <strong>연구책임자 IRIS 온라인 접수 마감</strong>과 <strong>학부/산학협력단 사전 서류(공문·확약서 직인) 제출 마감</strong>이 다릅니다. 직인이 필요한 서류는 산학협력단 날인 후 연구자가 직접 IRIS에 업로드해야 하므로 마감 1~2일 전으로 별도 기한이 지정됩니다.</p>

            <h2 style="color:var(--navy);margin-top:28px;">2. 주관연구기관 확약서 직인 및 공문 발송 요청</h2>
            <p>연구자 과제참여 확약서 직인 날인 또는 비전임 교원 과제 신청 공문이 필요한 경우 아래 서류를 갖추어 수리과학부 연구지원 담당자(<a href="mailto:songh2@snu.ac.kr" style="color:var(--navy);text-decoration:underline;">songh2@snu.ac.kr</a>)에게 요청해 주세요.</p>
            <ul>
              <li>과제 신청서 첫 페이지</li>
              <li>연구개발계획서 초안/본안</li>
              <li>연구자 과제참여 확약서 및 해당 증빙서류(최초 조교수 임용 5년 이내 확약서 등)</li>
            </ul>
            <a class="btn btn-outline btn-sm" href="${esc(M.buildSealRequestMailto())}">${icon('mail')}직인·공문 처리 요청 메일 작성</a>

            <h2 style="color:var(--navy);margin-top:28px;">3. IRIS 온라인 신청</h2>
            <p>범부처통합연구지원시스템(IRIS)에서 주관연구개발기관을 <strong>서울대학교 산학협력단(119-82-03684)</strong>으로 선택하여 기한 내 제출을 완료해 주세요.</p>
            <a class="btn btn-outline btn-sm" href="https://www.iris.go.kr/" target="_blank" rel="noopener noreferrer">IRIS 바로가기 ${icon('external')}</a>

            <h2 style="color:var(--navy);margin-top:28px;">4. 접수 완료 후 접수번호 회신</h2>
            <p>주관연구기관 검토·승인 누락을 방지하기 위해, IRIS 제출 완료 즉시 <strong>접수번호, 사업명, 과제명</strong>을 <a href="mailto:songh2@snu.ac.kr" style="color:var(--navy);text-decoration:underline;">songh2@snu.ac.kr</a>로 알려주시기 바랍니다.</p>
            <a class="btn btn-primary btn-sm" href="${esc(M.buildReportMailto())}">${icon('mail')}접수 완료 알림 메일 작성</a>
          </div>
          ${renderSidebar()}
        </div>
      </div>
    `;
  }

  function route(preserveScroll = false) {
    syncTopNavStrings();
    const [path, query = ''] = (location.hash.slice(1) || '/').split('?');
    const params = new URLSearchParams(query);
    let activeNav = 'list';

    if (path === '/' || path === '') {
      renderBoard(false, params);
    } else if (path === '/archive') {
      activeNav = 'archive';
      renderBoard(true, params);
    } else if (path === '/guide') {
      activeNav = 'guide';
      renderGuide();
    } else if (path.startsWith('/notice/')) {
      renderDetail(decodeURIComponent(path.slice('/notice/'.length)));
    } else {
      renderBoard(false, params);
    }

    document.querySelectorAll('[data-nav]').forEach(el => {
      if (el.dataset.nav === activeNav) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });

    if (!preserveScroll) window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', () => route(false));
  route(true);
  void syncFromServerIfAvailable();
})();
