// GlobePost customer care — a chat thread per admin-created package, stored in
// localStorage so the site tab and the /console/ tab talk to each other live.
// Classic script: everything hangs off window.

const CHAT_KEY = 'globepost.chat.threads';

// The detail re-renders many times a second and reads the thread each time,
// so keep the parsed object as long as the stored string has not changed.
// chatCacheObj starts as {} so the first read (raw === chatCacheRaw === null)
// already returns a usable object instead of null.
let chatCacheRaw = null;
let chatCacheObj = {};

function chatLoad() {
  let raw = null;
  try {
    raw = localStorage.getItem(CHAT_KEY);
  } catch {
    return {};
  }
  if (raw === chatCacheRaw) return chatCacheObj;
  let obj = null;
  try {
    obj = raw ? JSON.parse(raw) : {};
  } catch {
    obj = null;
  }
  chatCacheRaw = raw;
  chatCacheObj = obj && typeof obj === 'object' ? obj : {};
  return chatCacheObj;
}

function chatSave(obj) {
  const raw = JSON.stringify(obj);
  localStorage.setItem(CHAT_KEY, raw);
  chatCacheRaw = raw;
  chatCacheObj = obj;
}

function chatThread(id) {
  const all = chatLoad();
  return Array.isArray(all[id]) ? all[id] : null;
}

/** Append one message {from:'customer'|'admin'|'system', text?, img?, t}. */
function chatPost(id, msg) {
  const all = chatLoad();
  if (!Array.isArray(all[id])) all[id] = [];
  all[id].push({ t: Date.now(), ...msg });
  try {
    chatSave(all);
  } catch (err) {
    // Most likely quota: drop the oldest image and retry once.
    const thread = all[id].filter((m, i) => !(m.img && i === all[id].findIndex((x) => x.img)));
    all[id] = thread;
    try {
      chatSave(all);
    } catch {
      throw new Error('Storage is full — remove some images and try again');
    }
  }
  return all[id];
}

/** Open a thread if there is none yet; returns the thread either way. */
function chatEnsure(id) {
  const all = chatLoad();
  if (!Array.isArray(all[id])) {
    all[id] = [];
    try { chatSave(all); } catch { /* quota — thread stays empty this session */ }
  }
  return all[id];
}

/**
 * Downscale an image file to a ~800px JPEG data URL. Keeps localStorage small
 * enough that a long thread still fits the quota.
 */
function chatImageDataURL(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) {
      reject(new Error('That file is not an image'));
      return;
    }
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Could not read that file'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode that image'));
      img.onload = () => {
        const max = 800;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let url;
        try {
          url = c.toDataURL('image/jpeg', 0.72);
        } catch {
          reject(new Error('Could not encode that image'));
          return;
        }
        resolve(url);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

const CHAT_FROM_LABEL = { customer: 'You', admin: 'GlobePost care', system: 'System' };

/** Bubbles for one thread (or null when there is no thread yet). */
function chatBubblesHTML(id) {
  const thread = chatThread(id);
  if (!thread || !thread.length) return '';
  return thread.map((m) => {
    const who = CHAT_FROM_LABEL[m.from] || m.from;
    const cls = ['chat-msg', m.from === 'customer' ? 'mine' : '', m.from === 'system' ? 'sys' : '']
      .filter(Boolean).join(' ');
    const body = m.img
      ? `<img class="chat-img" src="${m.img}" alt="Shared image">`
      : `<span class="chat-text">${esc(m.text || '')}</span>`;
    return `
      <div class="${cls}">
        <div class="chat-who">${esc(who)}</div>
        ${body}
        <div class="chat-time">${esc(fmtStamp(m.t))}</div>
      </div>`;
  }).join('');
}

/** True when the care conversation is (or should be) open for this package. */
function chatVisible(s) {
  if (!s.admin) return false;
  if (chatThread(s.id)) return true;
  if (s.speedRequest) return true;
  return statusAt(s, Date.now()) === 'exception';
}

/**
 * A held package opens its conversation with an operations message, so the
 * customer is never staring at an empty box. Idempotent: only seeds once.
 */
function chatSeedHeld(id) {
  if (chatThread(id)) return;
  try {
    chatPost(id, {
      from: 'admin',
      text: 'Your package is held while our operations team reviews it. We will update you here as soon as it moves.',
    });
  } catch { /* quota — the section still opens */ }
}
