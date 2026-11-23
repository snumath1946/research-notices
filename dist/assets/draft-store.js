/*
 * ResearchNoticesDrafts — 브라우저 로컬 임시보관 및 정적 환경 로컬 프리뷰 저장소 (IndexedDB)
 */
(function (root) {
  'use strict';

  const DB_NAME = 'snu-research-notices-v2';
  const STORE = 'drafts';

  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('이 환경에서는 브라우저 임시보관함을 사용할 수 없습니다.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(new Error('임시보관함을 열지 못했습니다.'));
    });
  }

  async function list() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => { db.close(); resolve(req.result || []); };
      req.onerror = () => { db.close(); reject(new Error('임시보관 목록을 읽지 못했습니다.')); };
    });
  }

  async function get(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(id);
      req.onsuccess = () => { db.close(); resolve(req.result || null); };
      req.onerror = () => { db.close(); reject(new Error('임시보관 데이터를 읽지 못했습니다.')); };
    });
  }

  async function put(record) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(record);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(new Error('임시보관에 실패했습니다.')); };
    });
  }

  async function remove(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(new Error('임시보관 삭제에 실패했습니다.')); };
    });
  }

  const api = { list, get, put, remove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ResearchNoticesDrafts = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
