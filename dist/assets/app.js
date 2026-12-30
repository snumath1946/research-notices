/*
 * app.js — 서울대학교 수리과학부 연구과제 공모 안내 포털 (v3.2)
 * 하이라이트 중심('샤' 정문 · VERI LUX TAS MEA 광장) 상단 풀블리드 스테이지 + 3종 사진 순차 전환 · 유효 공모 기본 표시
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

  const HERO_PHOTO_SEQUENCE = ['night', 'day', 'aerial'];
  const HERO_CYCLE_INTERVAL_MS = 5000;

  const lockCfg = window.ResearchNoticesAdminLock || { enabled: false, hideEntryButtonsForGuests: true };
  let catalog = structuredClone(window.ResearchNoticesData || { meta: {}, notices: [] });
  let serverActive = false;
  let showAdminControls = sessionStorage.getItem('snu_admin_unlocked') === '1' || lockCfg.hideEntryButtonsForGuests === false;
  let viewMode = localStorage.getItem('snu_notice_view_v28') || 'card';

  let savedScene = 'cycle';
  try {
    const rawSaved = sessionStorage.getItem('snu_hero_scene_v31');
    if (rawSaved === 'cycle' || HERO_PHOTO_SEQUENCE.includes(rawSaved)) {
      savedScene = rawSaved;
    }
  } catch {}

  let heroScenePref = savedScene; // 'cycle' | 'night' | 'day' | 'aerial'
  let heroCycleIndex = 0;
  let heroCycleTimer = null;
  let currentRouteKind = 'list'; // 'list' | 'archive' | 'guide' | 'detail'
  let paperFont = localStorage.getItem('snu_gongmun_font') || 'serif';
  let paperSize = localStorage.getItem('snu_gongmun_size') || 'md';
  let lastListHash = '#/';

  const main = document.getElementById('main');
  const langToggle = document.getElementById('language-toggle');
  const themeToggle = document.getElementById('theme-toggle');
  const globalPhotoCanvas = document.getElementById('global-photo-canvas');

  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 17v3h16v-3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
  };
  const icon = name => `<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[name] || ICONS.file}</svg></span>`;

  function resolveActiveHeroPhoto() {
    if (HERO_PHOTO_SEQUENCE.includes(heroScenePref)) {
      return heroScenePref;
    }
    return HERO_PHOTO_SEQUENCE[heroCycleIndex % HERO_PHOTO_SEQUENCE.length];
  }

  function applyHeroPhotoToDom() {
    const activePhoto = resolveActiveHeroPhoto();
    if (globalPhotoCanvas) {
      globalPhotoCanvas.dataset.activePhoto = activePhoto;
    }
    const heroEl = document.querySelector('.hero-showcase');
    if (!heroEl) return;
    heroEl.dataset.activePhoto = activePhoto;
    heroEl.querySelectorAll('[data-hero-scene]').forEach(btn => {
      const val = btn.dataset.heroScene;
      btn.setAttribute('aria-pressed', String(val === heroScenePref));
      if (heroScenePref === 'cycle' && val === activePhoto) {
        btn.setAttribute('data-current-slide', 'true');
      } else {
        btn.removeAttribute('data-current-slide');
      }
    });
  }

  function stopHeroCycleTimer() {
    if (heroCycleTimer !== null) {
      clearInterval(heroCycleTimer);
      heroCycleTimer = null;
    }
  }

  function syncHeroCycleTimer() {
    stopHeroCycleTimer();
    if (heroScenePref !== 'cycle' || document.hidden) return;
    heroCycleTimer = setInterval(() => {
      heroCycleIndex = (heroCycleIndex + 1) % HERO_PHOTO_SEQUENCE.length;
      applyHeroPhotoToDom();
    }, HERO_CYCLE_INTERVAL_MS);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopHeroCycleTimer();
    } else {
      syncHeroCycleTimer();
    }
  });

  function bindHeroSceneControls() {
    document.querySelectorAll('[data-hero-scene]').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.heroScene || 'cycle';
        if (chosen === 'cycle') {
          if (heroScenePref === 'cycle') {
            heroCycleIndex = (heroCycleIndex + 1) % HERO_PHOTO_SEQUENCE.length;
          } else {
            const curIdx = HERO_PHOTO_SEQUENCE.indexOf(heroScenePref);
            heroCycleIndex = curIdx >= 0 ? (curIdx + 1) % HERO_PHOTO_SEQUENCE.length : 0;
          }
          heroScenePref = 'cycle';
        } else if (HERO_PHOTO_SEQUENCE.includes(chosen)) {
          heroScenePref = chosen;
          heroCycleIndex = HERO_PHOTO_SEQUENCE.indexOf(chosen);
        }
        try { sessionStorage.setItem('snu_hero_scene_v31', heroScenePref); } catch {}
        applyHeroPhotoToDom();
        syncHeroCycleTimer();
      });
    });
  }

  function renderHeroPhotoStackHtml() {
    return `
      <div class="hero-photo-stack" aria-hidden="true">
        <img class="hero-photo-ambient" data-photo="night" src="assets/snu-gate-night.jpg?v=3.2" alt="" width="1280" height="440" decoding="async">
        <img class="hero-photo-ambient" data-photo="day" src="assets/snu-gate-day.jpg?v=3.2" alt="" width="1280" height="440" decoding="async">
        <img class="hero-photo-ambient" data-photo="aerial" src="assets/snu-gate-aerial.jpg?v=3.2" alt="" width="1280" height="440" decoding="async">
        <img class="hero-photo" data-photo="night" src="assets/snu-gate-night.jpg?v=3.2" alt="" width="1280" height="440" fetchpriority="high" decoding="async">
        <img class="hero-photo" data-photo="day" src="assets/snu-gate-day.jpg?v=3.2" alt="" width="1280" height="440" decoding="async">
        <img class="hero-photo" data-photo="aerial" src="assets/snu-gate-aerial.jpg?v=3.2" alt="" width="1280" height="440" decoding="async">
      </div>
      <div class="hero-mesh" aria-hidden="true"></div>
      <div class="hero-scrim" aria-hidden="true"></div>
    `;
  }

  function renderHeroSceneBarHtml() {
    const activePhoto = resolveActiveHeroPhoto();
    const scenes = isEn
      ? [['cycle', 'Auto Cycle'], ['night', 'Night Gate'], ['day', 'Day Gate'], ['aerial', 'Aerial Plaza']]
      : [['cycle', '순차 전환'], ['night', '정문 야경'], ['day', '정문 주간'], ['aerial', '항공 조감']];
    return `
      <div class="hero-scene-bar" role="group" aria-label="${isEn ? 'Campus Photo Rotation' : '서울대 관악캠퍼스 정문 사진 전환'}">
        ${scenes.map(([val, label]) => {
          const isCurrentSlide = heroScenePref === 'cycle' && val === activePhoto;
          return `<button type="button" class="hero-scene-btn" data-hero-scene="${val}" aria-pressed="${heroScenePref === val}"${isCurrentSlide ? ' data-current-slide="true"' : ''}>${esc(label)}</button>`;
        }).join('')}
      </div>
    `;
  }

  function syncThemeButtonLabel() {
    if (!themeToggle) return;
    const isDark = document.documentElement.dataset.theme === 'dark';
    const label = isEn
      ? (isDark ? 'Switch to light mode' : 'Switch to dark mode')
      : (isDark ? '라이트 모드로 전환' : '다크 모드로 전환');
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }

  themeToggle?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('snu_portal_theme_v28', next); } catch {}
    syncThemeButtonLabel();
    applyHeroPhotoToDom();
  });
  syncThemeButtonLabel();

  function syncTopNavStrings() {
    if (langToggle) {
      langToggle.textContent = isEn ? '한국어' : 'English';
      langToggle.lang = isEn ? 'ko' : 'en';
      langToggle.href = I.toggleLangUrl(location.href, isEn ? 'ko' : 'en');
    }
    const navWrite = document.getElementById('nav-write');
    if (navWrite) navWrite.hidden = !showAdminControls;
    if (isEn) {
      document.getElementById('brand-title').textContent = 'Dept. of Mathematical Sciences · Funding Calls';
      document.getElementById('nav-list').textContent = 'Active Calls';
      document.getElementById('nav-guide').textContent = 'Application Guide';
      document.getElementById('nav-archive').textContent = 'Year Archive';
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
          if (badge) badge.textContent = isEn ? 'Live Portal · kordoc' : '통합 서버 · kordoc 연동';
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
        <section class="editorial-notes">
          <h2 class="editorial-notes-title">Before Applying</h2>
          <ul class="editorial-notes-list">
            <li><strong><span class="editorial-note-index">01</span>Check Both Deadlines</strong>Internal SNU seal or official-letter requests close ahead of the researcher IRIS deadline.</li>
            <li><strong><span class="editorial-note-index">02</span>Host Institution on IRIS</strong>Select <strong>Seoul National University R&amp;DB Foundation</strong> when submitting via IRIS.</li>
            <li><strong><span class="editorial-note-index">03</span>Documents for Official Seal</strong>Email the application cover page, research plan, and pledge form to the department office first.</li>
          </ul>
          <a class="editorial-guide-link" href="#/guide"><span>Read full procedure</span>${icon('arrow')}</a>
        </section>
        <section class="action-card-primary">
          <img class="cta-photo" src="assets/snu-gate-aerial.jpg?v=3.2" alt="" width="1280" height="440" loading="lazy" decoding="async">
          <div class="cta-photo-scrim" aria-hidden="true"></div>
          <h2>Report Your Submission</h2>
          <p>Once submitted on IRIS, send your <strong>application number, program name, and project title</strong> to the department office so institutional approval is not missed.</p>
          <a class="btn btn-cta-white" href="${esc(M.buildReportMailto(programTitle))}">${icon('mail')}<span>Email Submission Info</span></a>
        </section>
      </aside>`;
    }
    return `<aside class="sidebar" aria-label="실무 신청 유의사항">
      <section class="editorial-notes">
        <h2 class="editorial-notes-title">신청 전 필수 확인사항</h2>
        <ul class="editorial-notes-list">
          <li>
            <strong><span class="editorial-note-index">01</span>사전 공문·직인 제출기한 확인</strong>
            확약서 직인 날인 또는 비전임 교원 산단 공문이 필요한 과제는 연구자 접수 마감일보다 앞서 서류 제출이 마감됩니다.
          </li>
          <li>
            <strong><span class="editorial-note-index">02</span>IRIS 주관연구기관 선택</strong>
            범부처통합연구지원시스템(IRIS) 신청 시 주관연구기관은 <strong>서울대학교 산학협력단</strong>으로 선택해 주세요.
          </li>
          <li>
            <strong><span class="editorial-note-index">03</span>관인 날인·공문 요청 서류</strong>
            처리가 필요한 경우 과제 신청서 첫 페이지, 연구계획서, 확약서를 행정실로 먼저 보내주셔야 진행됩니다.
          </li>
        </ul>
        <a class="editorial-guide-link" href="#/guide"><span>신청·직인 절차 자세히 보기</span>${icon('arrow')}</a>
      </section>
      <section class="action-card-primary">
        <img class="cta-photo" src="assets/snu-gate-aerial.jpg?v=3.2" alt="" width="1280" height="440" loading="lazy" decoding="async">
        <div class="cta-photo-scrim" aria-hidden="true"></div>
        <h2>접수 완료 후 알려주세요</h2>
        <p>주관연구기관 승인 누락을 방지하기 위해 IRIS 제출 완료 후 <strong>접수번호 · 사업명 · 과제명</strong>을 담당자에게 보내주세요.</p>
        <a class="btn btn-cta-white" href="${esc(M.buildReportMailto(programTitle))}">${icon('mail')}<span>접수 정보 이메일 작성</span></a>
      </section>
    </aside>`;
  }

  function renderBoard(archiveMode, params) {
    currentRouteKind = archiveMode ? 'archive' : 'list';
    document.documentElement.dataset.route = currentRouteKind;
    const notices = (catalog.notices || []).map(n => {
      M.ensureNoticeSchedules(n);
      return I.localizeNotice(n, lang);
    });
    const years = M.getYears(notices);
    const defaultStatus = archiveMode ? 'all' : 'active';
    const state = {
      year: params.get('year') || 'all',
      query: params.get('q') || '',
      family: params.get('family') || 'all',
      status: params.get('status') || defaultStatus
    };

    const activeNotices = notices.filter(n => M.isNoticeActive(n));
    const closedCount = notices.filter(n => M.getStatus(n).key === 'closed').length;
    const activeSealCount = activeNotices.filter(n => (n.schedules || []).some(s => s.internalDocEnd)).length;
    const pad2 = num => String(num).padStart(2, '0');
    const initialPhoto = resolveActiveHeroPhoto();

    document.title = (archiveMode ? '연도별 공고 보관함' : '연구과제 공모 안내') + ' | 서울대학교 수리과학부';

    main.innerHTML = `
      <section class="hero-wrap" aria-label="공모 현황 요약">
        <div class="container">
          <div class="hero-showcase" data-active-photo="${esc(initialPhoto)}">
            ${renderHeroPhotoStackHtml()}
            <div class="hero-topbar">
              <div class="hero-glass-tag">
                <span class="hero-live-dot" aria-hidden="true"></span>
                <span>${isEn
                  ? (archiveMode ? 'VERI LUX TAS MEA · Business-Year Archive' : 'SNU Mathematical Sciences · Valid Funding Calls')
                  : (archiveMode ? '사업연도 기준 전체 공문 아카이브' : '현재 신청 가능한 유효 공모 안내')}</span>
              </div>
              ${renderHeroSceneBarHtml()}
            </div>
            <div class="hero-content">
              <div class="hero-copy">
                <h1 class="hero-title">${isEn
                  ? (archiveMode ? 'Funding Call Archive' : 'Research Funding Calls')
                  : (archiveMode ? '연도별 공고 보관함' : '연구과제 공모 안내')}</h1>
                <p class="hero-desc">${isEn
                  ? 'Review official SNU funding notices in their original document layout, check IRIS and prior-seal deadlines, and download forms.'
                  : (archiveMode
                    ? '모든 연구과제 공고를 대상 사업연도별로 분류해 원본 공문, 변경 대비표, 첨부서식을 보관합니다.'
                    : '접수 마감된 공모는 자동으로 숨기고 현재 접수 기간이 유효한 과제만 표시합니다.')}</p>
              </div>
              <div class="hero-metrics" aria-label="공고 수치 요약">
                <div class="hero-metric hero-metric-accent">
                  <span class="hero-metric-label">${isEn ? 'Valid Calls' : '유효 공모'}</span>
                  <span class="hero-metric-value">${pad2(activeNotices.length)}<small>${isEn ? '' : '건'}</small></span>
                </div>
                <div class="hero-metric">
                  <span class="hero-metric-label">${isEn ? 'Prior Seal' : '사전 직인기한'}</span>
                  <span class="hero-metric-value">${pad2(activeSealCount)}<small>${isEn ? '' : '건'}</small></span>
                </div>
                <a class="hero-metric-link" href="${archiveMode ? '#/' : '#/archive'}" title="${isEn ? 'Open Archive' : '연도별 보관함 열기'}">
                  <span class="hero-metric-label">${archiveMode ? (isEn ? 'Active Board' : '유효 공모로') : (isEn ? 'Archive Total' : '보관함 전체')}</span>
                  <span class="hero-metric-value">${pad2(notices.length)}<small>${isEn ? '' : '건 →'}</small></span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="container portal-body">
        <div class="portal-grid">
          <section class="workspace-region" aria-label="연구과제 공모 목록">
            <div class="filter-cluster">
              <form class="board-toolbar" id="board-filter-form" role="search" data-guest="${showAdminControls ? 'false' : 'true'}">
                <select class="control-select" id="f-year" aria-label="사업연도">
                  <option value="all">${isEn ? 'All Years' : '전체 사업연도'}</option>
                  ${years.map(y => `<option value="${y}"${String(y) === state.year ? ' selected' : ''}>${y}${isEn ? '' : '년도 사업'}</option>`).join('')}
                </select>
                <div class="search-wrap">
                  <span class="search-lead-icon">${icon('search')}</span>
                  <input class="control-input" id="f-query" type="search" placeholder="${isEn ? 'Search title, program, keywords...' : '공고명·사업내용·본문 키워드 통합 검색'}" value="${esc(state.query)}" autocomplete="off">
                  <button type="button" class="icon-btn search-clear-btn" id="btn-clear-query" aria-label="${isEn ? 'Clear search' : '검색어 지우기'}" ${state.query ? '' : 'hidden'}>${icon('close')}</button>
                </div>
                <select class="control-select" id="f-status" aria-label="접수 상태">
                  ${[
                    ['active', isEn ? 'Valid Only (Open / Upcoming / Rolling)' : '유효 공모만 (접수 중·예정·상시)'],
                    ['open', isEn ? 'Open Now' : '접수 중'],
                    ['rolling', isEn ? 'Rolling / Year-Round' : '상시 신청'],
                    ['upcoming', isEn ? 'Upcoming' : '접수 예정'],
                    ['internal-doc', isEn ? 'Prior Seal Required' : '사전 직인·공문 대상'],
                    ['all', isEn ? 'All (Include Closed)' : '전체 상태 (마감 포함)'],
                    ['closed', isEn ? 'Closed Only' : '접수 마감']
                  ].map(([v, l]) => `<option value="${v}"${v === state.status ? ' selected' : ''}>${l}</option>`).join('')}
                </select>
                ${showAdminControls ? `<a class="btn btn-primary" href="admin.html">${isEn ? '+ New Post' : '+ 공문 등록'}</a>` : ''}
              </form>

              <div class="family-bar">
                <div class="family-tabs" id="family-tabs-mount" role="group" aria-label="연구유형 필터"></div>
                <div class="board-meta-controls">
                  <span id="board-count" class="board-count-text"></span>
                  <div class="view-toggle" role="group" aria-label="목록 보기 방식">
                    <button type="button" data-view="card" aria-pressed="${viewMode === 'card'}">${isEn ? 'Bento' : '벤토형'}</button>
                    <button type="button" data-view="table" aria-pressed="${viewMode === 'table'}">${isEn ? 'List' : '리스트형'}</button>
                  </div>
                </div>
              </div>
            </div>

            <div id="board-results-mount"></div>
          </section>
          ${renderSidebar()}
        </div>
      </div>
    `;

    bindHeroSceneControls();
    applyHeroPhotoToDom();

    const queryInput = document.getElementById('f-query');
    const clearBtn = document.getElementById('btn-clear-query');

    function renderFamilyTabs() {
      const poolForTabs = state.status === 'active'
        ? activeNotices
        : (state.status === 'closed' ? notices.filter(n => M.getStatus(n).key === 'closed') : notices);
      const families = [...new Set(poolForTabs.map(n => n.family).filter(Boolean))];
      if (state.family !== 'all' && !families.includes(state.family)) {
        state.family = 'all';
      }
      const tabsMount = document.getElementById('family-tabs-mount');
      tabsMount.innerHTML = ['all', ...families].map(f => {
        const label = f === 'all' ? (isEn ? 'All' : '전체') : (isEn ? (I.FAMILY_EN[f] || f) : f);
        return `<button type="button" class="family-tab" data-family="${esc(f)}" aria-pressed="${f === state.family}" title="${esc(label)}"><span class="truncate-1">${esc(label)}</span></button>`;
      }).join('');
      tabsMount.querySelectorAll('[data-family]').forEach(btn => btn.addEventListener('click', () => {
        state.family = btn.dataset.family;
        applyAndRender();
      }));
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

    const buildNoticeSubInfo = n => {
      const parts = [n.displayProgram || n.program, ...(n.types || []), n.displayAgency || n.agency].filter(Boolean);
      return [...new Set(parts)].join(' · ');
    };

    function renderBentoCardsHtml(items) {
      return `<div class="bento-grid">${items.map((n, idx) => {
        const sched = M.getPrimarySchedule(n);
        const isRolling = Boolean(sched?.rolling || n.rolling || M.getStatus(n).key === 'rolling');
        const rollingText = isEn ? 'Rolling / Year-round application' : (sched?.note || '연중 상시·수시 신청');
        const dday = (!isRolling && sched) ? M.getDdayBadge(sched.researcherEnd) : null;
        const filesCount = (n.attachments || []).filter(a => M.getAttachmentHref(a) && a.status !== 'superseded').length;
        const isActive = M.isNoticeActive(n);
        const isFeatured = idx === 0 && isActive;
        const fullTitleText = n.displayFullTitle || n.fullTitle;
        const subInfo = buildNoticeSubInfo(n);

        if (isFeatured) {
          return `<a class="bento-card bento-card-featured" href="#/notice/${encodeURIComponent(n.id)}">
            <div class="bento-featured-main">
              <div>
                <div class="bento-card-top">
                  <span class="bento-card-kicker">${n.year}${isEn ? '' : '년도 사업'} · ${esc(n.displayRound || n.round)} · ${esc(n.displayTitle || n.title)}</span>
                  <span style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    ${revisionBadge(n)}
                    ${statusBadge(n)}
                    ${dday && !dday.closed ? `<span class="dday${dday.urgent ? ' dday-urgent' : ''}">${esc(dday.text)}</span>` : ''}
                  </span>
                </div>
                <h2 class="bento-card-title clamp-2" title="${esc(fullTitleText)}">${titleRevPrefix(n)}${esc(fullTitleText)}</h2>
              </div>
              <p class="bento-card-sub truncate-1" title="${esc(subInfo)}">${esc(subInfo)}</p>
            </div>
            <div class="bento-featured-rail">
              <div class="bento-timeline">
                ${sched?.internalDocEnd ? `
                  <div class="bento-time-row">
                    <span class="bento-time-label" style="color:var(--amber);">★ ${esc(sched.internalDocLabel || '사전 직인·공문 요청 기한')}</span>
                    <span class="bento-time-val" style="color:var(--amber);">~ ${esc(M.formatShortKst(sched.internalDocEnd))}</span>
                  </div>
                ` : ''}
                <div class="bento-time-row">
                  <span class="bento-time-label">${isRolling ? (isEn ? 'Application Timing' : '신청·제출 시기') : (isEn ? 'Researcher IRIS Deadline' : '연구책임자 신청·제출 마감')}</span>
                  <span class="bento-time-val">
                    <span>${isRolling
                      ? esc(rollingText)
                      : (sched ? `${sched.researcherStart ? esc(M.formatShortKst(sched.researcherStart).slice(5)) + ' ~ ' : '~ '}${esc(M.formatShortKst(sched.researcherEnd))}` : (isEn ? 'See notice' : '본문 확인'))}</span>
                  </span>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:12px;border-top:1px solid var(--line-soft);">
                <span style="font-size:var(--text-sm);color:var(--muted);font-weight:650;">${isEn ? `Attachments: ${filesCount}` : `첨부서식 ${filesCount}개`}</span>
                <span class="bento-cta-hint">${isEn ? 'Open Official Notice' : '공문 원문 · 서식 열람'} ${icon('arrow')}</span>
              </div>
            </div>
          </a>`;
        }

        return `<a class="bento-card${!isActive ? ' bento-card-closed' : ''}" href="#/notice/${encodeURIComponent(n.id)}">
          <div>
            <div class="bento-card-top">
              <span class="bento-card-kicker">${n.year}${isEn ? '' : '년도'} · ${esc(n.displayTitle || n.title)}</span>
              <span style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;">${revisionBadge(n)}${statusBadge(n)}</span>
            </div>
            <h3 class="bento-card-title clamp-2" title="${esc(fullTitleText)}">${titleRevPrefix(n)}${esc(fullTitleText)}</h3>
            <p class="bento-card-sub truncate-1" title="${esc(subInfo)}">${esc(subInfo)}</p>
          </div>
          <div class="bento-card-foot">
            <div style="min-width:0;">
              <div class="deadline-primary">
                <span>${isRolling
                  ? esc(rollingText)
                  : `${isEn ? 'Deadline:' : '마감:'} ${sched ? esc(M.formatShortKst(sched.researcherEnd)) : (isEn ? 'See notice' : '본문 확인')}`}</span>
                ${dday && !dday.closed ? `<span class="dday${dday.urgent ? ' dday-urgent' : ''}">${esc(dday.text)}</span>` : ''}
              </div>
              ${sched?.internalDocEnd ? `<div class="deadline-internal" title="${esc(sched.internalDocLabel || '')}"><span class="truncate-1">사전 직인·공문 ~ ${esc(M.formatShortKst(sched.internalDocEnd))}</span></div>` : ''}
            </div>
            <span class="bento-cta-hint">${isEn ? `Files (${filesCount})` : `첨부 ${filesCount}건`} ${icon('arrow')}</span>
          </div>
        </a>`;
      }).join('')}</div>`;
    }

    function renderLedgerTableHtml(items) {
      return `
        <div class="ledger-surface">
          <table class="board-table" aria-label="연구과제 공모 게시판 목록">
            <thead>
              <tr>
                <th class="col-no">${isEn ? 'No.' : '구분'}</th>
                <th>${isEn ? 'Official Notice Title' : '공문 제목 및 사업유형'}</th>
                <th class="col-deadline">${isEn ? 'Deadline / Timing' : '신청 기한 · 사전 직인기한'}</th>
                <th class="col-status">${isEn ? 'Status' : '상태'}</th>
                <th class="col-files">${isEn ? 'Files' : '첨부'}</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((n, idx) => {
                const sched = M.getPrimarySchedule(n);
                const isRolling = Boolean(sched?.rolling || n.rolling || M.getStatus(n).key === 'rolling');
                const rollingText = isEn ? 'Rolling / Year-round' : (sched?.note || '연중 상시·수시 신청');
                const dday = (!isRolling && sched) ? M.getDdayBadge(sched.researcherEnd) : null;
                const filesCount = (n.attachments || []).filter(a => M.getAttachmentHref(a) && a.status !== 'superseded').length;
                const subInfo = buildNoticeSubInfo(n);
                const fullTitleText = n.displayFullTitle || n.fullTitle;
                const shortTitleText = n.displayTitle || n.title;
                return `<tr>
                  <td class="col-no">${n.pinned ? `<span class="pin-badge">${isEn ? 'PIN' : '주요'}</span>` : (items.length - idx)}</td>
                  <td>
                    <a class="board-title-link" href="#/notice/${encodeURIComponent(n.id)}">
                      <div class="board-item-meta">
                        <span>${n.year}${isEn ? '' : '년도 사업'} · ${esc(n.displayRound || n.round)}</span>
                        <span aria-hidden="true">·</span>
                        <span class="board-item-family truncate-1" title="${esc(shortTitleText)}">${esc(shortTitleText)}</span>
                        ${revisionBadge(n)}
                      </div>
                      <div class="board-item-title clamp-2" title="${esc(fullTitleText)}">${titleRevPrefix(n)}${esc(fullTitleText)}</div>
                      <div class="board-item-sub truncate-1" title="${esc(subInfo)}">${esc(subInfo)}</div>
                    </a>
                  </td>
                  <td class="col-deadline">
                    ${isRolling
                      ? `<div class="deadline-primary"><span>${esc(rollingText)}</span></div>`
                      : (sched
                        ? `<div class="deadline-primary"><span>~ ${esc(M.formatShortKst(sched.researcherEnd))}</span>${dday && !dday.closed ? `<span class="dday${dday.urgent ? ' dday-urgent' : ''}">${esc(dday.text)}</span>` : ''}</div>`
                        : `<span style="color:var(--muted);font-size:var(--text-sm);">${isEn ? 'See notice text' : '본문 일정 확인'}</span>`)}
                    ${sched?.internalDocEnd ? `<div class="deadline-internal" title="${esc(sched.internalDocLabel || '')}"><span class="truncate-1">사전 직인·공문 ~ ${esc(M.formatShortKst(sched.internalDocEnd))}</span></div>` : ''}
                  </td>
                  <td class="col-status">${statusBadge(n)}</td>
                  <td class="col-files"><span style="font-size:var(--text-sm);color:var(--secondary);font-weight:750;font-variant-numeric:tabular-nums;">${filesCount}${isEn ? '' : '개'}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    function applyAndRender() {
      state.year = document.getElementById('f-year').value;
      state.query = queryInput.value;
      state.status = document.getElementById('f-status').value;
      if (clearBtn) clearBtn.hidden = !state.query.length;

      renderFamilyTabs();

      const nextParams = new URLSearchParams();
      if (state.year && state.year !== 'all') nextParams.set('year', state.year);
      if (state.query.trim()) nextParams.set('q', state.query.trim());
      if (state.family !== 'all') nextParams.set('family', state.family);
      if (state.status !== defaultStatus) nextParams.set('status', state.status);

      const nextHash = `#/${archiveMode ? 'archive' : ''}${nextParams.size ? '?' + nextParams.toString() : ''}`;
      history.replaceState(null, '', nextHash);
      lastListHash = nextHash;
      syncTopNavStrings();

      const filtered = M.filterNotices(notices, state);
      document.getElementById('board-count').textContent = state.status === 'active'
        ? (isEn ? `${filtered.length} valid` : `유효 공모 ${filtered.length}건`)
        : (isEn ? `${filtered.length} notices` : `총 ${filtered.length}건`);
      const mount = document.getElementById('board-results-mount');

      const archivedFootnoteHtml = (!archiveMode && state.status === 'active' && closedCount > 0)
        ? `<div class="archived-footnote">
            <span>${isEn
              ? `${closedCount} closed calls are hidden so only active opportunities stand out.`
              : `접수 마감된 지난 공모 ${closedCount}건은 메인 화면에서 자동 숨김 처리되었습니다.`}</span>
            <a href="#/archive">${isEn ? 'Browse Year Archive →' : '연도별 보관함에서 마감 공고 보기 →'}</a>
          </div>`
        : '';

      if (!filtered.length) {
        const emptyTitle = state.status === 'active' && !state.query.trim() && state.family === 'all' && state.year === 'all'
          ? (isEn ? 'No active funding calls are open right now.' : '현재 접수 기간이 유효한 연구과제 공모가 없습니다.')
          : (isEn ? 'No matching notices found.' : '검색 조건에 맞는 공모 안내가 없습니다.');
        mount.innerHTML = `
          <div class="empty-box">
            <p style="font-size:1.12rem;font-weight:800;color:var(--ink-strong);margin:0 0 8px;">${esc(emptyTitle)}</p>
            <p style="margin:0 0 18px;">${isEn ? 'Reset filters or check the archive for closed calls.' : '필터를 초기화하거나 연도별 보관함에서 지난 공고를 확인해 보세요.'}</p>
            <div style="display:inline-flex;gap:10px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="btn btn-outline btn-sm" id="btn-reset-filters">${isEn ? 'Reset Filters' : '필터 초기화'}</button>
              ${!archiveMode && closedCount > 0 ? `<a class="btn btn-subtle btn-sm" href="#/archive">${isEn ? 'View Archive' : `연도별 보관함 (${notices.length}건)`}</a>` : ''}
            </div>
          </div>`;
        document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
          state.year = 'all'; state.query = ''; state.family = 'all'; state.status = defaultStatus;
          document.getElementById('f-year').value = 'all';
          queryInput.value = '';
          document.getElementById('f-status').value = defaultStatus;
          applyAndRender();
        });
        return;
      }

      if (archiveMode) {
        const groupedYears = [...new Set(filtered.map(n => Number(n.year)))].sort((a, b) => b - a);
        mount.innerHTML = groupedYears.map(yr => {
          const yrItems = filtered.filter(n => Number(n.year) === yr);
          const yrActive = yrItems.filter(n => M.isNoticeActive(n)).length;
          const yrClosed = yrItems.length - yrActive;
          const bodyHtml = viewMode === 'card' ? renderBentoCardsHtml(yrItems) : renderLedgerTableHtml(yrItems);
          return `<section class="year-chapter" aria-label="${yr}년도 사업 공모 보관함">
            <header class="year-chapter-head">
              <div class="year-chapter-title-wrap">
                <span class="year-chapter-num">${yr}</span>
                <span class="year-chapter-label">${isEn ? `${yr} Funding Program Calls` : `${yr}년도 연구과제 공모`}</span>
              </div>
              <span class="year-chapter-summary">${isEn
                ? `${yrItems.length} total (${yrActive} active · ${yrClosed} closed)`
                : `총 ${yrItems.length}건 (유효 ${yrActive}건 · 마감 ${yrClosed}건)`}</span>
            </header>
            ${bodyHtml}
          </section>`;
        }).join('');
        return;
      }

      mount.innerHTML = (viewMode === 'card' ? renderBentoCardsHtml(filtered) : renderLedgerTableHtml(filtered)) + archivedFootnoteHtml;
    }

    document.getElementById('board-filter-form').addEventListener('submit', e => { e.preventDefault(); applyAndRender(); });
    document.getElementById('f-year').addEventListener('change', applyAndRender);
    document.getElementById('f-status').addEventListener('change', applyAndRender);
    queryInput.addEventListener('input', applyAndRender);
    clearBtn?.addEventListener('click', () => {
      queryInput.value = '';
      queryInput.focus();
      applyAndRender();
    });

    document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => {
      viewMode = btn.dataset.view;
      try { localStorage.setItem('snu_notice_view_v28', viewMode); } catch {}
      document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      applyAndRender();
    }));

    applyAndRender();
  }

  async function downloadHwpx(notice) {
    try {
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
    currentRouteKind = 'detail';
    document.documentElement.dataset.route = currentRouteKind;
    applyHeroPhotoToDom();

    const rawNotice = (catalog.notices || []).find(item => item.id === id);
    if (!rawNotice) {
      main.innerHTML = `<div class="container portal-body"><div class="empty-box"><h1>공고를 찾을 수 없습니다</h1><p>목록에서 다시 선택해 주세요.</p><a class="btn btn-primary" href="#/">공모 게시판으로 이동</a></div></div>`;
      return;
    }
    M.ensureNoticeSchedules(rawNotice);
    const n = I.localizeNotice(rawNotice, lang);
    document.title = `${n.displayTitle || n.title} | 서울대학교 수리과학부`;

    const sched = M.getPrimarySchedule(n);
    const isRolling = Boolean(sched?.rolling || n.rolling || M.getStatus(n).key === 'rolling');
    const dday = (!isRolling && sched) ? M.getDdayBadge(sched.researcherEnd) : null;
    const icsData = isRolling ? null : M.buildIcsCalendar(n);
    const bodySource = n.bodyMarkdown || n.bodyText || '';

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
              <summary>이전 수정 이력: ${oldRev.revNumber}차 수정 (${esc(oldRev.date || '')}) · ${esc(oldRev.title || '내용 변경')}</summary>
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
      const displayLabel = att.label || att.filename;
      const metaText = `${att.filename}${sizeStr ? ` · ${sizeStr}` : ''}${att.revisionNote ? ` · ${att.revisionNote}` : ''}`;
      return `<li class="${rowClass}">
        <span class="attach-ext">${esc(att.format || 'FILE')}</span>
        <div class="attach-info">
          <div class="attach-name-row">
            <p class="attach-name truncate-1" title="${esc(displayLabel)}">${esc(displayLabel)}</p>
            ${tagHtml}
          </div>
          <p class="attach-size truncate-1" title="${esc(metaText)}">${esc(metaText)}</p>
        </div>
        ${href
          ? `<a class="btn btn-outline btn-sm" href="${esc(href)}" download>${icon('download')}<span>${mode === 'superseded' ? (isEn ? 'Old File' : '구버전 보기') : (isEn ? 'Download' : '다운로드')}</span></a>`
          : `<span style="font-size:var(--text-sm);color:var(--muted);">원격 저장소 파일</span>`}
      </li>`;
    };

    const researcherRangeText = isRolling
      ? esc(isEn ? 'Rolling / Year-round application' : (sched?.note || '연중 상시·수시 신청'))
      : (sched
        ? (sched.researcherStart
          ? `${esc(M.formatKst(sched.researcherStart, false))} ~<br>${esc(M.formatKst(sched.researcherEnd))}`
          : `~ ${esc(M.formatKst(sched.researcherEnd))}`)
        : '본문 신청기간 참조');

    const detailKickerParts = [
      `${n.year}${isEn ? '' : '년도 사업'}`,
      n.displayProgram || n.program,
      n.displayAgency || n.agency
    ].filter(Boolean);

    main.innerHTML = `
      <div class="container portal-body">
        <div class="detail-topbar">
          <nav class="breadcrumb" aria-label="현재 위치">
            <a href="${esc(lastListHash)}">${isEn ? '← Back to Calls' : '← 공모 목록'}</a>
            <span aria-hidden="true">/</span>
            <span>${n.year}${isEn ? '' : '년도 사업'}</span>
            <span aria-hidden="true">/</span>
            <span class="breadcrumb-current truncate-1" title="${esc(n.displayTitle || n.title)}">${esc(n.displayTitle || n.title)}</span>
          </nav>
          <div class="viewer-controls" role="toolbar" aria-label="공문 열람 도구">
            <button type="button" class="btn btn-subtle btn-sm" id="btn-font-toggle" title="공문 서체 전환">
              ${paperFont === 'serif' ? '서체: 바탕(명조)' : '서체: 본문 고딕'}
            </button>
            <button type="button" class="btn btn-subtle btn-sm" id="btn-size-toggle">
              ${paperSize === 'lg' ? '글자: 기본으로' : '글자: 크게'}
            </button>
            ${icsData ? `<button type="button" class="btn btn-outline btn-sm" id="btn-ics">${icon('calendar')}<span>${isEn ? 'Calendar (.ics)' : '일정 등록(.ics)'}</span></button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="btn-hwpx">${icon('download')}<span>HWPX 저장</span></button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-print">${icon('print')}<span>${isEn ? 'Print' : '인쇄'}</span></button>
            ${showAdminControls ? `<a class="btn btn-primary btn-sm" href="admin.html?edit=${encodeURIComponent(n.id)}">${icon('edit')}<span>${isEn ? 'Edit / Amend' : '공고 수정·정정'}</span></a>` : ''}
          </div>
        </div>

        <div class="portal-grid">
          <div class="workspace-region">
            <div class="detail-intro-surface">
              <header class="detail-head">
                <div class="detail-kicker">${esc([...new Set(detailKickerParts)].join(' · '))}</div>
                <h1 class="detail-title">${sortedRevs.length ? `<span class="title-rev-tag">${isEn ? `[Amended #${sortedRevs[0].revNumber}]` : `[수정공고 ${sortedRevs[0].revNumber}차]`}</span> ` : ''}${esc(n.displayFullTitle || n.fullTitle)}</h1>
              </header>

              <section class="spec-strip" aria-label="핵심 신청 일정 요약">
                <div class="spec-item">
                  <span class="spec-label">${isEn ? 'Status & Program Year' : '접수 상태 · 사업연도'}</span>
                  <span class="spec-value" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    ${statusBadge(n)}
                    ${dday && !dday.closed ? `<span class="dday${dday.urgent ? ' dday-urgent' : ''}">${esc(dday.text)}</span>` : ''}
                    ${sortedRevs.length ? `<span class="badge-revised">수정공고 ${sortedRevs[0].revNumber}차</span>` : ''}
                    <span style="font-size:var(--text-sm);color:var(--secondary);font-weight:650;">${n.year}${isEn ? '' : '년도'} · ${esc(n.displayRound || n.round)}</span>
                  </span>
                </div>
                <div class="spec-item">
                  <span class="spec-label">${isRolling ? (isEn ? 'Application Timing' : '신청·제출 시기') : (isEn ? 'Researcher Deadline' : '연구책임자 신청·제출 기한')}</span>
                  <span class="spec-value">${researcherRangeText}</span>
                </div>
                ${sched?.internalDocEnd ? `
                  <div class="spec-item spec-item-highlight">
                    <span class="spec-label">★ ${esc(sched.internalDocLabel || '사전 서류·공문 제출 기한')}</span>
                    <span class="spec-value">~ ${esc(M.formatKst(sched.internalDocEnd))}</span>
                  </div>
                ` : (isRolling ? `
                  <div class="spec-item">
                    <span class="spec-label">${isEn ? 'Administering Office' : '주관 부서 · 시행일'}</span>
                    <span class="spec-value">${esc(n.displayAgency || n.agency || '서울대학교')}${sched?.effectiveDate ? `<br><span style="font-size:var(--text-sm);color:var(--secondary);font-weight:650;">${esc(sched.effectiveDate.replace(/-/g, '.'))}. 시행</span>` : ''}</span>
                  </div>
                ` : `
                  <div class="spec-item">
                    <span class="spec-label">${isEn ? 'Institutional Approval' : '주관연구기관 검토·승인 마감'}</span>
                    <span class="spec-value">${sched?.institutionEnd ? `~ ${esc(M.formatKst(sched.institutionEnd))}` : '본문 참조'}</span>
                  </div>
                `)}
              </section>
            </div>

            ${revisionSection}

            ${englishSection}

            ${isEn
              ? `<details open style="border-top:1px solid var(--line);padding-top:16px;"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:750;color:var(--navy);margin-bottom:14px;">Original Korean University Official Notice (원문 공문 양식)</summary>${gongmunSheetHtml}</details>`
              : gongmunSheetHtml}

            <section class="attach-section" id="attach-section" aria-label="첨부파일 및 신청서식">
              <h2>${isEn ? 'Attachments & Application Forms' : '첨부파일 및 신청 요강·서식'}</h2>
              ${attachments.length ? `
                ${revisedAtts.length ? `
                  <div class="attach-group-label attach-group-revised">★ ${isEn ? 'Updated / Added Files (Use These)' : '수정·추가된 최신 첨부파일 (신청 시 이 파일을 사용하세요)'}</div>
                  <ul class="attach-items" style="margin-bottom:16px;">${revisedAtts.map(a => renderAttachmentRow(a, 'revised')).join('')}</ul>
                ` : ''}
                ${currentAtts.length ? `
                  ${revisedAtts.length || supersededAtts.length ? `<div class="attach-group-label">${isEn ? 'Original Valid Files' : '기존 유효 첨부파일'}</div>` : ''}
                  <ul class="attach-items">${currentAtts.map(a => renderAttachmentRow(a, 'current')).join('')}</ul>
                ` : ''}
                ${supersededAtts.length ? `
                  <details class="attach-superseded-box">
                    <summary>${isEn ? `Previous Version Files (${supersededAtts.length}) — Reference Only` : `변경 전 구버전 첨부파일 (${supersededAtts.length}건 · 참고용)`}</summary>
                    <p style="margin:6px 0 10px;font-size:var(--text-sm);color:var(--red);">※ 수정공고 반영 이전의 구버전 파일입니다. 실제 신청 시 위 <strong>[수정·최신]</strong> 파일을 사용해 주세요.</p>
                    <ul class="attach-items">${supersededAtts.map(a => renderAttachmentRow(a, 'superseded')).join('')}</ul>
                  </details>
                ` : ''}
              ` : `<p style="color:var(--muted);font-size:var(--text-body);margin:0;">등록된 별도 첨부파일이 없습니다.</p>`}
            </section>

            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-top:32px;">
              <a class="btn btn-outline" href="${esc(lastListHash)}">${isEn ? '← Back to List' : '← 공모 목록으로'}</a>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <a class="btn btn-outline" href="${esc(M.buildSealRequestMailto(n.title))}">${icon('mail')}<span>직인·공문 처리 요청 메일</span></a>
                <a class="btn btn-primary" href="https://www.iris.go.kr/" target="_blank" rel="noopener noreferrer"><span>IRIS 온라인 신청</span>${icon('external')}</a>
              </div>
            </div>
          </div>
          ${renderSidebar(n.title)}
        </div>
      </div>
    `;

    document.getElementById('btn-font-toggle')?.addEventListener('click', () => {
      paperFont = paperFont === 'serif' ? 'sans' : 'serif';
      try { localStorage.setItem('snu_gongmun_font', paperFont); } catch {}
      const sheet = document.getElementById('gongmun-sheet');
      if (sheet) sheet.dataset.font = paperFont;
      document.getElementById('btn-font-toggle').textContent = paperFont === 'serif' ? '서체: 바탕(명조)' : '서체: 본문 고딕';
    });

    document.getElementById('btn-size-toggle')?.addEventListener('click', () => {
      paperSize = paperSize === 'lg' ? 'md' : 'lg';
      try { localStorage.setItem('snu_gongmun_size', paperSize); } catch {}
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
    currentRouteKind = 'guide';
    document.documentElement.dataset.route = currentRouteKind;
    const initialPhoto = resolveActiveHeroPhoto();
    document.title = '신청·직인 절차 안내 | 서울대학교 수리과학부';
    main.innerHTML = `
      <section class="hero-wrap">
        <div class="container">
          <div class="hero-showcase" data-active-photo="${esc(initialPhoto)}">
            ${renderHeroPhotoStackHtml()}
            <div class="hero-topbar">
              <div class="hero-glass-tag"><span>서울대학교 수리과학부 연구지원 실무 가이드</span></div>
              ${renderHeroSceneBarHtml()}
            </div>
            <div class="hero-content">
              <div class="hero-copy">
                <h1 class="hero-title">연구과제 신청 및 사전 공문·직인 절차</h1>
                <p class="hero-desc">공고 확인부터 주관연구기관 확약서 직인 날인 요청, IRIS 최종 접수 및 접수번호 회신까지의 절차입니다.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div class="container portal-body">
        <div class="portal-grid">
          <div class="guide-editorial">
            <section class="guide-step">
              <span class="guide-step-num">STEP 01</span>
              <h2>과제별 두 가지 마감 기한 확인</h2>
              <p>기초연구사업 및 집단연구 공고는 사업 유형에 따라 <strong>연구책임자 IRIS 온라인 접수 마감</strong>과 <strong>학부·산학협력단 사전 서류(공문·확약서 직인) 요청 마감</strong>이 별도로 운영됩니다. 직인이 필요한 확약서는 산학협력단 날인 후 연구자가 직접 IRIS에 업로드해야 하므로 반드시 사전 기한을 먼저 확인해 주세요.</p>
            </section>

            <section class="guide-step">
              <span class="guide-step-num">STEP 02</span>
              <h2>주관연구기관 확약서 직인 및 공문 발송 요청</h2>
              <p>주관연구개발기관 지원확약서 직인 날인 또는 비전임 교원 과제 신청 공문이 필요한 경우 아래 서류를 갖추어 수리과학부 연구지원 담당자(<a href="mailto:songh2@snu.ac.kr" style="color:var(--navy);text-decoration:underline;">songh2@snu.ac.kr</a>)에게 사전 기한 내 요청해 주세요.</p>
              <ul>
                <li>과제 신청서 첫 페이지</li>
                <li>연구개발계획서 초안 또는 본안</li>
                <li>주관연구기관 지원확약서·과제참여 확약서 등 해당 서식</li>
              </ul>
              <a class="btn btn-outline btn-sm" href="${esc(M.buildSealRequestMailto())}">${icon('mail')}<span>직인·공문 처리 요청 메일 작성</span></a>
            </section>

            <section class="guide-step">
              <span class="guide-step-num">STEP 03</span>
              <h2>IRIS 온라인 신청</h2>
              <p>범부처통합연구지원시스템(IRIS)에서 주관연구개발기관을 <strong>서울대학교 산학협력단(119-82-03684)</strong>으로 선택하여 연구책임자 접수 마감 시각 전까지 최종 제출을 완료해 주세요.</p>
              <a class="btn btn-outline btn-sm" href="https://www.iris.go.kr/" target="_blank" rel="noopener noreferrer"><span>IRIS 바로가기</span>${icon('external')}</a>
            </section>

            <section class="guide-step">
              <span class="guide-step-num">STEP 04</span>
              <h2>접수 완료 후 접수번호 회신</h2>
              <p>주관연구기관 검토·승인 누락을 방지하기 위해 IRIS 제출 완료 즉시 <strong>접수번호, 사업명, 과제명</strong>을 <a href="mailto:songh2@snu.ac.kr" style="color:var(--navy);text-decoration:underline;">songh2@snu.ac.kr</a>로 알려주시기 바랍니다.</p>
              <a class="btn btn-primary btn-sm" href="${esc(M.buildReportMailto())}">${icon('mail')}<span>접수 완료 알림 메일 작성</span></a>
            </section>
          </div>
          ${renderSidebar()}
        </div>
      </div>
    `;
    bindHeroSceneControls();
    applyHeroPhotoToDom();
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
    } else if (path.startsWith('/guide')) {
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

    syncHeroCycleTimer();
    if (!preserveScroll) window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', () => route(false));
  route(true);
  void syncFromServerIfAvailable();
})();
