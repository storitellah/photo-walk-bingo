/* =========================================================================
   storage.js — local persistence layer
   - Settings, custom prompts, templates, walks: localStorage (small JSON)
   - Photos: IndexedDB (blobs, can be large)
   Everything stays on the device. Nothing is ever uploaded.
   ========================================================================= */

const Storage = (() => {
  const LS_PREFIX = 'pwb.';
  const DB_NAME = 'photo-walk-bingo';
  const DB_VERSION = 1;
  const PHOTO_STORE = 'photos';

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PHOTO_STORE)) {
          db.createObjectStore(PHOTO_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function photoTx(mode, fn) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, mode);
      const store = tx.objectStore(PHOTO_STORE);
      const req = fn(store);
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
    });
  }

  /* ---- JSON helpers (localStorage) ---- */
  function getJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(LS_PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function setJSON(key, value) {
    try {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn('Storage full or unavailable:', err);
      return false;
    }
  }

  function remove(key) {
    localStorage.removeItem(LS_PREFIX + key);
  }

  return {
    /* Settings */
    getSettings: () => getJSON('settings', null),
    setSettings: (s) => setJSON('settings', s),

    /* Current walk (active card state) */
    getCurrentWalk: () => getJSON('currentWalk', null),
    setCurrentWalk: (w) => setJSON('currentWalk', w),
    clearCurrentWalk: () => remove('currentWalk'),

    /* Saved (paused) walks */
    getSavedWalks: () => getJSON('savedWalks', []),
    setSavedWalks: (list) => setJSON('savedWalks', list),

    /* Custom prompts added by admins/facilitators */
    getCustomPrompts: () => getJSON('customPrompts', []),
    setCustomPrompts: (list) => setJSON('customPrompts', list),

    /* Workshop templates */
    getTemplates: () => getJSON('templates', []),
    setTemplates: (list) => setJSON('templates', list),

    /* Lifetime stats (streak etc.) */
    getStats: () => getJSON('stats', { walksCompleted: 0, lastWalkDay: null, streak: 0, totalPhotos: 0 }),
    setStats: (s) => setJSON('stats', s),

    /* ---- Photos (IndexedDB) ---- */
    async savePhoto(id, blob) {
      return photoTx('readwrite', (store) => store.put(blob, id));
    },
    async getPhoto(id) {
      return photoTx('readonly', (store) => store.get(id));
    },
    async deletePhoto(id) {
      return photoTx('readwrite', (store) => store.delete(id));
    },
    async deletePhotos(ids) {
      if (!ids.length) return;
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(PHOTO_STORE, 'readwrite');
        const store = tx.objectStore(PHOTO_STORE);
        ids.forEach((id) => store.delete(id));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
  };
})();
