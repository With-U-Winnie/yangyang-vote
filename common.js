/* 양양이 생일 장기자랑 투표 — 공통 로직
 * 데이터 구조 (party/...)
 *   config : { title, subtitle, teams: { t1: {name, desc}, ... } }
 *   photos : { t1: "data:image/jpeg;base64,...", ... }
 *   state  : { status: 'ready'|'open'|'closed', round, endAt, duration, hideLive }
 *   votes  : { <round>: { <deviceId>: { picks: {t1:true, t3:true}, at } } }
 */
(function () {
  const ROOT = 'party';
  const cfg = window.FIREBASE_CONFIG || {};
  const useFirebase = !!(cfg.apiKey && cfg.databaseURL && window.firebase);

  // ── Firebase 실시간 DB ──────────────────────────
  function firebaseStore() {
    firebase.initializeApp(cfg);
    const db = firebase.database();
    let offset = 0;
    db.ref('.info/serverTimeOffset').on('value', s => (offset = s.val() || 0));
    const ref = p => db.ref(ROOT + '/' + p);
    return {
      mode: 'firebase',
      listen(path, cb) {
        const r = ref(path);
        const fn = s => cb(s.val());
        r.on('value', fn);
        return () => r.off('value', fn);
      },
      set: (p, v) => ref(p).set(v),
      update: (p, o) => ref(p).update(o),
      now: () => Date.now() + offset,
      onConnection(cb) { db.ref('.info/connected').on('value', s => cb(!!s.val())); }
    };
  }

  // ── 데모 모드 (Firebase 설정 전, 같은 브라우저에서만 동작) ──
  function localStore() {
    const KEY = 'yangyang-vote-demo';
    const bc = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
    const subs = new Set();
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    const get = (t, p) => p.split('/').reduce((o, k) => (o == null ? undefined : o[k]), t);
    const put = (t, p, v) => {
      const ks = p.split('/'); let o = t;
      for (let i = 0; i < ks.length - 1; i++) {
        if (typeof o[ks[i]] !== 'object' || o[ks[i]] === null) o[ks[i]] = {};
        o = o[ks[i]];
      }
      const last = ks[ks.length - 1];
      if (v === null || v === undefined) delete o[last]; else o[last] = v;
    };
    const notify = () => {
      const t = read();
      subs.forEach(s => {
        const v = get(t, s.path); const j = JSON.stringify(v);
        if (j !== s.last) { s.last = j; s.cb(v === undefined ? null : v); }
      });
    };
    const write = fn => {
      const t = read(); fn(t);
      try { localStorage.setItem(KEY, JSON.stringify(t)); }
      catch (e) { alert('데모 모드 저장 공간이 부족해요. Firebase를 연결해주세요.'); }
      bc && bc.postMessage(1); notify();
      return Promise.resolve();
    };
    window.addEventListener('storage', e => { if (e.key === KEY) notify(); });
    if (bc) bc.onmessage = notify;
    return {
      mode: 'demo',
      listen(path, cb) {
        const s = { path: ROOT + '/' + path, cb };
        const v = get(read(), s.path); s.last = JSON.stringify(v);
        subs.add(s); cb(v === undefined ? null : v);
        return () => subs.delete(s);
      },
      set: (p, v) => write(t => put(t, ROOT + '/' + p, v)),
      update: (p, o) => write(t => { for (const k in o) put(t, ROOT + '/' + p + '/' + k, o[k]); }),
      now: () => Date.now(),
      onConnection(cb) { cb(true); }
    };
  }

  const Store = useFirebase ? firebaseStore() : localStore();

  // ── 공통 헬퍼 ───────────────────────────────────
  const TEAM_IDS = ['t1', 't2', 't3', 't4', 't5', 't6'];
  const MAX_PICKS = 2;
  const DEFAULT_TITLE = '양양이 생일파티 장기자랑 🎂';
  const DEFAULT_SUB = '최고의 무대 2개에 투표해주세요!';

  function teamName(config, id) {
    const t = (config && config.teams && config.teams[id]) || {};
    return t.name || (TEAM_IDS.indexOf(id) + 1) + '팀';
  }
  function teamDesc(config, id) {
    const t = (config && config.teams && config.teams[id]) || {};
    return t.desc || '';
  }

  function deviceId() {
    let id = localStorage.getItem('yangyang-device');
    if (!id) {
      id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('yangyang-device', id);
    }
    return id;
  }

  // 마감 시각이 지나면 'closed'로 간주
  function effectiveStatus(state) {
    if (!state || !state.round) return 'ready';
    if (state.status === 'open' && state.endAt && Store.now() >= state.endAt) return 'closed';
    return state.status || 'ready';
  }
  function remainingMs(state) {
    if (!state || !state.endAt) return 0;
    return Math.max(0, state.endAt - Store.now());
  }
  function fmtTime(ms) {
    const s = Math.ceil(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function tally(votes) {
    const counts = {}; TEAM_IDS.forEach(id => (counts[id] = 0));
    let voters = 0;
    Object.values(votes || {}).forEach(v => {
      if (!v || !v.picks) return;
      const picks = Object.keys(v.picks).filter(id => counts[id] !== undefined).slice(0, MAX_PICKS);
      if (!picks.length) return;
      voters++;
      picks.forEach(id => counts[id]++);
    });
    return { counts, voters };
  }

  // 동점은 같은 순위
  function ranking(config, counts) {
    const list = TEAM_IDS.map((id, i) => ({ id, i, name: teamName(config, id), count: counts[id] || 0 }));
    list.sort((a, b) => b.count - a.count || a.i - b.i);
    list.forEach((t, k) => { t.rank = k > 0 && list[k - 1].count === t.count ? list[k - 1].rank : k + 1; });
    return list;
  }

  function voterUrl() { return new URL('./', location.href).href; }

  // 사진을 작게 줄여 DB에 저장 (Firebase Storage 불필요)
  function resizeImage(file, max = 640, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('이미지를 읽을 수 없어요')); };
      img.src = url;
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function toast(msg) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 1800);
  }

  function confetti(count = 140) {
    const colors = ['#E9BF5B', '#F8DC92', '#D23B45', '#FFF8EC', '#2D7352', '#ffffff'];
    const wrap = document.createElement('div'); wrap.className = 'confetti';
    for (let i = 0; i < count; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.random() * 1.2 + 's';
      p.style.animationDuration = 2.6 + Math.random() * 2 + 's';
      p.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 6000);
  }

  function modeBadge() {
    if (Store.mode !== 'demo') return;
    const b = document.createElement('div');
    b.className = 'mode-badge';
    b.textContent = '데모 모드 · Firebase 미연결 (같은 브라우저에서만 연동)';
    document.body.appendChild(b);
  }
  document.addEventListener('DOMContentLoaded', modeBadge);

  // QR 코드 (assets/qrcode.js, 외부 CDN 불필요) — 어떤 브라우저에서도 보이도록 <img>로 그려요
  function renderQR(el, text, dark = '#0B3224', light = '#FFF8EC') {
    if (!el) return;
    try {
      const qr = window.qrcode(0, 'M'); qr.addData(text); qr.make();
      const n = qr.getModuleCount(), cell = 12, margin = 2, size = (n + margin * 2) * cell;
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d');
      g.fillStyle = light; g.fillRect(0, 0, size, size); g.fillStyle = dark;
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++)
        if (qr.isDark(r, k)) g.fillRect((k + margin) * cell, (r + margin) * cell, cell, cell);
      el.innerHTML = '';
      const img = new Image(); img.alt = '투표 QR 코드'; img.src = c.toDataURL('image/png');
      el.appendChild(img);
    } catch (e) {
      el.innerHTML = '<div style="padding:12px;font-size:13px">QR을 만들 수 없어요<br>아래 주소로 접속해주세요</div>';
      console.error('QR 생성 실패', e);
    }
  }

  // 은은한 눈송이
  function snow(n = 28) {
    const wrap = document.createElement('div'); wrap.className = 'snow';
    for (let i = 0; i < n; i++) {
      const f = document.createElement('i'); const size = 2 + Math.random() * 4;
      f.style.cssText = `left:${Math.random() * 100}vw;width:${size}px;height:${size}px;opacity:${.25 + Math.random() * .45};animation-duration:${9 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s`;
      wrap.appendChild(f);
    }
    document.body.prepend(wrap);
  }

  window.YY = {
    Store, TEAM_IDS, MAX_PICKS, DEFAULT_TITLE, DEFAULT_SUB,
    teamName, teamDesc, deviceId, effectiveStatus, remainingMs, fmtTime,
    tally, ranking, voterUrl, resizeImage, esc, toast, confetti, snow, renderQR
  };
})();
