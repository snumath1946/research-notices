import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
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

function baseGitEnv(extraEnv = {}) {
  return {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || '/usr/bin:/bin'}`,
    ...extraEnv
  };
}

async function git(cwd, args, extraEnv = {}) {
  const { stdout: out, stderr: err } = await execFileAsync('git', args, {
    cwd,
    env: baseGitEnv(extraEnv),
    maxBuffer: 20 * 1024 * 1024
  });
  return { stdout: out.trim(), stderr: err.trim() };
}

function runGitCredentialAction(cwd, action, payloadText) {
  return new Promise((resolveDone, rejectDone) => {
    const child = spawn('git', ['credential', action], {
      cwd,
      env: baseGitEnv(),
      stdio: ['pipe', 'ignore', 'pipe']
    });
    let errBuf = '';
    child.stderr.on('data', d => { errBuf += d.toString('utf8'); });
    child.on('error', rejectDone);
    child.on('close', code => {
      if (code === 0) resolveDone();
      else rejectDone(new Error(errBuf.trim() || `git credential ${action} exited with ${code}`));
    });
    child.stdin.write(payloadText);
    child.stdin.end();
  });
}

async function saveCredentialsToMacKeychain(cwd, username, token) {
  await runGitCredentialAction(cwd, 'reject', 'protocol=https\nhost=github.com\n\n').catch(() => {});
  await runGitCredentialAction(
    cwd,
    'approve',
    `protocol=https\nhost=github.com\nusername=${username}\npassword=${token}\n\n`
  );
}

async function pushWithExplicitCredentials(cwd, pushArgs, username, token) {
  const askpassDir = await mkdtemp(join(tmpdir(), 'snu-askpass-'));
  const askpassScript = join(askpassDir, 'askpass.sh');
  const scriptBody = [
    '#!/bin/sh',
    'case "$1" in',
    '  *Username*|*username*) printf "%s\\n" "$SNU_GIT_USER" ;;',
    '  *) printf "%s\\n" "$SNU_GIT_TOKEN" ;;',
    'esac',
    ''
  ].join('\n');

  await writeFile(askpassScript, scriptBody, 'utf8');
  await chmod(askpassScript, 0o700);

  try {
    await git(
      cwd,
      ['-c', 'credential.helper=', ...pushArgs],
      {
        GIT_ASKPASS: askpassScript,
        SSH_ASKPASS: askpassScript,
        DISPLAY: '1',
        SNU_GIT_USER: username,
        SNU_GIT_TOKEN: token
      }
    );
  } finally {
    await rm(askpassDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function promptGithubCredentialsInteractive(defaultUser = 'snumath1946') {
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    console.log('\n============================================================');
    console.log(' GitHub 첫 배포 인증 등록 (1회만 입력하면 Mac 키체인에 저장됩니다)');
    console.log('============================================================');
    const userAns = (await rl.question(`1) GitHub 아이디 입력 [그냥 엔터 누르면 ${defaultUser}]: `)).trim();
    const username = userAns || defaultUser;
    const tokenAns = (await rl.question('2) 발급받은 GitHub 토큰(github_pat_... 또는 ghp_...) 붙여넣기 후 엔터: ')).trim();
    if (!tokenAns) {
      throw new Error('토큰이 입력되지 않았습니다. GitHub에서 발급한 github_pat_... 코드를 복사해 붙여넣어 주세요.');
    }
    return { username, token: tokenAns };
  } finally {
    rl.close();
  }
}

async function loadModelModules(rootDir) {
  const gmPath = join(rootDir, 'dist/assets/gongmun-engine.js');
  const modelPath = join(rootDir, 'dist/assets/model.js');
  if (existsSync(gmPath)) await import(gmPath);
  await import(modelPath);
  return {
    G: globalThis.GongmunEngine || null,
    M: globalThis.ResearchNoticesModel
  };
}

function hydrateNoticeRecord(notice, G) {
  if (!notice || typeof notice !== 'object') return notice;
  const clone = structuredClone(notice);
  if ((!clone.schedules || !clone.schedules.length) && G && typeof G.extractSchedulesFromText === 'function') {
    const extracted = G.extractSchedulesFromText(clone.bodyMarkdown || clone.bodyText || '', clone.title || '신규과제');
    if (Array.isArray(extracted) && extracted.length) {
      clone.schedules = extracted;
    }
  }
  if (clone.family && clone.family.length >= 23 && G && typeof G.shortenFamilyLabel === 'function') {
    clone.family = G.shortenFamilyLabel(clone.fullTitle || clone.title);
  }
  return clone;
}

export function mergeCatalogThreeWay(baseCatalog, localCatalog, remoteCatalog, G = null) {
  const baseIds = new Set((baseCatalog?.notices || []).map(n => n.id));
  const localMap = new Map((localCatalog?.notices || []).map(n => [n.id, n]));
  const remoteMap = new Map((remoteCatalog?.notices || []).map(n => [n.id, n]));

  const deletedIds = new Set();
  for (const id of baseIds) {
    if (!localMap.has(id) || !remoteMap.has(id)) {
      deletedIds.add(id);
    }
  }

  const orderedIds = [];
  const seen = new Set();
  for (const list of [localCatalog?.notices || [], remoteCatalog?.notices || []]) {
    for (const item of list) {
      if (!item?.id || deletedIds.has(item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      orderedIds.push(item.id);
    }
  }

  const mergedNotices = orderedIds.map(id => {
    const loc = localMap.get(id);
    const rem = remoteMap.get(id);
    if (loc && !rem) return hydrateNoticeRecord(loc, G);
    if (rem && !loc) return hydrateNoticeRecord(rem, G);

    const locTime = Date.parse(loc.updatedAt || '') || 0;
    const remTime = Date.parse(rem.updatedAt || '') || 0;
    const primary = remTime > locTime ? structuredClone(rem) : structuredClone(loc);
    const secondary = remTime > locTime ? loc : rem;

    if ((!primary.schedules || !primary.schedules.length) && secondary.schedules?.length) {
      primary.schedules = structuredClone(secondary.schedules);
    }
    if ((!primary.revisions || !primary.revisions.length) && secondary.revisions?.length) {
      primary.revisions = structuredClone(secondary.revisions);
    }
    if (loc.family && loc.family.length < (primary.family || '').length) {
      primary.family = loc.family;
    }
    return hydrateNoticeRecord(primary, G);
  });

  return {
    meta: {
      ...(remoteCatalog?.meta || {}),
      ...(localCatalog?.meta || {}),
      updatedAt: new Date().toISOString()
    },
    notices: mergedNotices
  };
}

async function syncCatalogAndReadSlug(rootDir) {
  const storageCatalog = join(rootDir, 'storage/catalog.json');
  const distNotices = join(rootDir, 'dist/data/notices.js');
  let slug = DEFAULT_REPO_SLUG;

  if (existsSync(storageCatalog)) {
    const { G, M } = await loadModelModules(rootDir);
    const catalog = JSON.parse(await readFile(storageCatalog, 'utf8'));
    if (catalog?.meta?.repository) slug = catalog.meta.repository;
    if (Array.isArray(catalog?.notices)) {
      catalog.notices = catalog.notices.map(n => hydrateNoticeRecord(n, G));
    }
    const nextScript = M.catalogScript(catalog);
    const currentScript = existsSync(distNotices) ? await readFile(distNotices, 'utf8') : '';
    if (currentScript !== nextScript) {
      await writeFile(distNotices, nextScript, 'utf8');
    }
  }
  return slug;
}

async function mergeDivergedOriginBranch(rootDir, branch) {
  const { G, M } = await loadModelModules(rootDir);
  await git(rootDir, ['fetch', 'origin', branch]);

  const parseSafe = text => {
    try {
      return text ? M.parseCatalogScript(text) : { meta: {}, notices: [] };
    } catch {
      return { meta: {}, notices: [] };
    }
  };

  const baseSha = await git(rootDir, ['merge-base', 'HEAD', `origin/${branch}`]).then(r => r.stdout).catch(() => '');
  const baseText = baseSha
    ? await git(rootDir, ['show', `${baseSha}:dist/data/notices.js`]).then(r => r.stdout).catch(() => '')
    : '';
  const localText = await readFile(join(rootDir, 'dist/data/notices.js'), 'utf8').catch(() => '');
  const remoteText = await git(rootDir, ['show', `origin/${branch}:dist/data/notices.js`]).then(r => r.stdout).catch(() => '');

  const mergedCatalog = mergeCatalogThreeWay(
    parseSafe(baseText),
    parseSafe(localText),
    parseSafe(remoteText),
    G
  );

  try {
    await git(rootDir, ['merge', '--no-commit', '--no-ff', '-X', 'ours', `origin/${branch}`]);
  } catch {
    // Even if unrelated tree conflict occurs, prefer ours for portal assets while preserving merged catalog
    await git(rootDir, ['checkout', '--ours', '.']).catch(() => {});
  }

  await mkdir(join(rootDir, 'storage'), { recursive: true });
  await writeFile(join(rootDir, 'storage/catalog.json'), JSON.stringify(mergedCatalog, null, 2) + '\n', 'utf8');
  await writeFile(join(rootDir, 'dist/data/notices.js'), M.catalogScript(mergedCatalog), 'utf8');

  await git(rootDir, ['add', '-A']);
  const mergeHeadExists = existsSync(join(rootDir, '.git/MERGE_HEAD'));
  const statusAfter = (await git(rootDir, ['status', '--porcelain'])).stdout;
  if (mergeHeadExists || statusAfter) {
    await git(rootDir, ['commit', '--no-edit', '-m', '원격 GitHub 공고 데이터 및 웹 포털 자동 병합']);
  }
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

function isAuthErrorText(errText) {
  return /Authentication failed|could not read Username|could not read Password|Permission denied|terminal prompts disabled|403|401/i.test(errText);
}

function isWorkflowScopeErrorText(errText) {
  return /without [`']?workflow[`']? scope/i.test(errText);
}

export async function runGitSync({
  rootDir = defaultRootDir,
  remoteUrl = process.env.GIT_REMOTE_URL || '',
  branch = process.env.GIT_BRANCH || DEFAULT_BRANCH,
  message = '',
  forcePush = false,
  skipPush = false,
  interactive = false
} = {}) {
  const repoSlug = await syncCatalogAndReadSlug(rootDir);
  const defaultOwner = repoSlug.split('/')[0] || 'snumath1946';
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

  let headSha = await git(rootDir, ['rev-parse', '--short', 'HEAD']).then(r => r.stdout).catch(() => '');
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
    if (isWorkflowScopeErrorText(errText)) {
      throw new Error(
        '토큰에 `Workflows` 권한 추가가 필요합니다. GitHub 토큰 설정에서 `Workflows` 권한을 `Read and write`(Classic 토큰은 `workflow` 체크)로 저장한 뒤 다시 실행해 주세요.'
      );
    }
    if (!forcePush && /fetch first|non-fast-forward|rejected/i.test(errText)) {
      try {
        await git(rootDir, ['pull', '--rebase', 'origin', branch]);
        await git(rootDir, ['push', '-u', 'origin', branch]);
      } catch {
        await git(rootDir, ['rebase', '--abort']).catch(() => {});
        try {
          await mergeDivergedOriginBranch(rootDir, branch);
          headSha = await git(rootDir, ['rev-parse', '--short', 'HEAD']).then(r => r.stdout).catch(() => headSha);
          await git(rootDir, ['push', '-u', 'origin', branch]);
        } catch (mergePushErr) {
          await git(rootDir, ['merge', '--abort']).catch(() => {});
          throw new Error(
            `원격 GitHub 저장소 자동 병합 후 푸시 중 오류가 발생했습니다: ${(mergePushErr?.stderr || mergePushErr?.message || '').trim()}`
          );
        }
      }
    } else if (isAuthErrorText(errText)) {
      if (interactive && stdin.isTTY) {
        const { username, token } = await promptGithubCredentialsInteractive(defaultOwner);
        console.log('\nGitHub 원격 저장소로 푸시하고 키체인에 인증 정보를 등록하는 중입니다...');
        try {
          await pushWithExplicitCredentials(rootDir, pushArgs, username, token);
          await saveCredentialsToMacKeychain(rootDir, username, token).catch(() => {});
          console.log('[키체인 등록 완료] 이제 다음번부터는 토큰 입력 없이 자동 푸시됩니다.');
        } catch (retryErr) {
          const retryText = `${retryErr?.stderr || ''} ${retryErr?.message || ''}`;
          if (isWorkflowScopeErrorText(retryText)) {
            await saveCredentialsToMacKeychain(rootDir, username, token).catch(() => {});
            throw new Error(
              '로그인 인증은 통과했고 Mac 키체인에도 토큰을 저장했습니다! 단, GitHub 자동 배포 설정 파일(`.github/workflows/pages.yml`)을 올리려면 방금 만든 토큰 페이지에서 `Edit permissions`를 눌러 `Workflows` 항목도 `Read and write`로 켜고 `Save`를 누른 뒤 `npm run push:force`만 다시 실행해 주세요.'
            );
          }
          if (/403|Permission to .* denied|Write access to repository not granted/i.test(retryText)) {
            throw new Error(
              '입력하신 토큰에 저장소 쓰기 권한이 없습니다. GitHub에서 Fine-grained Token 발급 시 Repository access에 `snumath1946/research-notices`를 선택하고 Permissions의 `Contents`와 `Workflows`를 `Read and write`로 설정했는지 확인해 주세요.'
            );
          }
          if (/401|Invalid username or token|Authentication failed|Bad credentials/i.test(retryText)) {
            throw new Error(
              'GitHub 아이디 또는 토큰 문자열이 일치하지 않습니다. 일반 로그인 비밀번호가 아닌 `github_pat_...` (또는 `ghp_...`) 토큰 전체를 정확히 복사해 붙여넣었는지 확인해 주세요.'
            );
          }
          throw new Error(`GitHub 푸시 실패: ${retryText.trim()}`);
        }
      } else {
        throw new Error(
          'GitHub 최초 1회 토큰 등록이 필요합니다. 터미널에서 `npm run push:force` (또는 `GitHub-자동배포.command` 더블클릭)를 실행해 토큰을 1회 입력해 주세요.'
        );
      }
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

  runGitSync({ message: customMsg, forcePush, skipPush, interactive: true })
    .then(res => {
      console.log(`\n[성공] ${res.summary}`);
      console.log(` - 원격 저장소: ${res.remoteUrl} (${res.branch})\n`);
    })
    .catch(err => {
      console.error(`\n[오류] ${err?.message || err}\n`);
      process.exitCode = 1;
    });
}
