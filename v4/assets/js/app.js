// V3 memakai data yang sama dengan versi lain, jadi isi undangan cukup diubah di satu tempat.
const DATA_FILE = '../data/wedding.json';
const ENV_FILE = '../config/public.env';
const GUEST_NAME_MAX = 60;
const PENDING_TEXT = 'Menyusul';
const SVG_NS = 'http://www.w3.org/2000/svg';

const MUSIC = {
  src: '../v2/assets/audio/canon-in-d-kevin-macleod.mp3',
  credit: 'Musik: "Canon in D Major" oleh Kevin MacLeod (incompetech.com), lisensi Creative Commons: By Attribution 3.0.',
};

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const fileCache = new Map();

function loadFile(file, parse) {
  if (!fileCache.has(file)) {
    fileCache.set(file, fetch(file).then((response) => {
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      return response[parse]();
    }));
  }
  return fileCache.get(file);
}

async function getJson(file, key) {
  const data = await loadFile(file, 'json');
  return key.split('.').reduce((value, part) => value?.[part], data);
}

async function getEnv(file, key) {
  const text = await loadFile(file, 'text');
  const line = text.split(/\r?\n/).find((row) => row.startsWith(`${key}=`));
  return line?.slice(key.length + 1).trim();
}

function setOptionalText(element, text) {
  element.textContent = text || '';
  element.hidden = !text;
}

async function bindText() {
  const elements = [...document.querySelectorAll('[data-key]')];
  await Promise.all(elements.map(async (element) => {
    setOptionalText(element, await getJson(DATA_FILE, element.dataset.key));
  }));
}

/* ---------- Sulur sirih: digambar dengan kode agar tiap sulur sedikit berbeda ---------- */

// Angka acak yang berulang sama untuk benih yang sama, supaya gambar tidak berubah tiap dimuat.
function seededRandom(seed) {
  let state = seed % 2147483647 || 1;
  return (min = 0, max = 1) => {
    state = (state * 16807) % 2147483647;
    return min + (state / 2147483647) * (max - min);
  };
}

function svgNode(name, attributes = {}) {
  const node = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

const n = (value) => Number(value.toFixed(1));

// Garis halus yang melewati semua titik (Catmull-Rom menjadi kurva Bezier).
function smoothPath(points) {
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} `
      + `${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return d;
}

// Daun sirih: berbentuk hati dengan ujung runcing dan urat melengkung dari pangkal.
function sirihLeaf(size, random, delay) {
  const L = size;
  const left = random(0.86, 1.12);
  const right = random(0.86, 1.12);
  const tip = random(-0.1, 0.1) * L;
  const base = -0.22 * L;
  const blade = `M0 ${n(base)}C${n(-0.52 * L * left)} ${n(0.0 * L)} ${n(-0.8 * L * left)} ${n(-0.66 * L)} ${n(tip)} ${n(-1.26 * L)}`
    + `C${n(0.8 * L * right)} ${n(-0.66 * L)} ${n(0.52 * L * right)} ${n(0.0 * L)} 0 ${n(base)}Z`;
  const veins = `M0 ${n(base)}Q${n(tip * 0.3)} ${n(-0.7 * L)} ${n(tip)} ${n(-1.2 * L)}`
    + `M0 ${n(base - 0.03 * L)}C${n(-0.3 * L * left)} ${n(-0.34 * L)} ${n(-0.38 * L * left)} ${n(-0.76 * L)} ${n(tip - 0.1 * L)} ${n(-1.03 * L)}`
    + `M0 ${n(base - 0.03 * L)}C${n(0.3 * L * right)} ${n(-0.34 * L)} ${n(0.38 * L * right)} ${n(-0.76 * L)} ${n(tip + 0.1 * L)} ${n(-1.03 * L)}`;

  const leaf = svgNode('g', { class: 'leaf', style: `--t:${delay.toFixed(2)}` });
  const sway = svgNode('g', { class: 'sway', style: `--t:${random().toFixed(2)}` });
  // Warna sengaja sedikit bergeser dari garisnya, seperti hasil cetak tangan.
  sway.append(
    svgNode('path', { class: random() < 0.3 ? 'leaf-fill light' : 'leaf-fill', d: blade, transform: `translate(${n(random(0.6, 2))} ${n(random(0.4, 1.6))})` }),
    svgNode('path', { class: 'leaf-line', d: `M0 0Q${n(0.06 * L)} ${n(-0.1 * L)} 0 ${n(base)}${blade}` }),
    svgNode('path', { class: 'leaf-vein', d: veins }),
  );
  leaf.append(sway);
  return leaf;
}

// Menggambar satu sulur: batang melewati titik-titik, daun berselang kiri dan kanan.
function addVine(svg, points, { leaves, size, seed, from = 0.08, to = 0.97, curl = true, delay = 0 }) {
  const random = seededRandom(seed);
  const group = svgNode('g', { filter: 'url(#ink)' });
  const stem = svgNode('path', { class: 'stem', pathLength: 1, d: smoothPath(points), style: `--t:${delay}` });
  group.append(stem);
  svg.append(group);

  const length = stem.getTotalLength();
  const placed = [];
  for (let i = 0; i < leaves; i += 1) {
    const t = from + ((i + random(0.3, 0.7)) / leaves) * (to - from);
    const point = stem.getPointAtLength(t * length);
    const ahead = stem.getPointAtLength(Math.min(length, t * length + 2));
    const heading = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
    const side = i % 2 ? 1 : -1;
    const holder = svgNode('g', {
      transform: `translate(${n(point.x)} ${n(point.y)}) rotate(${n(heading + 90 + side * random(48, 78))})`,
    });
    const leaf = sirihLeaf(size * random(0.78, 1.15), random, delay / 2.6 + t * 0.9);
    holder.append(leaf);
    group.append(holder);
    placed.push({ leaf, t });
  }

  if (curl) {
    // Sulur kecil yang menggulung di ujung batang.
    const end = stem.getPointAtLength(length);
    const before = stem.getPointAtLength(length - 2);
    const heading = Math.atan2(end.y - before.y, end.x - before.x) * 180 / Math.PI;
    const r = size * 0.32;
    group.append(svgNode('path', {
      class: 'stem thin',
      pathLength: 1,
      style: `--t:${delay + 2.2}`,
      transform: `translate(${n(end.x)} ${n(end.y)}) rotate(${n(heading)})`,
      d: `M0 0C${n(r)} ${n(-r * 0.3)} ${n(r * 1.8)} ${n(r * 0.5)} ${n(r * 1.2)} ${n(r * 1.3)}C${n(r * 0.7)} ${n(r * 1.9)} ${n(r * 0.1)} ${n(r * 1.3)} ${n(r * 0.6)} ${n(r * 0.8)}`,
    }));
  }
  return { stem, leaves: placed };
}

function drawCoverVine() {
  const svg = document.getElementById('cover-vine');
  addVine(svg, [[-12, 128], [38, 76], [108, 52], [188, 66], [262, 44], [332, 62], [404, 30]], { leaves: 9, size: 36, seed: 7 });
  addVine(svg, [[46, 72], [26, 132], [36, 196], [22, 258]], { leaves: 4, size: 28, seed: 19, from: 0.25, delay: 0.5 });
  addVine(svg, [[402, 742], [342, 786], [262, 798], [184, 782], [112, 804], [42, 788], [-12, 816]], { leaves: 9, size: 36, seed: 31, delay: 0.3 });
  addVine(svg, [[346, 786], [368, 726], [356, 664], [370, 606]], { leaves: 4, size: 28, seed: 43, from: 0.25, delay: 0.8 });
}

function drawSprigs() {
  document.querySelectorAll('.sprig').forEach((svg) => {
    const seed = Number(svg.dataset.sprig);
    const random = seededRandom(seed);
    const points = [[14, 34 + random(-6, 6)], [58, 30 + random(-8, 8)], [104, 34 + random(-8, 8)], [150, 28 + random(-8, 8)], [186, 32 + random(-6, 6)]];
    addVine(svg, points, { leaves: 6, size: 15, seed, from: 0.06, to: 0.92 });
  });
}

// Sulur di tepi cerita: panjangnya mengikuti tinggi teks dan terisi seiring bacaan.
let storyVine = null;
function drawStoryVine() {
  const wrap = document.getElementById('story-wrap');
  const svg = document.getElementById('story-vine');
  const height = wrap.offsetHeight;
  if (!height) return;
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 40 ${height}`);
  const random = seededRandom(53);
  const points = [];
  for (let y = 4, i = 0; y < height - 30; y += 64, i += 1) points.push([20 + (i % 2 ? 7 : -7) + random(-2, 2), y]);
  points.push([20, height - 30]);
  storyVine = addVine(svg, points, { leaves: Math.max(4, Math.round(height / 90)), size: 14, seed: 53, from: 0.03, to: 0.97 });
  updateStoryVine();
}

function updateStoryVine() {
  if (!storyVine) return;
  const rect = document.getElementById('story-wrap').getBoundingClientRect();
  const progress = REDUCED_MOTION ? 1 : Math.min(1, Math.max(0, (window.innerHeight * 0.72 - rect.top) / rect.height));
  storyVine.stem.style.strokeDashoffset = String(1 - progress);
  storyVine.leaves.forEach(({ leaf, t }) => leaf.classList.toggle('on', progress >= t));
}

function setupInkReveal() {
  const targets = document.querySelectorAll('.sprig, .house');
  if (!('IntersectionObserver' in window) || REDUCED_MOTION) {
    targets.forEach((target) => target.classList.add('drawn'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('drawn');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.4 });
  targets.forEach((target) => observer.observe(target));
}

/* ---------- Isi undangan ---------- */

function renderNames(element, bride, groom) {
  const parts = [[bride, ''], ['&', 'amp'], [groom, '']].map(([text, className]) => {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  });
  element.replaceChildren(...parts);
}

function renderPeople(couple) {
  const template = document.getElementById('person-template');
  document.querySelectorAll('[data-person]').forEach((container) => {
    const person = couple[container.dataset.person];
    const node = template.content.cloneNode(true);
    node.querySelector('.person-name').textContent =
      person.title ? `${person.fullName}, ${person.title}` : person.fullName;
    node.querySelector('.person-parents').textContent =
      `${person.childOrder} dari Bapak ${person.father} dan Ibu ${person.mother}`;
    setOptionalText(node.querySelector('.person-origin'), person.origin);
    container.replaceChildren(node);
  });
}

function renderStory(chapters) {
  if (!chapters.length) {
    document.getElementById('cerita').hidden = true;
    return;
  }
  const nodes = chapters.map(({ title, text }) => {
    const chapter = document.createElement('div');
    chapter.className = 'chapter';
    const heading = document.createElement('h3');
    const body = document.createElement('p');
    heading.textContent = title;
    body.textContent = text;
    chapter.append(heading, body);
    return chapter;
  });
  document.getElementById('story').replaceChildren(...nodes);
}

function formatDate(iso, timeZone) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone,
  }).format(new Date(iso));
}

function formatTime(iso, timeZone) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone,
  }).format(new Date(iso));
}

function calendarDate(iso) {
  return new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function calendarUrl(event, title) {
  const end = event.end || new Date(new Date(event.start).getTime() + 2 * 3600 * 1000).toISOString();
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${event.name} ${title}`,
    dates: `${calendarDate(event.start)}/${calendarDate(end)}`,
    location: `${event.venue}, ${event.address}`,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

function renderEvents(events, { timeZone, timeLabel }, title) {
  const template = document.getElementById('event-template');
  const nodes = events.map((event) => {
    const node = template.content.cloneNode(true);
    const hasSchedule = Boolean(event.start);
    const time = node.querySelector('.event-time');
    const map = node.querySelector('.event-map');
    const calendar = node.querySelector('.event-calendar');

    if (hasSchedule) {
      const ending = event.end ? `sampai ${formatTime(event.end, timeZone)}` : event.endLabel ? `sampai ${event.endLabel}` : '';
      const zone = document.createElement('small');
      zone.textContent = [timeLabel, ending].filter(Boolean).join(', ');
      time.append(formatTime(event.start, timeZone), zone);
    } else {
      time.textContent = PENDING_TEXT;
    }
    node.querySelector('.event-name').textContent = event.name;
    setOptionalText(node.querySelector('.event-note'), event.note);
    node.querySelector('.event-venue').textContent = event.venue || PENDING_TEXT;
    setOptionalText(node.querySelector('.event-address'), event.address);

    if (event.mapsUrl) map.href = event.mapsUrl;
    else map.hidden = true;
    if (hasSchedule) calendar.href = calendarUrl(event, title);
    else calendar.hidden = true;
    node.querySelector('.event-links').hidden = !event.mapsUrl && !hasSchedule;
    return node;
  });
  document.getElementById('events').replaceChildren(...nodes);
}

// Hitung mundur ditulis sebagai kalimat biasa: "27 hari 12 jam 34 menit 50 detik lagi".
function startCountdown(targetIso) {
  const container = document.getElementById('countdown');
  const target = new Date(targetIso).getTime();
  const units = [['hari', 86400], ['jam', 3600], ['menit', 60], ['detik', 1]];
  const values = units.map(([label]) => {
    const value = document.createElement('b');
    container.append(value, ` ${label} `);
    return value;
  });
  container.append('lagi');
  container.hidden = false;

  const tick = () => {
    let remaining = Math.floor((target - Date.now()) / 1000);
    if (remaining <= 0) {
      container.textContent = 'Alhamdulillah, acara telah berlangsung.';
      clearInterval(timer);
      return;
    }
    units.forEach(([, seconds], index) => {
      values[index].textContent = String(Math.floor(remaining / seconds));
      remaining %= seconds;
    });
  };
  const timer = setInterval(tick, 1000);
  tick();
}

function renderGuestInfo(items) {
  const nodes = items.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  });
  document.getElementById('guest-info').replaceChildren(...nodes);
}

// Rekening dikelompokkan per pemilik agar mudah dicari.
function renderGifts(accounts) {
  if (!accounts.length) {
    document.getElementById('hadiah').hidden = true;
    return;
  }
  const groups = new Map();
  accounts.forEach((account) => {
    if (!groups.has(account.holder)) groups.set(account.holder, []);
    groups.get(account.holder).push(account);
  });

  const nodes = [...groups].map(([holder, list]) => {
    const group = document.createElement('div');
    group.className = 'ledger-group';
    const heading = document.createElement('h3');
    heading.textContent = holder;
    group.append(heading);

    list.forEach((account) => {
      const row = document.createElement('div');
      row.className = 'ledger-row';
      const detail = document.createElement('div');
      const bank = document.createElement('p');
      const number = document.createElement('p');
      bank.className = 'ledger-bank';
      bank.textContent = account.bank;
      number.className = 'ledger-number';
      number.textContent = account.number.replace(/(\d{4})(?=\d)/g, '$1 ');
      detail.append(bank, number);

      const button = document.createElement('button');
      button.className = 'btn-quiet';
      button.type = 'button';
      button.textContent = 'Salin';
      button.setAttribute('aria-label', `Salin nomor ${account.bank} atas nama ${holder}`);
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(account.number);
          button.textContent = 'Tersalin';
        } catch {
          button.textContent = 'Gagal';
        }
        setTimeout(() => { button.textContent = 'Salin'; }, 2000);
      });
      row.append(detail, button);
      group.append(row);
    });
    return group;
  });
  document.getElementById('gifts').replaceChildren(...nodes);
}

function setupRsvp(whatsapp, title, guest) {
  const form = document.getElementById('rsvp-form');
  const note = document.getElementById('rsvp-note');
  const count = form.elements.count;
  if (guest) form.elements.name.value = guest;

  form.querySelectorAll('[data-step]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = Number(count.value || 1) + Number(button.dataset.step);
      count.value = Math.min(Number(count.max), Math.max(Number(count.min), next));
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!whatsapp) {
      note.textContent = 'Nomor WhatsApp penerima konfirmasi belum diatur.';
      note.hidden = false;
      return;
    }
    const message = form.elements.message.value.trim();
    const lines = [
      `Assalamu'alaikum. Konfirmasi undangan ${title}`,
      `Nama: ${form.elements.name.value.trim()}`,
      `Kehadiran: ${form.elements.attend.value}`,
      `Jumlah: ${count.value} orang`,
    ];
    if (message) lines.push(`Ucapan: ${message}`);
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });
}

function setupMusic(src) {
  const audio = document.getElementById('music');
  const toggle = document.getElementById('music-toggle');
  if (!src) return () => {};

  const play = () => audio.play().catch((error) => console.warn('Musik tidak dapat diputar:', error));
  const setState = (isPlaying) => {
    toggle.setAttribute('aria-pressed', String(isPlaying));
    toggle.setAttribute('aria-label', isPlaying ? 'Matikan musik' : 'Nyalakan musik');
  };

  audio.src = src;
  audio.volume = 0.6;
  audio.addEventListener('play', () => setState(true));
  audio.addEventListener('pause', () => setState(false));
  audio.addEventListener('error', () => { toggle.hidden = true; });
  toggle.addEventListener('click', () => {
    if (audio.paused) play();
    else audio.pause();
  });

  let resumeOnReturn = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resumeOnReturn = !audio.paused;
      audio.pause();
    } else if (resumeOnReturn) {
      play();
    }
  });

  toggle.hidden = false;
  return play;
}

/* ---------- Foto kenangan (polaroid) ---------- */

const BOOTH_FILTERS = [
  { name: 'Asli' },
  { name: 'Hangat', brightness: 1.05, saturate: 1.2, sepia: 0.25 },
  { name: 'Lembut', brightness: 1.08, contrast: 0.9, saturate: 0.9 },
  { name: 'Klasik', brightness: 0.96, contrast: 1.05, sepia: 0.5 },
  { name: 'Hitam putih', contrast: 1.12, saturate: 0 },
];

function cssFilter(f) {
  return [
    f.brightness !== undefined && `brightness(${f.brightness})`,
    f.contrast !== undefined && `contrast(${f.contrast})`,
    f.saturate !== undefined && `saturate(${f.saturate})`,
    f.sepia !== undefined && `sepia(${f.sepia})`,
  ].filter(Boolean).join(' ') || 'none';
}

// Filter diterapkan per piksel (urutan sama dengan CSS) karena tidak semua browser mendukung ctx.filter.
function applyPixelFilter(ctx, x, y, width, height, f) {
  if (Object.keys(f).length === 1) return;
  const image = ctx.getImageData(x, y, width, height);
  const d = image.data;
  const b = f.brightness ?? 1;
  const c = f.contrast ?? 1;
  const s = f.saturate ?? 1;
  const a = 1 - (f.sepia ?? 0);
  for (let i = 0; i < d.length; i += 4) {
    const r = (d[i] * b - 128) * c + 128;
    const g = (d[i + 1] * b - 128) * c + 128;
    const bl = (d[i + 2] * b - 128) * c + 128;
    const r1 = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * bl;
    const g1 = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * bl;
    const b1 = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * bl;
    d[i] = (0.393 + 0.607 * a) * r1 + (0.769 - 0.769 * a) * g1 + (0.189 - 0.189 * a) * b1;
    d[i + 1] = (0.349 - 0.349 * a) * r1 + (0.686 + 0.314 * a) * g1 + (0.168 - 0.168 * a) * b1;
    d[i + 2] = (0.272 - 0.272 * a) * r1 + (0.534 - 0.534 * a) * g1 + (0.131 + 0.869 * a) * b1;
  }
  ctx.putImageData(image, x, y);
}

function setupPhotobooth(title, dateText) {
  const video = document.getElementById('booth-video');
  const result = document.getElementById('booth-result');
  const idle = document.getElementById('booth-idle');
  const filters = document.getElementById('booth-filters');
  const startButton = document.getElementById('booth-start');
  const shotButton = document.getElementById('booth-shot');
  const download = document.getElementById('booth-download');
  const share = document.getElementById('booth-share');
  const retake = document.getElementById('booth-retake');
  const note = document.getElementById('booth-note');
  const count = document.getElementById('booth-count');
  const caption = `${title}, ${dateText.replace(/^[^,]+, /, '')}`;
  document.getElementById('polaroid-caption').textContent = caption;

  let stream = null;
  let current = BOOTH_FILTERS[0];
  let resultUrl = null;
  let resultFile = null;

  const filterButtons = BOOTH_FILTERS.map((filter) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(filter === current));
    button.textContent = filter.name;
    button.addEventListener('click', () => {
      current = filter;
      video.style.filter = cssFilter(filter);
      filterButtons.forEach((other) => other.setAttribute('aria-checked', String(other === button)));
    });
    return button;
  });
  filters.replaceChildren(...filterButtons);

  const show = (state) => {
    const live = state === 'live';
    const done = state === 'done';
    video.hidden = !live;
    idle.hidden = live || done;
    result.hidden = !done;
    filters.hidden = !live;
    shotButton.hidden = !live;
    startButton.hidden = live || done;
    download.hidden = !done;
    retake.hidden = !done;
    share.hidden = !done || !navigator.canShare?.({ files: [resultFile] });
  };

  const openCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      note.textContent = 'Kamera tidak tersedia di browser ini. Coba buka lewat Google Chrome atau Safari terbaru.';
      return;
    }
    startButton.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      show('live');
      note.textContent = '';
    } catch (error) {
      note.textContent = error.name === 'NotAllowedError'
        ? 'Izin kamera ditolak. Izinkan akses kamera di pengaturan browser, lalu coba lagi.'
        : 'Kamera tidak dapat dibuka. Pastikan tidak sedang dipakai aplikasi lain.';
    } finally {
      startButton.disabled = false;
    }
  };

  startButton.addEventListener('click', openCamera);
  retake.addEventListener('click', openCamera);

  shotButton.addEventListener('click', async () => {
    shotButton.disabled = true;
    for (const number of [3, 2, 1]) {
      count.textContent = number;
      await new Promise((resolve) => { setTimeout(resolve, 800); });
    }
    count.textContent = '';

    // Ukuran dan posisi foto sama dengan bingkai polaroid di halaman.
    const W = 1000;
    const H = 1220;
    const photo = { x: 60, y: 60, w: 880, h: 940 };
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fbfbf6';
    ctx.fillRect(0, 0, W, H);

    const scale = Math.max(photo.w / video.videoWidth, photo.h / video.videoHeight);
    const sw = photo.w / scale;
    const sh = photo.h / scale;
    ctx.save();
    ctx.translate(photo.x + photo.w, photo.y);
    ctx.scale(-1, 1);
    ctx.drawImage(video, (video.videoWidth - sw) / 2, (video.videoHeight - sh) / 2, sw, sh, 0, 0, photo.w, photo.h);
    ctx.restore();
    applyPixelFilter(ctx, photo.x, photo.y, photo.w, photo.h, current);

    await document.fonts.load('56px "Kalam"').catch(() => {});
    ctx.fillStyle = '#1f2d26';
    ctx.textAlign = 'center';
    ctx.font = '50px "Kalam", cursive';
    ctx.fillText(caption, W / 2, 1125);

    const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.92); });
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = URL.createObjectURL(blob);
    resultFile = new File([blob], 'swafoto-pernikahan.jpg', { type: 'image/jpeg' });
    result.src = resultUrl;
    download.href = resultUrl;

    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    shotButton.disabled = false;
    show('done');
  });

  share.addEventListener('click', async () => {
    try {
      await navigator.share({ files: [resultFile], title: `Pernikahan ${title}` });
    } catch (error) {
      if (error.name !== 'AbortError') note.textContent = 'Foto tidak dapat dibagikan dari browser ini. Simpan fotonya, lalu bagikan dari galeri.';
    }
  });
}

/* ---------- Mulai ---------- */

function getGuestName() {
  const name = new URLSearchParams(window.location.search).get('to');
  return name ? name.trim().slice(0, GUEST_NAME_MAX) : '';
}

let opened = false;
function openInvitation({ focus = true } = {}) {
  if (opened) return;
  opened = true;
  const cover = document.getElementById('cover');
  document.body.classList.remove('is-locked');
  cover.classList.add('is-open');
  if (focus) document.getElementById('content').focus({ preventScroll: true });
  setTimeout(() => { cover.hidden = true; }, REDUCED_MOTION ? 0 : 1250);
}

async function init() {
  const openButton = document.getElementById('open-invitation');
  openButton.disabled = true;
  const guest = getGuestName();
  if (guest) document.getElementById('guest-name').textContent = guest;

  drawCoverVine();
  requestAnimationFrame(() => document.getElementById('cover-vine').classList.add('drawn'));

  try {
    const data = await loadFile(DATA_FILE, 'json');
    const { bride, groom } = data.couple;
    const title = `${bride.nickname} & ${groom.nickname}`;
    const firstEvent = data.events[0];
    const { timeZone } = data.schedule;
    const dateText = firstEvent.start ? formatDate(firstEvent.start, timeZone) : 'Tanggal segera diumumkan';

    document.title = `Pernikahan ${title}`;
    renderNames(document.getElementById('cover-names'), bride.nickname, groom.nickname);
    renderNames(document.getElementById('closing-names'), bride.nickname, groom.nickname);
    document.getElementById('cover-date').textContent = dateText;
    document.getElementById('event-day').textContent = dateText;
    document.getElementById('music-credit').textContent = MUSIC.credit;

    await bindText();
    renderPeople(data.couple);
    renderStory(data.story.chapters);
    renderEvents(data.events, data.schedule, title);
    renderGuestInfo(data.guestInfo.items);
    renderGifts(data.gifts.accounts);
    setupRsvp(data.rsvp.whatsapp, title, guest);
    setupPhotobooth(title, dateText);
    if (firstEvent.start) startCountdown(firstEvent.start);
    const playMusic = setupMusic(MUSIC.src);

    drawSprigs();
    setupInkReveal();
    // Tinggi cerita baru pasti setelah huruf selesai dimuat.
    document.fonts.ready.then(drawStoryVine);
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(drawStoryVine, 200);
    });
    window.addEventListener('scroll', () => requestAnimationFrame(updateStoryVine), { passive: true });

    const draft = await getEnv(ENV_FILE, 'DRAFT_MODE').catch(() => 'false');
    document.getElementById('draft-banner').hidden = draft !== 'true';

    openButton.disabled = false;
    openButton.addEventListener('click', () => {
      playMusic(); // Browser hanya mengizinkan suara setelah tamu menekan tombol.
      openInvitation();
    });

    const section = document.getElementById(window.location.hash.slice(1));
    if (section) {
      openInvitation({ focus: false });
      section.scrollIntoView();
    }
  } catch (error) {
    console.error(error);
    openButton.hidden = true;
    const message = document.getElementById('load-error');
    message.textContent = window.location.protocol === 'file:'
      ? 'Buka undangan lewat server lokal atau link GitHub Pages, bukan langsung dari file.'
      : 'Isi undangan gagal dimuat. Silakan muat ulang halaman ini.';
    message.hidden = false;
  }
}

init();
