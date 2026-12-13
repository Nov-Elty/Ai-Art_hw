import { CELEBRITY_EPITAPHS, UNIT4_FONTS } from './unit4-data.js';

export const colors = {
  ivory: '#eee5d2',
  straw: '#ead9a8',
  sage: '#cfd8c4',
  mist: '#ced9df',
  rose: '#e4cecb'
};

export const fonts = Object.fromEntries(
  Object.entries(UNIT4_FONTS).map(([k, v]) => [k, v.label])
);

export const ornaments = { plain: '', sprig: '❧', star: '✦', circle: '◌' };
const key = 'finite-gallery.notes.v1';

const curatedDemos = [
  ...CELEBRITY_EPITAPHS.map((c, i) => ({
    id: 'demo-' + c.id,
    text: c.quote,
    original: c.original,
    author: c.author,
    year: c.year,
    story: c.story,
    imagery: c.imagery,
    prompt: c.prompt,
    color: c.color,
    font: c.font,
    ornament: c.ornament,
    anonymous: false,
    name: c.author.split('（')[0],
    image: { url: c.image, label: c.author.split('（')[0] + ' · AIGC 意象' },
    doodle: null,
    demo: true
  })),
  {
    id: 'demo-spring-1',
    text: '如果有一天我不在了，请记得我很喜欢傍晚的微风与一碗热腾腾的蛋炒饭。',
    author: '芳草年年 · 当代留声',
    year: '2026',
    color: 'straw',
    font: 'kuaile',
    ornament: 'sprig',
    anonymous: true,
    name: '',
    image: { url: 'assets/unit4/aigc/marigold_spring.jpg', label: '芳草与万寿菊小径' },
    doodle: null,
    demo: true
  },
  {
    id: 'demo-ditan-2',
    text: '死是一件不必急于求成的事，死是一个必然会降临的节日。',
    author: '史铁生《我与地坛》',
    year: '1991 · 北京',
    color: 'ivory',
    font: 'mashan',
    ornament: 'circle',
    anonymous: false,
    name: '史铁生',
    image: { url: 'assets/unit4/aigc/ditan_tree.jpg', label: '地坛古柏与暖阳红墙' },
    doodle: null,
    demo: true
  },
  {
    id: 'demo-light-3',
    text: '我希望你记得，窗边总有一盏灯，也记得我很喜欢听雨。',
    author: '芳草年年 · 展厅示范',
    year: '2026',
    color: 'sage',
    font: 'xiaowei',
    ornament: 'star',
    anonymous: true,
    name: '',
    image: { url: 'assets/unit4/aigc/dickinson_called_back.jpg', label: '午后白窗与微光' },
    doodle: null,
    demo: true
  },
  {
    id: 'demo-sunset-4',
    text: '我曾把每一次晚霞都看得很认真，把我想起来的时候，也可以去晒晒太阳。',
    author: '芳草年年 · 展厅示范',
    year: '2026',
    color: 'rose',
    font: 'longcang',
    ornament: 'sprig',
    anonymous: true,
    name: '',
    image: { url: 'assets/unit4/aigc/frost_lovers_quarrel.jpg', label: '金秋暖阳小径' },
    doodle: null,
    demo: true
  }
];

function valid(note) {
  return (
    note &&
    typeof note.id === 'string' &&
    typeof note.text === 'string' &&
    note.text.length <= 480 &&
    Object.hasOwn(colors, note.color) &&
    Object.hasOwn(fonts, note.font) &&
    Object.hasOwn(ornaments, note.ornament)
  );
}

function load() {
  try {
    const notes = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(notes) ? notes.filter(valid) : [];
  } catch {
    return [];
  }
}

const blank = () => ({
  color: 'ivory',
  font: 'serif',
  ornament: 'sprig',
  anonymous: true,
  text: '',
  name: '',
  image: null,
  doodle: null,
  imagery: '',
  prompt: ''
});
export { blank as blankNote };

/** Adapters expose async list/submit and a subscription returning an unsubscribe callback. */
export function createNoteService() {
  const listeners = new Set();
  const list = async () => [...load().reverse(), ...curatedDemos];
  function publish() {
    for (const listener of listeners) listener();
  }
  return {
    list,
    async submit(draft) {
      const text = String(draft.text ?? '').trim().slice(0, 220);
      if (!text) throw new Error('请先写下一句话。');
      const note = {
        ...blank(),
        id: crypto.randomUUID?.() ?? String(Date.now()),
        text,
        color: Object.hasOwn(colors, draft.color) ? draft.color : 'ivory',
        font: Object.hasOwn(fonts, draft.font) ? draft.font : 'serif',
        ornament: Object.hasOwn(ornaments, draft.ornament) ? draft.ornament : 'plain',
        anonymous: Boolean(draft.anonymous),
        name: draft.anonymous ? '' : String(draft.name ?? '').trim().slice(0, 18),
        image: draft.image ?? null,
        doodle: draft.doodle ?? null,
        imagery: String(draft.imagery ?? '').slice(0, 260),
        prompt: String(draft.prompt ?? '').slice(0, 1200),
        createdAt: new Date().toISOString()
      };
      const save = () => localStorage.setItem(key, JSON.stringify([...load(), note]));
      try {
        if (navigator.locks) await navigator.locks.request(key, save);
        else save();
      } catch {
        throw new Error('浏览器无法保存便签。请检查本地存储空间后重试。');
      }
      publish();
      return note;
    },
    subscribe(listener) {
      listeners.add(listener);
      const storage = e => {
        if (e.key === key || e.key === null) listener();
      };
      window.addEventListener('storage', storage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', storage);
      };
    }
  };
}

/** A transport can implement these methods with WebSocket or Socket.IO. */
export function createMultiplayerService({ demo = false } = {}) {
  const listeners = new Set();
  let timer = null;
  return {
    get status() {
      return demo ? 'demo' : 'offline';
    },
    get onlineCount() {
      return null;
    },
    async connect() {
      if (!demo || timer) return;
      const dispatch = () => {
        const t = performance.now() / 1000;
        for (const listener of listeners)
          listener([
            {
              id: 'debug-avatar',
              name: '调试人物',
              x: 28.25 + Math.sin(t * 0.38) * 1.2,
              z: 4.1,
              yaw: Math.cos(t * 0.38) > 0 ? -Math.PI / 2 : Math.PI / 2,
              walking: true
            }
          ]);
      };
      timer = setInterval(dispatch, 120);
      dispatch();
    },
    publishPose() {},
    onVisitors(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    disconnect() {
      clearInterval(timer);
      timer = null;
      for (const listener of listeners) listener([]);
    }
  };
}

export function createChatService({ demo = false } = {}) {
  const history = [],
    listeners = new Set();
  return {
    get status() {
      return demo ? 'demo' : 'offline';
    },
    async list() {
      return history.slice();
    },
    async send(name, text) {
      if (!demo) throw new Error('多人联机尚未接入。');
      const msg = {
        name: name.trim() || '本地访客',
        text: text.trim().slice(0, 240),
        time: new Date().toISOString()
      };
      if (!msg.text) return;
      history.push(msg);
      for (const cb of listeners) cb(msg);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}
