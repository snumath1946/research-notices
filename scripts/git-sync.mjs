import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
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

function buildGithubRemote(slug, owner = '') {
  const clean = String(slug || DEFAULT_REPO_SLUG).replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '');
  const userPrefix = owner ? `${owner}@` : '';
  return `https://${userPrefix}github.com/${clean}.git`;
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

/**
 * If GitHub CLI (`gh`) has `targetUser` (e.g. `snumath1946`) logged in, retrieve its token directly
 * even when `gh`'s global active account is switched to another user (such as `songh2`).
 */
async function tryGetGhTokenForUser(cwd, targetUser) {
  if (!targetUser) return null;
  try {
    const { stdout: tokenOut } = await execFileAsync(
      'gh',
      ['auth', 'token', '--hostname', 'github.com', '--user', targetUser],
      { cwd, env: baseGitEnv() }
    );
    const tok = String(tokenOut || '').trim();
    return tok || null;
  } catch {
    return null;
  }
}

/**
 * Try reading a stored token for `targetUser` directly from macOS `osxkeychain`
 * even if `~/.gitconfig` cleared `credential.https://github.com.helper`.
 */
function tryGetOsxKeychainToken(cwd, targetUser) {
  return new Promise(resolveToken => {
    const child = spawn('git', ['credential-osxkeychain', 'get'], {
      cwd,
      env: baseGitEnv(),
      stdio: ['pipe', 'pipe', 'ignore']
    });
    let outBuf = '';
    child.stdout.on('data', d => { outBuf += d.toString('utf8'); });
    child.on('error', () => resolveToken(null));
    child.on('close', code => {
      if (code !== 0) return resolveToken(null);
      const userMatch = outBuf.match(/^username=(.+)$/m);
      const passMatch = outBuf.match(/^password=(.+)$/m);
      if (passMatch && (!userMatch || userMatch[1].trim() === targetUser)) {
        resolveToken(passMatch[1].trim());
      } else {
        resolveToken(null);
      }
    });
    child.stdin.write(`protocol=https\nhost=github.com\nusername=${targetUser}\n\n`);
    child.stdin.end();
  });
}

function runGitCredentialKeychainStore(cwd, username, token, repoPath = '') {
  return new Promise(resolveDone => {
    const child = spawn('git', ['credential-osxkeychain', 'store'], {
      cwd,
      env: baseGitEnv(),
      stdio: ['pipe', 'ignore', 'ignore']
    });
    child.on('error', () => resolveDone());
    child.on('close', () => resolveDone());
    const pathLine = repoPath ? `path=${repoPath}\n` : '';
    child.stdin.write(`protocol=https\nhost=github.com\n${pathLine}username=${username}\npassword=${token}\n\n`);
    child.stdin.end();
  });
}

async function saveCredentialsToMacKeychain(cwd, username, token, repoSlug = DEFAULT_REPO_SLUG) {
  await runGitCredentialKeychainStore(cwd, username, token, '');
  await runGitCredentialKeychainStore(cwd, username, token, `${repoSlug}.git`);
}

async function withAskPassEnv(username, token, fn) {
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

  const credentialResetArgs = [
    '-c', 'credential.helper=',
    '-c', 'credential.https://github.com.helper='
  ];
  const env = {
    GIT_ASKPASS: askpassScript,
    SSH_ASKPASS: askpassScript,
    DISPLAY: '1',
    SNU_GIT_USER: username,
    SNU_GIT_TOKEN: token
  };

  try {
    return await fn(credentialResetArgs, env);
  } finally {
    await rm(askpassDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function gitWithOptionalAuth(cwd, args, auth = null) {
  if (auth?.username && auth?.token) {
    return withAskPassEnv(auth.username, auth.token, (resetArgs, env) =>
      git(cwd, [...resetArgs, ...args], env)
    );
  }
  return git(cwd, args);
}

async function promptGithubCredentialsInteractive(defaultUser = 'snumath1946') {
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    console.log('\n============================================================');
    console.log(` GitHub 계정(${defaultUser}) 토큰 인증 (1회 입력 시 Mac 키체인에 영구 저장)`);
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

function hydrateNoticeRecord(notice, G, M = null) {
  if (!notice || typeof notice !== 'object') return notice;
  const clone = structuredClone(notice);
  if (G && typeof G.cleanGongmunTitle === 'function') {
    if (clone.title) clone.title = G.cleanGongmunTitle(clone.title);
    if (clone.fullTitle) clone.fullTitle = G.cleanGongmunTitle(clone.fullTitle);
    if (clone.docHeader?.title) clone.docHeader.title = G.cleanGongmunTitle(clone.docHeader.title);
  }
  if (G && typeof G.stripTrailingAdminFooter === 'function') {
    if (clone.bodyMarkdown) clone.bodyMarkdown = G.stripTrailingAdminFooter(clone.bodyMarkdown);
    if (clone.bodyText) clone.bodyText = G.stripTrailingAdminFooter(clone.bodyText);
  }
  if (M && typeof M.ensureNoticeSchedules === 'function') {
    M.ensureNoticeSchedules(clone);
  } else {
    const titleStr = String(clone.fullTitle || clone.title || '').replace(/^\[[^\]]+\]\s*/, '').replace(/^(?:수신자?\s*참조\s*)+/, '').trim();
    const ym = titleStr.match(/^(20\d{2})\s*년(?:도)?(?:\s|$|[가-힣A-Za-z(「『])/);
    if (ym) clone.year = Number(ym[1]);
  }
  if ((!clone.schedules || !clone.schedules.length) && G && typeof G.extractSchedulesFromText === 'function') {
    const extracted = G.extractSchedulesFromText(clone.bodyMarkdown || clone.bodyText || '', clone.title || '신규과제');
    if (Array.isArray(extracted) && extracted.length) {
      clone.schedules = extracted;
    }
  }
  if (Array.isArray(clone.schedules) && clone.schedules.some(s => s?.rolling === true)) {
    clone.rolling = true;
  }
  if (
    clone.family &&
    (clone.family.length >= 23 || /수신자\s*참조|[「」『』]/.test(clone.family)) &&
    G &&
    typeof G.shortenFamilyLabel === 'function'
  ) {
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
    if (loc.family && loc.family.length < (primary.family || '').length && !/수신자\s*참조|[「」]/.test(loc.family)) {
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

  const hasStorage = existsSync(storageCatalog);
  const hasDist = existsSync(distNotices);
  if (!hasStorage && !hasDist) return slug;

  const { G, M } = await loadModelModules(rootDir);
  let useDistAsSource = !hasStorage && hasDist;
  if (hasStorage && hasDist) {
    const [stStorage, stDist] = await Promise.all([stat(storageCatalog), stat(distNotices)]);
    if (stDist.mtimeMs > stStorage.mtimeMs + 500) {
      useDistAsSource = true;
    }
  }

  const catalog = useDistAsSource
    ? M.parseCatalogScript(await readFile(distNotices, 'utf8'))
    : JSON.parse(await readFile(storageCatalog, 'utf8'));

  if (catalog?.meta?.repository) slug = catalog.meta.repository;
  if (Array.isArray(catalog?.notices)) {
    catalog.notices = catalog.notices.map(n => hydrateNoticeRecord(n, G, M));
  }

  await mkdir(join(rootDir, 'storage'), { recursive: true });
  await mkdir(join(rootDir, 'dist/data'), { recursive: true });
  const nextJson = JSON.stringify(catalog, null, 2) + '\n';
  const currentJson = hasStorage ? await readFile(storageCatalog, 'utf8') : '';
  if (currentJson !== nextJson) {
    await writeFile(storageCatalog, nextJson, 'utf8');
  }
  const nextScript = M.catalogScript(catalog);
  const currentScript = hasDist ? await readFile(distNotices, 'utf8') : '';
  if (currentScript !== nextScript) {
    await writeFile(distNotices, nextScript, 'utf8');
  }
  return slug;
}

async function mergeDivergedOriginBranch(rootDir, branch, auth = null) {
  const { G, M } = await loadModelModules(rootDir);
  await gitWithOptionalAuth(rootDir, ['fetch', 'origin', branch], auth);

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

async function pushWithAutoMerge(rootDir, pushArgs, branch, forcePush, auth = null) {
  try {
    await gitWithOptionalAuth(rootDir, pushArgs, auth);
  } catch (pushErr) {
    const errText = `${pushErr?.stderr || ''} ${pushErr?.message || ''}`;
    if (!forcePush && /fetch first|non-fast-forward|rejected/i.test(errText)) {
      try {
        await gitWithOptionalAuth(rootDir, ['pull', '--rebase', 'origin', branch], auth);
        await gitWithOptionalAuth(rootDir, ['push', '-u', 'origin', branch], auth);
        return;
      } catch {
        await git(rootDir, ['rebase', '--abort']).catch(() => {});
        await mergeDivergedOriginBranch(rootDir, branch, auth);
        await gitWithOptionalAuth(rootDir, ['push', '-u', 'origin', branch], auth);
        return;
      }
    }
    throw pushErr;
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
  return /Authentication failed|could not read Username|could not read Password|Permission denied|denied to |terminal prompts disabled|403|401/i.test(errText);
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
  const targetRemote = remoteUrl || buildGithubRemote(repoSlug, defaultOwner);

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

  // Auto-resolve snumath1946 token from `gh` CLI or `osxkeychain` directly, bypassing `~/.gitconfig` account collisions (e.g. `songh2`)
  let resolvedAuth = null;
  const ghToken = await tryGetGhTokenForUser(rootDir, defaultOwner);
  if (ghToken) {
    resolvedAuth = { username: defaultOwner, token: ghToken };
  } else {
    const keychainToken = await tryGetOsxKeychainToken(rootDir, defaultOwner);
    if (keychainToken) {
      resolvedAuth = { username: defaultOwner, token: keychainToken };
    }
  }

  try {
    await pushWithAutoMerge(rootDir, pushArgs, branch, forcePush, resolvedAuth);
    headSha = await git(rootDir, ['rev-parse', '--short', 'HEAD']).then(r => r.stdout).catch(() => headSha);
  } catch (pushErr) {
    const errText = `${pushErr?.stderr || ''} ${pushErr?.message || ''}`;
    if (isWorkflowScopeErrorText(errText)) {
      throw new Error(
        '토큰에 `Workflows` 권한 추가가 필요합니다. GitHub 토큰 설정에서 `Workflows` 권한을 `Read and write`(Classic 토큰은 `workflow` 체크)로 저장한 뒤 다시 실행해 주세요.'
      );
    }
    if (isAuthErrorText(errText)) {
      if (interactive && stdin.isTTY) {
        const { username, token } = await promptGithubCredentialsInteractive(defaultOwner);
        console.log('\nGitHub 원격 저장소와 자동 병합 후 푸시하고 Mac 키체인에 인증 정보를 저장하는 중입니다...');
        try {
          await pushWithAutoMerge(rootDir, pushArgs, branch, forcePush, { username, token });
          await saveCredentialsToMacKeychain(rootDir, username, token, repoSlug).catch(() => {});
          headSha = await git(rootDir, ['rev-parse', '--short', 'HEAD']).then(r => r.stdout).catch(() => headSha);
          console.log('[키체인 등록 완료] 이제 다른 GitHub 계정(gh CLI)이 활성화되어 있어도 항상 snumath1946 토큰으로 자동 배포됩니다.');
        } catch (retryErr) {
          const retryText = `${retryErr?.stderr || ''} ${retryErr?.message || ''}`;
          if (isWorkflowScopeErrorText(retryText)) {
            await saveCredentialsToMacKeychain(rootDir, username, token, repoSlug).catch(() => {});
            throw new Error(
              '로그인 인증은 통과했고 Mac 키체인에도 토큰을 저장했습니다! 단, 워크플로 파일 업데이트 시에는 토큰 설정에서 `Workflows` 항목도 `Read and write`로 켜 주세요.'
            );
          }
          if (/403|Permission to .* denied|Write access to repository not granted/i.test(retryText)) {
            throw new Error(
              `입력하신 계정/토큰에 \`${repoSlug}\` 쓰기 권한이 없습니다. \`${defaultOwner}\` 계정에서 발급한 Fine-grained Token(\`Contents: Read and write\`)을 붙여넣어 주세요.`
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
          `GitHub 계정 충돌 또는 인증 필요: 현재 Mac 전역 Git 설정(\`~/.gitconfig\`)의 \`gh\` 활성 계정이 \`${defaultOwner}\`이 아닐 수 있습니다. \`GitHub-자동배포.command\`를 더블클릭하여 \`${defaultOwner}\` 토큰을 1회 입력해 주세요.`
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
      : `최신 커밋(${headSha})이 GitHub(${branch})에 푸시·동기화되었습니다. 약 1분 내 GitHub Pages에 반영됩니다.`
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
