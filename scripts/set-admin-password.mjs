import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { saveAdminAuthConfig } from './admin-security.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

async function main() {
  const arg = process.argv[2];

  if (arg === '--disable' || arg === '--off') {
    await saveAdminAuthConfig(rootDir, { disable: true });
    console.log('\n[완료] 관리자 페이지 비밀번호 잠금을 해제했습니다.\n');
    return;
  }

  let password = arg && !arg.startsWith('--') ? arg : '';
  let syncStaticLock = !process.argv.includes('--local-only');

  if (!password) {
    const rl = createInterface({ input: stdin, output: stdout });
    try {
      console.log('\n============================================================');
      console.log(' 서울대학교 수리과학부 연구과제 공모 포털 · 관리자 비밀번호 설정');
      console.log('============================================================');
      password = (await rl.question('새 관리자 비밀번호 입력 (4자 이상, 해제하려면 off 입력): ')).trim();
      if (password.toLowerCase() === 'off') {
        await saveAdminAuthConfig(rootDir, { disable: true });
        console.log('\n[완료] 관리자 비밀번호 잠금을 해제했습니다.\n');
        return;
      }
      const syncAns = (await rl.question('GitHub Pages 정적 사이트(dist/data/admin-lock.js)에도 동일 잠금을 적용할까요? [Y/n]: ')).trim().toLowerCase();
      if (syncAns === 'n' || syncAns === 'no') {
        syncStaticLock = false;
      }
    } finally {
      rl.close();
    }
  }

  await saveAdminAuthConfig(rootDir, { password, syncStaticLock, hideEntryButtonsForGuests: true });
  console.log('\n[완료] 관리자 비밀번호가 PBKDF2-SHA256 단방향 해시로 안전하게 적용되었습니다.');
  console.log(' - 로컬 서버 인증 파일: storage/admin-auth.json (Git 제외)');
  console.log(` - 정적 웹 화면 잠금:   dist/data/admin-lock.js (${syncStaticLock ? '활성화됨 — git push 시 공개 사이트에도 적용' : '로컬 전용'})`);
  console.log('');
}

main().catch(err => {
  console.error('\n[오류]', err?.message || err);
  process.exitCode = 1;
});
