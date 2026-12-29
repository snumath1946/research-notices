/*
 * ResearchNoticesModel — 공고 상태 판정, 일정 자동 보강, D-Day 계산, 통합 검색·필터링, KST 포맷, ICS 캘린더 생성, 메일 작성
 */
(function (root) {
  'use strict';

  const STATES = {
    unverified: { key: 'unverified', label: '일정 확인 중', en: 'Dates Pending' },
    open: { key: 'open', label: '접수 중', en: 'Open' },
    rolling: { key: 'rolling', label: '상시 신청', en: 'Rolling Open' },
    upcoming: { key: 'upcoming', label: '접수 예정', en: 'Upcoming' },
    closed: { key: 'closed', label: '접수 마감', en: 'Closed' }
  };

  const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/;

  function normalize(value) {
    return String(value || '').normalize('NFKC').toLowerCase().replace(/<[^>]+>/g, ' ').replace(/\s+/g, '');
  }

  function normalizeNoticeYear(notice) {
    if (!notice || typeof notice !== 'object') return;
    const titleStr = String(notice.fullTitle || notice.title || '')
      .replace(/^\[[^\]]+\]\s*/, '')
      .replace(/^(?:수신자?\s*참조\s*)+/, '')
      .trim();
    const m = titleStr.match(/^(20\d{2})\s*년(?:도)?(?:\s|$|[가-힣A-Za-z(「『])/);
    if (m) {
      const parsedYear = Number(m[1]);
      if (Number.isFinite(parsedYear) && parsedYear >= 2020 && parsedYear <= 2100) {
        notice.year = parsedYear;
      }
    }
  }

  function ensureNoticeSchedules(notice) {
    if (!notice || typeof notice !== 'object') return [];
    normalizeNoticeYear(notice);
    if (Array.isArray(notice.schedules) && notice.schedules.length > 0) {
      return notice.schedules;
    }
    const body = notice.bodyMarkdown || notice.bodyText || '';
    if (body && root.GongmunEngine && typeof root.GongmunEngine.extractSchedulesFromText === 'function') {
      const extracted = root.GongmunEngine.extractSchedulesFromText(body, notice.title || '신규과제');
      if (Array.isArray(extracted) && extracted.length > 0) {
        notice.schedules = extracted;
        return extracted;
      }
    }
    if (notice.rolling === true || notice.scheduleType === 'rolling') {
      notice.schedules = [{
        label: notice.title || '상시 사업',
        rolling: true,
        note: notice.rollingNote || '연중 상시·수시 신청'
      }];
      return notice.schedules;
    }
    return notice.schedules || [];
  }

  function scheduleState(schedule, now = new Date()) {
    if (!schedule) return STATES.unverified;
    if (schedule.rolling === true || schedule.type === 'rolling') {
      return STATES.rolling;
    }
    if (!ISO_RE.test(schedule.researcherEnd || '')) {
      return STATES.unverified;
    }
    const end = Date.parse(schedule.researcherEnd);
    if (!Number.isFinite(end)) return STATES.unverified;

    const hasStart = ISO_RE.test(schedule.researcherStart || '');
    if (hasStart) {
      const start = Date.parse(schedule.researcherStart);
      if (!Number.isFinite(start) || start > end) return STATES.unverified;
      if (+now < start) return STATES.upcoming;
    }
    return +now <= end ? STATES.open : STATES.closed;
  }

  function getStatus(notice, now = new Date()) {
    const schedules = ensureNoticeSchedules(notice);
    if (notice && (notice.rolling === true || notice.scheduleType === 'rolling') && !schedules.some(s => ISO_RE.test(s?.researcherEnd || ''))) {
      return STATES.rolling;
    }
    if (!schedules.length || !Number.isFinite(+now)) return STATES.unverified;
    const keys = schedules.map(s => scheduleState(s, now).key);
    if (keys.includes('open')) return STATES.open;
    if (keys.includes('rolling')) return STATES.rolling;
    if (keys.includes('upcoming')) return STATES.upcoming;
    if (keys.includes('unverified')) return STATES.unverified;
    return STATES.closed;
  }

  function isNoticeActive(notice, now = new Date()) {
    return getStatus(notice, now).key !== 'closed';
  }

  function getPrimarySchedule(notice) {
    const schedules = ensureNoticeSchedules(notice);
    return schedules[0] || null;
  }

  function getDdayBadge(isoString, now = new Date()) {
    if (!isoString || !Number.isFinite(Date.parse(isoString))) return null;
    const targetMs = Date.parse(isoString);
    const diffMs = targetMs - +now;
    if (diffMs < 0) return { text: '마감', urgent: false, closed: true };
    const kstDate = ms => new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date(ms));
    const d0 = Date.parse(kstDate(+now) + 'T00:00:00Z');
    const d1 = Date.parse(kstDate(targetMs) + 'T00:00:00Z');
    const days = Math.round((d1 - d0) / 86400000);
    if (days === 0) return { text: 'D-Day', urgent: true, closed: false };
    return { text: `D-${days}`, urgent: days <= 5, closed: false };
  }

  function filterNotices(notices, options = {}, now = new Date()) {
    const terms = String(options.query || '').trim().split(/\s+/).filter(Boolean).map(normalize);
    const statusFilter = options.status || 'all';

    return (notices || [])
      .filter(n => {
        ensureNoticeSchedules(n);
        const stKey = getStatus(n, now).key;

        if (statusFilter === 'active') {
          if (stKey === 'closed') return false;
        } else if (statusFilter && statusFilter !== 'all') {
          if (statusFilter === 'internal-doc') {
            const hasInternal = (n.schedules || []).some(s => s.internalDocEnd && Date.parse(s.internalDocEnd) >= +now);
            if (!hasInternal || stKey === 'closed') return false;
          } else if (stKey !== statusFilter) {
            return false;
          }
        }

        if (options.year && options.year !== 'all' && String(n.year) !== String(options.year)) return false;
        if (options.family && options.family !== 'all' && n.family !== options.family) return false;

        if (!terms.length) return true;
        const revisionText = (n.revisions || []).map(r => [
          r.title, r.summary, r.execNumber, r.revisionGongmunBody,
          ...(r.changes || []).map(c => `${c.field} ${c.before} ${c.after}`)
        ].join(' ')).join(' ');
        const haystack = normalize([
          n.title, n.fullTitle, n.program, n.family, n.agency, n.via,
          n.docHeader?.relatedDoc, n.docHeader?.execNumber,
          ...(n.types || []),
          ...(n.schedules || []).map(s => s.note || ''),
          n.bodyMarkdown || n.bodyText || '',
          revisionText
        ].join(' '));
        return terms.every(t => haystack.includes(t));
      })
      .sort((a, b) => {
        const aSt = getStatus(a, now).key;
        const bSt = getStatus(b, now).key;
        const rank = k => (k === 'open' ? 0 : k === 'rolling' ? 1 : k === 'upcoming' ? 2 : k === 'unverified' ? 3 : 4);
        if (rank(aSt) !== rank(bSt)) return rank(aSt) - rank(bSt);
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        return (b.year - a.year) || ((a.order || 999) - (b.order || 999)) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      });
  }

  function getYears(notices) {
    (notices || []).forEach(normalizeNoticeYear);
    return [...new Set((notices || []).map(n => Number(n.year)).filter(Boolean))].sort((a, b) => b - a);
  }

  function getAttachmentHref(attachment) {
    if (!attachment?.available || typeof attachment.href !== 'string') return null;
    const href = attachment.href.trim();
    if (/[\\\u0000-\u001f\u007f]/.test(href)) return null;
    if (href.startsWith('https://') || href.startsWith('http://')) {
      try {
        const u = new URL(href);
        return u.username || u.password ? null : u.href;
      } catch {
        return null;
      }
    }
    if (href.startsWith('/api/files/') || href.startsWith('files/')) {
      if (href.split('/').some(seg => seg === '..' || seg === '.')) return null;
      return href;
    }
    return null;
  }

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }

  function formatKst(value, includeYear = true) {
    if (!value || !Number.isFinite(Date.parse(value))) return '원문 확인 필요';
    const d = new Date(value);
    const parts = new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric', month: '2-digit', day: '2-digit',
      weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(d);
    const get = k => parts.find(p => p.type === k)?.value || '';
    const datePart = includeYear ? `${get('year')}. ${get('month')}. ${get('day')}.(${get('weekday')})` : `${get('month')}. ${get('day')}.(${get('weekday')})`;
    return `${datePart} ${get('hour')}:${get('minute')}`;
  }

  function formatShortKst(value) {
    if (!value || !Number.isFinite(Date.parse(value))) return '-';
    const d = new Date(value);
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(d);
    const get = k => parts.find(p => p.type === k)?.value || '';
    return `${get('year')}.${get('month')}.${get('day')} ${get('hour')}:${get('minute')}`;
  }

  function buildReportMailto(program = '', contact = 'songh2@snu.ac.kr') {
    const subject = `[연구과제 접수 현황] ${program || '신규과제'}`;
    const body = [
      '수리과학부 연구지원 담당자님께,',
      '',
      '연구과제 온라인 접수를 완료하여 아래와 같이 접수 정보를 공유합니다.',
      '',
      `- 접수번호: `,
      `- 사업명: ${program || ''}`,
      `- 과제명(국문): `,
      `- 연구책임자: `,
      ''
    ].join('\r\n');
    return `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function buildSealRequestMailto(program = '', contact = 'songh2@snu.ac.kr') {
    const subject = `[공문·직인 날인 요청] ${program || '연구과제 신청'}`;
    const body = [
      '수리과학부 연구지원 담당자님께,',
      '',
      '아래 연구과제 신청을 위한 주관연구기관 확약서 직인 날인(및 공문 발송)을 요청드립니다.',
      '',
      `- 지원 사업명: ${program || ''}`,
      `- 연구책임자: `,
      `- 첨부 서류: 1) 과제 신청서 첫 페이지  2) 연구계획서  3) 확약서 등 해당 서류`,
      ''
    ].join('\r\n');
    return `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function buildIcsCalendar(notice) {
    const s = getPrimarySchedule(notice);
    if (!s || !s.researcherEnd) return null;
    const toUtcStamp = iso => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const nowStamp = toUtcStamp(new Date().toISOString());
    const events = [];
    const escIcs = str => String(str || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, '\\$&');

    if (s.internalDocEnd && Number.isFinite(Date.parse(s.internalDocEnd))) {
      const endMs = Date.parse(s.internalDocEnd);
      const startMs = endMs - 3600000;
      events.push([
        'BEGIN:VEVENT',
        `UID:${notice.id}-internal@snu-math-notices`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${toUtcStamp(new Date(startMs).toISOString())}`,
        `DTEND:${toUtcStamp(new Date(endMs).toISOString())}`,
        `SUMMARY:${escIcs(`[사전서류 마감] ${notice.title} (${s.internalDocLabel || '공문·직인 제출'})`)}`,
        `DESCRIPTION:${escIcs(`${notice.fullTitle}\n사전 공문·직인 서류 제출 마감입니다.`)}`,
        'END:VEVENT'
      ].join('\r\n'));
    }

    if (Number.isFinite(Date.parse(s.researcherEnd))) {
      const endMs = Date.parse(s.researcherEnd);
      const startMs = endMs - 3600000;
      events.push([
        'BEGIN:VEVENT',
        `UID:${notice.id}-iris@snu-math-notices`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${toUtcStamp(new Date(startMs).toISOString())}`,
        `DTEND:${toUtcStamp(new Date(endMs).toISOString())}`,
        `SUMMARY:${escIcs(`[IRIS 접수마감] ${notice.year} ${notice.title}`)}`,
        `DESCRIPTION:${escIcs(`${notice.fullTitle}\n연구책임자 IRIS 온라인 접수 마감 시각입니다.\nhttps://www.iris.go.kr`)}`,
        'END:VEVENT'
      ].join('\r\n'));
    }

    if (!events.length) return null;
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SNU Department of Mathematical Sciences//Research Notices//KO',
      'CALSCALE:GREGORIAN',
      ...events,
      'END:VCALENDAR'
    ].join('\r\n');
  }

  function catalogScript(data) {
    const clean = JSON.stringify(data, null, 2).replace(/<\//g, '<\\/');
    return `/* 공고 데이터: 관리자/글쓰기 화면 또는 서버에서 갱신됩니다. 과거 연도와 ID를 보존하세요. */\n(function(root) {\nconst data = /* CATALOG_JSON_START */\n${clean}\n/* CATALOG_JSON_END */;\nif (typeof module !== "undefined" && module.exports) module.exports = data; else root.ResearchNoticesData = data;\n})(typeof window !== "undefined" ? window : globalThis);\n`;
  }

  function parseCatalogScript(scriptText) {
    const m = String(scriptText || '').match(/\/\*\s*CATALOG_JSON_START\s*\*\/([\s\S]*?)\/\*\s*CATALOG_JSON_END\s*\*\//);
    if (!m) throw new Error('notices.js 데이터 형식을 인식하지 못했습니다.');
    return JSON.parse(m[1]);
  }

  const api = {
    STATES,
    ensureNoticeSchedules,
    scheduleState,
    getStatus,
    isNoticeActive,
    getPrimarySchedule,
    getDdayBadge,
    filterNotices,
    getYears,
    getAttachmentHref,
    formatBytes,
    formatKst,
    formatShortKst,
    buildReportMailto,
    buildSealRequestMailto,
    buildIcsCalendar,
    catalogScript,
    parseCatalogScript
  };

  root.ResearchNoticesModel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
