import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const defaultRootDir = resolve(__dirname, '..');

const DEFAULT_REPO_SLUG = 'snumath1946/research-notices';
const DEFAULT_BRANCH = 'main';

function buildGithubRemote(slug) {
  const clean = String(slug || DEFAULT_REPO_SLUG).replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '');
  return ['https:', '', 'github.com', `${clean}.git`].join('/');
}

async function git(cwd, args) {
  const { stdout, stderr } = await execFileAsync('git', args, {
    cwd,
    env: {
      ...process.env,
      PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || '/usr/bin:/bin'}`
    },
    maxBuffer: 10 * 1024 * 1024
  });
  return { stdout: stdout.trim(), stderr: stderr.trim() };
}

async function syncCatalogAndReadSlug(rootDir) {
  const storageCatalog = join(rootDir, 'storage/catalog.json');
  const distNotices = join(rootDir, 'dist/data/notices.js');
  let slug = DEFAULT_REPO_SLUG;

  if (existsSync(storageCatalog)) {
    await import(join(rootDir, 'dist/assets/model.js'));
    const M = globalThis.ResearchNoticesModel;
    const catalog = JSON.parse(await readFile(storageCatalog, 'utf8'));
    if (catalog?.meta?.repository) slug = catalog.meta.repository;
    const nextScript = M.catalogScript(catalog);
    const currentScript = existsSync(distNotices) ? await readFile(distNotices, 'utf8') : '';
    if (currentScript !== nextScript) {
      await writeFile(distNotices, nextScript, 'utf8');
    }
  }
  return slug;
}

async function ensureGitAuthorConfigured(rootDir) {
  const name = await git(rootDir, ['config', '--get', 'user.name']).then(r => r.stdout).catch(() => '');
  const email = await git(rootDir, ['config', '--get', 'user.email']).then(r => r.stdout).catch(() => '');
  if (!name) {
    await git(rootDir, ['config', 'user.name', 'SNU Math Research Support']);
  }
  if (!email) {
    await git(rootDir, ['config', 'user.email', 'songh2@snu.ac.kr']);
  }
}

function buildAutoCommitMessage(statusLines) {
  const now = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  }).format(new Date());

  const touchedNotices = statusLines.some(l => l.includes('dist/data/notices.js'));
  const attachCount = statusLines.filter(l => l.includes('dist/files/')).length;
  const lockChanged = statusLines.some(l => l.includes('dist/data/admin-lock.js'));

  if (touchedNotices && attachCount > 0) {
    return `공모 안내 및 첨부파일 ${attachCount}건 업데이트 (${now} KST)`;
  }
  if (touchedNotices) {
    return `연구과제 공모 안내 게시판 업데이트 (${now} KST)`;
  }
  if (lockChanged) {
    return `관리자 접근 보호 설정 업데이트 (${now} KST)`;
  }
  return `웹 포털 업데이트 (${now} KST)`;
}

export async function runGitSync({
  rootDir = defaultRootDir,
  remoteUrl = process.env.GIT_REMOTE_URL || '',
  branch = process.env.GIT_BRANCH || DEFAULT_BRANCH,
  message = '',
  forcePush = false,
  skipPush = false
} = {}) {
  const repoSlug = await syncCatalogAndReadSlug(rootDir);
  const targetRemote = remoteUrl || buildGithubRemote(repoSlug);

  let initialized = false;
  if (!existsSync(join(rootDir, '.git'))) {
    await git(rootDir, ['init', '-b', branch]);
    initialized = true;
  }

  await ensureGitAuthorConfigured(rootDir);

  const currentBranch = await git(rootDir, ['symbolic-ref', '--short', 'HEAD']).then(r => r.stdout).catch(() => branch);
  if (currentBranch !== branch) {
    await git(rootDir, ['checkout', '-B', branch]);
  }

  const existingRemote = await git(rootDir, ['remote', 'get-url', 'origin']).then(r => r.stdout).catch(() => '');
  if (!existingRemote && targetRemote) {
    await git(rootDir, ['remote', 'add', 'origin', targetRemote]);
  } else if (remoteUrl && existingRemote !== remoteUrl) {
    await git(rootDir, ['remote', 'set-url', 'origin', remoteUrl]);
  }
  const activeRemote = await git(rootDir, ['remote', 'get-url', 'origin']).then(r => r.stdout).catch(() => targetRemote);

  await git(rootDir, ['add', '-A']);
  const statusOut = (await git(rootDir, ['status', '--porcelain'])).stdout;
  const statusLines = statusOut ? statusOut.split('\n').filter(Boolean) : [];

  let committed = false;
  let commitMessage = String(message || '').trim();
  if (statusLines.length > 0) {
    if (!commitMessage) {
      commitMessage = buildAutoCommitMessage(statusLines);
    }
    await git(rootDir, ['commit', '-m', commitMessage]);
    committed = true;
  }

  const headSha = await git(rootDir, ['rev-parse', '--short', 'HEAD']).then(r => r.stdout).catch(() => '');
  if (!headSha) {
    return {
      ok: true,
      initialized,
      committed: false,
      pushed: false,
      commitSha: '',
      commitMessage: '',
      remoteUrl: activeRemote,
      branch,
      changedCount: 0,
      summary: '커밋할 파일이 아직 없습니다.'
    };
  }

  if (skipPush) {
    return {
      ok: true,
      initialized,
      committed,
      pushed: false,
      commitSha: headSha,
      commitMessage,
      remoteUrl: activeRemote,
      branch,
      changedCount: statusLines.length,
      summary: committed
        ? `로컬 Git 커밋 완료 (${headSha}): ${commitMessage}`
        : `변경사항 없음 (최신 커밋 ${headSha})`
    };
  }

  const pushArgs = ['push', '-u', 'origin', branch];
  if (forcePush) pushArgs.push('--force');

  try {
    await git(rootDir, pushArgs);
  } catch (pushErr) {
    const errText = `${pushErr?.stderr || ''} ${pushErr?.message || ''}`;
    if (!forcePush && /fetch first|non-fast-forward|rejected/i.test(errText)) {
      try {
        await git(rootDir, ['pull', '--rebase', 'origin', branch]);
        await git(rootDir, ['push', '-u', 'origin', branch]);
      } catch {
        await git(rootDir, ['rebase', '--abort']).catch(() => {});
        throw new Error(
          '원격 GitHub 저장소에 다른 이력이 있어 자동 병합이 중단되었습니다. 기존 저장소를 새 웹사이트로 처음 교체할 때는 [기존 원격 이력 덮어쓰기(최초 교체 시)]를 켜거나 `npm run push:force`를 1회 실행해 주세요.'
        );
      }
    } else if (/Authentication failed|could not read Username|Permission denied|403/i.test(errText)) {
      throw new Error(
        'GitHub 로그인 인증이 필요합니다. 터미널에서 `gh auth login`을 실행하거나, macOS 키체인에 GitHub Personal Access Token을 1회 등록해 주세요.'
      );
    } else {
      throw new Error(`GitHub 푸시 실패: ${(pushErr?.stderr || pushErr?.message || '원격 연결을 확인해 주세요.').trim()}`);
    }
  }

  return {
    ok: true,
    initialized,
    committed,
    pushed: true,
    commitSha: headSha,
    commitMessage: commitMessage || '(기존 커밋 푸시)',
    remoteUrl: activeRemote,
    branch,
    changedCount: statusLines.length,
    summary: committed
      ? `GitHub 푸시 완료 (${headSha}) · "${commitMessage}" — 약 1분 내 GitHub Pages에 자동 반영됩니다.`
      : `로컬 변경분 없음 · 최신 커밋(${headSha})이 GitHub(${branch})와 동기화되었습니다.`
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const forcePush = args.includes('--force');
  const skipPush = args.includes('--no-push');
  const msgIdx = args.indexOf('-m');
  const customMsg = msgIdx >= 0 ? (args[msgIdx + 1] || '') : args.filter(a => !a.startsWith('-')).join(' ');

  runGitSync({ message: customMsg, forcePush, skipPush })
    .then(res => {
      console.log(`\n[성공] ${res.summary}`);
      console.log(` - 원격 저장소: ${res.remoteUrl} (${res.branch})\n`);
    })
    .catch(err => {
      console.error(`\n[오류] ${err?.message || err}\n`);
      process.exitCode = 1;
    });
}
