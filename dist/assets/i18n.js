/*
 * ResearchNoticesI18n — 한국어 / 영어 이중언어 인터페이스 지원
 */
(function (root) {
  'use strict';

  const FAMILY_EN = {
    '리더연구': 'Leader Grants',
    '신진연구': 'Young Scientist Grants',
    '한우물파기': 'Hanwoomul-Phagi',
    '핵심연구': 'Core Research Grants',
    '기초연구실': 'Basic Research Laboratory (BRL)',
    '대형과제 유치지원': 'Large-Scale Grant Support',
    '대학원생 자율연구': 'Graduate Convergence Research'
  };

  const PROGRAM_EN = {
    '기초연구사업': 'Basic Research Program',
    '기초연구사업(집단연구)': 'Basic Research Program (Group)',
    '개인기초연구사업': 'Individual Basic Research Program',
    '집단연구사업': 'Group Research Program',
    '교내 연구지원사업': 'SNU Internal Research Support',
    'BK21 대학원혁신사업': 'BK21 Graduate Innovation Program'
  };

  function getLang(search = '') {
    const p = new URLSearchParams(search);
    return p.get('lang') === 'en' ? 'en' : 'ko';
  }

  function toggleLangUrl(href, nextLang) {
    const u = new URL(href, 'http://localhost');
    if (nextLang === 'en') u.searchParams.set('lang', 'en');
    else u.searchParams.delete('lang');
    return (u.search ? u.search : '?').replace(/^\?$/, location.pathname) + u.hash;
  }

  function localizeNotice(n, lang) {
    if (lang !== 'en') return n;
    const roundMatch = String(n.round || '').match(/([1-9])\s*차/);
    const isRollingRound = /상시|수시/.test(String(n.round || '')) || Boolean(n.rolling);
    const agencyEnMap = {
      '한국연구재단': 'National Research Foundation of Korea (NRF)',
      '서울대학교 연구정책과': 'SNU Office of Research Policy',
      '서울대학교 대학원혁신사업단': 'SNU BK21 Graduate Innovation Office',
      '서울대학교 산학협력단': 'SNU R&DB Foundation'
    };
    return {
      ...n,
      displayTitle: n.english?.title || FAMILY_EN[n.family] || n.title,
      displayFullTitle: n.english?.title
        ? `${n.year} ${PROGRAM_EN[n.program] || n.program} — ${n.english.title}${roundMatch ? ` (Round ${roundMatch[1]})` : ''}`
        : n.fullTitle,
      displayFamily: FAMILY_EN[n.family] || n.family,
      displayRound: isRollingRound ? 'Rolling Application' : (roundMatch ? `Round ${roundMatch[1]} Call` : n.round),
      displayProgram: PROGRAM_EN[n.program] || n.program,
      displayAgency: agencyEnMap[n.agency] || n.agency,
      displayVia: 'SNU R&DB Foundation · College of Natural Sciences'
    };
  }

  const api = { FAMILY_EN, PROGRAM_EN, getLang, toggleLangUrl, localizeNotice };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ResearchNoticesI18n = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
