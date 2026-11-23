import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

await import(join(rootDir, 'dist/assets/gongmun-engine.js'));
await import(join(rootDir, 'dist/assets/model.js'));

const G = globalThis.GongmunEngine;
const M = globalThis.ResearchNoticesModel;
const { parse } = await import('kordoc');

const SEED_SPECS = [
  {
    id: '2027-leader-r1',
    order: 1,
    pdf: '2027-leader-r1.pdf',
    pdfLabel: '[공문] 2027년도 기초연구사업 1차 신규과제 공모 안내(리더연구).pdf',
    zipLabel: '1. 2027년도 기초연구사업 1차 신규과제 공모 안내(리더연구).zip',
    zipHref: 'files/2027/2027-leader-r1/attachments/fafd9b810a9f91357c776a8b.zip',
    zipSize: 24841445,
    pinned: true,
    postedAt: '2026-11-20T09:00:00+09:00'
  },
  {
    id: '2027-early-career-r1',
    order: 2,
    pdf: '2027-early-career-r1.pdf',
    pdfLabel: '[공문] 2027년도 개인기초연구사업 1차 신규과제 공모 안내(신진연구 유형B, 유형A).pdf',
    zipLabel: '2. 2027년도 개인기초연구사업 1차 신규과제 공모 안내(신진연구 유형B, 유형A).zip',
    zipHref: 'files/2027/2027-early-career-r1/attachments/a17baa23db2d85f1072404b3.zip',
    zipSize: 25259311,
    pinned: true,
    postedAt: '2026-11-20T09:05:00+09:00'
  },
  {
    id: '2027-deep-focus-r1',
    order: 3,
    pdf: '2027-deep-focus-r1.pdf',
    pdfLabel: '[공문] 2027년도 개인기초연구사업 1차 신규과제 공모 안내(한우물파기 기초연구).pdf',
    zipLabel: '3. 2027년도 개인기초연구사업 1차 신규과제 공모 안내(한우물파기 기초연구).zip',
    zipHref: 'files/2027/2027-deep-focus-r1/attachments/3fd2634527b7c53c23a82e32.zip',
    zipSize: 24431488,
    pinned: false,
    postedAt: '2026-11-20T09:10:00+09:00'
  },
  {
    id: '2027-core-r1',
    order: 4,
    pdf: '2027-core-r1.pdf',
    pdfLabel: '[공문] 2027년도 기초연구사업 1차 신규과제 공모 안내(핵심연구 유형C~A, 도약형).pdf',
    zipLabel: '4. 2027년도 기초연구사업 1차 신규과제 공모 안내(핵심연구 유형C~A, 도약형).zip',
    zipHref: 'files/2027/2027-core-r1/attachments/417de09c6fa0f10834b69a73.zip',
    zipSize: 23442381,
    pinned: false,
    postedAt: '2026-11-20T09:15:00+09:00'
  }
];

const DEPT_ENGLISH_NOTE =
  'Apply online through IRIS. If an official university letter or institutional seal is required, send the first page of the application, the research plan, and required pledge forms to the department office (songh2@snu.ac.kr). Check the Korean official notice for internal submission deadlines, which may be earlier than the researcher IRIS deadline.';

async function main() {
  const notices = [];

  for (const spec of SEED_SPECS) {
    const pdfPath = join(rootDir, 'tests/fixtures', spec.pdf);
    const bytes = await readFile(pdfPath);
    const parsed = await parse(bytes, { images: false, ocr: false, htmlCellLinks: true });
    if (!parsed.success) throw new Error(`Failed to parse ${spec.pdf}: ${parsed.error}`);

    const gm = G.extractGongmunFromKordoc(parsed, {
      includeLeadOrder: true,
      includeAttachmentsList: true,
      stripApprovalFooter: true,
      redactPersonalContacts: true
    });

    const inf = gm.inferred;
    const nrfEn = G.matchOfficialNrfEnglish(inf);
    const sourceHash = createHash('sha256').update(bytes).digest('hex');
    const pdfRelHref = `files/${inf.year}/${spec.id}/attachments/${sourceHash.slice(0, 24)}.pdf`;
    const pdfDest = join(rootDir, 'dist', pdfRelHref);
    await mkdir(dirname(pdfDest), { recursive: true });
    await copyFile(pdfPath, pdfDest);

    notices.push({
      id: spec.id,
      year: inf.year,
      order: spec.order,
      pinned: spec.pinned,
      family: inf.family,
      title: inf.title,
      fullTitle: inf.fullTitle,
      program: inf.program,
      round: inf.round,
      callRound: inf.callRound,
      agency: inf.agency,
      via: inf.via,
      types: inf.types,
      contentStatus: 'verified',
      postedAt: spec.postedAt,
      updatedAt: '2026-11-21T00:00:00.000Z',
      docHeader: gm.docHeader,
      schedules: inf.schedules,
      summary: `${inf.year}년도 ${inf.program} ${inf.round}(${inf.title}) 공모 안내 공문입니다.`,
      sourceReference: `${gm.docHeader.execNumber || '자연과학대학 시행 공문'} · kordoc 4.25.2 공문 원형 변환`,
      attachments: [
        {
          label: spec.pdfLabel,
          filename: spec.pdfLabel,
          format: 'PDF',
          href: pdfRelHref,
          available: true,
          size: bytes.length
        },
        {
          label: spec.zipLabel,
          filename: spec.zipLabel,
          format: 'ZIP',
          href: spec.zipHref,
          available: true,
          size: spec.zipSize
        }
      ],
      bodyImages: [],
      legacyBodyImages: [
        { href: `files/${inf.year}/${spec.id}/body-01.jpg`, alt: `${inf.title}: 사업내용부터 문의처까지의 공문 본문` }
      ],
      bodyMarkdown: gm.gongmunBody,
      bodyText: gm.gongmunBody,
      extraction: {
        engine: 'kordoc',
        version: '4.25.2',
        format: 'gongmun-v2',
        sourceHash
      },
      ...(nrfEn ? {
        english: {
          title: nrfEn.title,
          summary: nrfEn.summary,
          officialBodyMarkdown: nrfEn.officialBodyMarkdown,
          source: nrfEn.source,
          bodyText: DEPT_ENGLISH_NOTE
        }
      } : {})
    });
  }

  const catalog = {
    meta: {
      title: '연구과제 공모 안내',
      organization: '서울대학교 수리과학부',
      contact: 'songh2@snu.ac.kr',
      repository: 'snumath1946/research-notices',
      reviewedAt: '2026-11-21',
      draft: false,
      schemaVersion: 3
    },
    notices
  };

  await mkdir(join(rootDir, 'dist/data'), { recursive: true });
  await mkdir(join(rootDir, 'storage'), { recursive: true });

  await writeFile(join(rootDir, 'dist/data/notices.js'), M.catalogScript(catalog), 'utf8');
  await writeFile(join(rootDir, 'storage/catalog.json'), JSON.stringify(catalog, null, 2), 'utf8');
  console.log(`Seeded ${notices.length} notices into dist/data/notices.js and storage/catalog.json`);
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
