/*
 * ResearchNoticesGitHub — GitHub 저장소(snumath1946/research-notices 등) 원클릭 커밋·동기화 클라이언트
 */
(function (root) {
  'use strict';

  function base64(bytes) {
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
    let binary = '';
    for (let i = 0; i < bytes.length; i += 32768) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
    }
    return btoa(binary);
  }

  function utf8FromBase64(value) {
    if (typeof Buffer !== 'undefined') return Buffer.from(value, 'base64').toString('utf8');
    return new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\s/g, '')), c => c.charCodeAt(0)));
  }

  function createClient({ owner = 'snumath1946', repo = 'research-notices', token, fetcher = root.fetch.bind(root) }) {
    if (!/^[a-zA-Z0-9._-]+$/.test(owner) || !/^[a-zA-Z0-9._-]+$/.test(repo)) {
      throw new Error('올바른 GitHub 계정명과 저장소명을 확인해 주세요.');
    }
    let connected = false;
    let branch = 'main';
    let sessionToken = String(token || '').trim();
    token = '';
    if (!sessionToken) throw new Error('GitHub 저장용 Fine-grained Access Token을 입력해 주세요.');

    const prefix = `/repos/${owner}/${repo}`;

    async function request(route, method = 'GET', body) {
      if (!sessionToken) throw new Error('GitHub 연결이 해제되었습니다. 토큰을 다시 입력해 주세요.');
      const res = await fetcher('https://api.github.com' + route, {
        method,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: 'Bearer ' + sessionToken,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        redirect: 'error',
        credentials: 'omit',
        cache: 'no-store'
      });
      if (!res.ok) {
        const labels = {
          401: 'GitHub 토큰이 만료되었거나 올바르지 않습니다.',
          403: '저장소 Contents 읽기·쓰기(Read and write) 권한을 확인해 주세요.',
          404: '저장소 또는 dist/data/notices.js 경로를 찾지 못했습니다.',
          409: '원격 저장소에 다른 변경사항이 있습니다. 다시 시도해 주세요.',
          422: '저장소 브랜치 보호 규칙 또는 요청 형식을 확인해 주세요.'
        };
        throw new Error(labels[res.status] || `GitHub API 요청 실패 (${res.status})`);
      }
      return res.json();
    }

    async function head() {
      return (await request(`${prefix}/git/ref/heads/${encodeURIComponent(branch)}`)).object.sha;
    }

    return {
      async connect() {
        const meta = await request(prefix);
        if (meta.permissions && !meta.permissions.push) {
          throw new Error('지정 저장소에 대한 쓰기(Push) 권한이 필요합니다.');
        }
        branch = meta.default_branch || 'main';
        connected = true;
        return { owner, repo, branch, head: await head() };
      },
      async load() {
        if (!connected) await this.connect();
        const sha = await head();
        const file = await request(`${prefix}/contents/dist/data/notices.js?ref=${encodeURIComponent(sha)}`);
        if (file.encoding !== 'base64' || !file.content) {
          throw new Error('원격 저장소의 dist/data/notices.js를 읽지 못했습니다.');
        }
        return { head: sha, script: utf8FromBase64(file.content) };
      },
      async save({ expectedHead, catalogData, files = [], message = '공모 안내 업데이트' }) {
        if (!connected) await this.connect();
        const currentHead = await head();
        if (expectedHead && currentHead !== expectedHead) {
          throw new Error('원격 저장소에 다른 수정이 발생했습니다. 새로고침 후 다시 저장해 주세요.');
        }
        const M = root.ResearchNoticesModel;
        const entries = [
          ...files,
          { path: 'data/notices.js', bytes: new TextEncoder().encode(M.catalogScript(catalogData)) }
        ];
        const parent = await request(`${prefix}/git/commits/${currentHead}`);
        const tree = [];
        for (const f of entries) {
          const cleanPath = String(f.path || '').replace(/^\/+/, '');
          if (cleanPath.split('/').some(seg => seg === '..' || seg === '.')) {
            throw new Error('허용되지 않은 파일 경로입니다.');
          }
          const blob = await request(`${prefix}/git/blobs`, 'POST', {
            content: base64(f.bytes instanceof Uint8Array ? f.bytes : new Uint8Array(f.bytes)),
            encoding: 'base64'
          });
          tree.push({ path: 'dist/' + cleanPath, mode: '100644', type: 'blob', sha: blob.sha });
        }
        const nextTree = await request(`${prefix}/git/trees`, 'POST', { base_tree: parent.tree.sha, tree });
        const commit = await request(`${prefix}/git/commits`, 'POST', {
          message,
          tree: nextTree.sha,
          parents: [currentHead]
        });
        await request(`${prefix}/git/refs/heads/${encodeURIComponent(branch)}`, 'PATCH', {
          sha: commit.sha,
          force: false
        });
        return { sha: commit.sha, url: `https://github.com/${owner}/${repo}/commit/${commit.sha}` };
      },
      disconnect() {
        connected = false;
        sessionToken = '';
      }
    };
  }

  const api = { createClient };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ResearchNoticesGitHub = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
