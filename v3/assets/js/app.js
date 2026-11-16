// V3 memakai data yang sama dengan versi lain, jadi isi undangan cukup diubah di satu tempat.
const DATA_FILE = '../data/wedding.json';
const ENV_FILE = '../config/public.env';
const GUEST_NAME_MAX = 60;
const PENDING_TEXT = 'Menyusul';

const MUSIC = {
  src: '../v2/assets/audio/canon-in-d-kevin-macleod.mp3',
  credit: 'Musik: "Canon in D Major" oleh Kevin MacLeod (incompetech.com), lisensi Creative Commons: By Attribution 3.0. Semua ilustrasi digambar khusus untuk undangan ini.',
};

// Path rumah gadang, dipakai untuk bingkai photobooth.
const HOUSE_ROOF = 'M0 150C30 135 45 80 22 2C60 70 100 100 140 104C165 95 175 70 162 30C190 80 230 96 262 92C285 80 298 40 300 0C302 40 315 80 338 92C370 96 410 80 438 30C425 70 435 95 460 104C500 100 540 70 578 2C555 80 570 135 600 150Z';
const HOUSE_BODY = 'M36 150H564V226H36Z';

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

let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function renderPeople(couple) {
  const template = document.getElementById('person-template');
  document.querySelectorAll('[data-person]').forEach((container) => {
    const person = couple[container.dataset.person];
    const node = template.content.cloneNode(true);
    node.querySelector('.person-initial').textContent = person.nickname.charAt(0);
    node.querySelector('.person-nick').textContent = person.nickname;
    node.querySelector('.person-name').textContent =
      person.title ? `${person.fullName}, ${person.title}` : person.fullName;
    node.querySelector('.person-parents').textContent =
      `${person.childOrder} dari Bapak ${person.father} dan Ibu ${person.mother}`;
    setOptionalText(node.querySelector('.person-origin'), person.origin);
    container.replaceChildren(node);
  });
}

function renderStory(story) {
  if (!story.chapters.length) {
    document.getElementById('cerita').hidden = true;
    return;
  }
  const nodes = story.chapters.map(({ title, text }) => {
    const item = document.createElement('li');
    item.dataset.anim = 'fade-left';
    const card = document.createElement('div');
    card.className = 'story-card';
    const heading = document.createElement('h3');
    const body = document.createElement('p');
    heading.textContent = title;
    body.textContent = text;
    card.append(heading, body);
    item.append(card);
    return item;
  });
  const list = document.getElementById('story');
  list.replaceChildren(...nodes);
  if (story.signature) {
    const sign = document.createElement('p');
    sign.className = 'story-sign';
    sign.dataset.anim = 'fade-up';
    sign.textContent = story.signature;
    list.after(sign);
  }
}

function dateParts(iso, timeZone) {
  const parts = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone,
  }).formatToParts(new Date(iso));
  const get = (type) => parts.find((part) => part.type === type)?.value || '';
  return { weekday: get('weekday'), day: get('day'), month: get('month'), year: get('year') };
}

function formatDate(iso, timeZone) {
  const { weekday, day, month, year } = dateParts(iso, timeZone);
  return `${weekday}, ${day} ${month} ${year}`;
}

function formatNumericDate(iso, timeZone) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone,
  }).format(new Date(iso)).replace(/\//g, ' · ');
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

function formatTimeRange(event, { timeZone, timeLabel }) {
  const start = formatTime(event.start, timeZone);
  if (event.end) return `${start} – ${formatTime(event.end, timeZone)} ${timeLabel}`;
  return event.endLabel ? `${start} ${timeLabel} – ${event.endLabel}` : `${start} ${timeLabel}`;
}

function renderEvents(events, schedule, title) {
  const template = document.getElementById('event-template');
  const { timeZone } = schedule;
  const nodes = events.map((event) => {
    const node = template.content.cloneNode(true);
    const hasSchedule = Boolean(event.start);
    const map = node.querySelector('.pill-map');
    node.querySelector('.pill-title').textContent = event.name;
    node.querySelector('.pill-date').textContent = hasSchedule ? formatDate(event.start, timeZone) : PENDING_TEXT;
    node.querySelector('.pill-time').textContent = hasSchedule ? formatTimeRange(event, schedule) : PENDING_TEXT;
    setOptionalText(node.querySelector('.pill-note'), event.note);
    node.querySelector('.pill-venue').textContent = event.venue || PENDING_TEXT;
    setOptionalText(node.querySelector('.pill-address'), event.address);
    if (event.mapsUrl) map.href = event.mapsUrl;
    else map.hidden = true;
    return node;
  });
  document.getElementById('events').replaceChildren(...nodes);

  const first = events[0];
  if (first.start) {
    const save = document.getElementById('save-date');
    save.href = calendarUrl(first, title);
    save.hidden = false;
  }
}

function startCountdown(targetIso) {
  const container = document.getElementById('countdown');
  const target = new Date(targetIso).getTime();
  const units = [['Hari', 86400], ['Jam', 3600], ['Min', 60], ['Det', 1]];
  const values = units.map(([label], index) => {
    if (index) {
      const separator = document.createElement('span');
      separator.className = 'countdown-sep';
      separator.textContent = ':';
      separator.setAttribute('aria-hidden', 'true');
      container.append(separator);
    }
    const unit = document.createElement('div');
    const value = document.createElement('strong');
    unit.className = 'countdown-unit';
    unit.append(value, label);
    container.append(unit);
    return value;
  });
  container.hidden = false;

  const tick = () => {
    let remaining = Math.floor((target - Date.now()) / 1000);
    if (remaining <= 0) {
      const done = document.createElement('p');
      done.className = 'countdown-done';
      done.textContent = 'Alhamdulillah, acara telah berlangsung.';
      container.replaceChildren(done);
      clearInterval(timer);
      return;
    }
    units.forEach(([, seconds], index) => {
      const text = String(Math.floor(remaining / seconds));
      remaining %= seconds;
      const value = values[index];
      if (value.textContent === text) return;
      value.textContent = text;
      value.classList.remove('tick');
      void value.offsetWidth; // Mengulang animasi ganti angka.
      value.classList.add('tick');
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

function renderGifts(accounts) {
  if (!accounts.length) {
    document.getElementById('hadiah').hidden = true;
    return;
  }
  const template = document.getElementById('gift-template');
  const nodes = accounts.map((account) => {
    const node = template.content.cloneNode(true);
    node.querySelector('.account-bank').textContent = account.bank;
    node.querySelector('.account-number').textContent = account.number;
    node.querySelector('.account-holder').textContent = `a.n ${account.holder}`;
    node.querySelector('.account-copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(account.number);
        showToast(`Nomor ${account.bank} tersalin`);
      } catch {
        showToast('Gagal menyalin, silakan salin manual');
      }
    });
    return node;
  });
  document.getElementById('gifts').replaceChildren(...nodes);
}

function setupRsvp(whatsapp, title, guest) {
  const form = document.getElementById('rsvp-form');
  const note = document.getElementById('rsvp-note');
  const message = form.elements.message;
  const chars = document.getElementById('rsvp-chars');
  if (guest) form.elements.name.value = guest;
  message.addEventListener('input', () => {
    chars.textContent = `(${message.value.length}/${message.maxLength})`;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!whatsapp) {
      note.textContent = 'Nomor WhatsApp penerima konfirmasi belum diatur.';
      note.hidden = false;
      return;
    }
    const lines = [
      `Assalamu'alaikum. Konfirmasi undangan ${title}`,
      `Nama: ${form.elements.name.value.trim()}`,
      `Kehadiran: ${form.elements.attend.value}`,
      `Jumlah: ${form.elements.count.value} orang`,
    ];
    if (message.value.trim()) lines.push(`Ucapan: ${message.value.trim()}`);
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
  audio.volume = 0.65;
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

/* ---------- Photobooth ---------- */

const BOOTH_FILTERS = [
  { name: 'Asli' },
  { name: 'Hangat', brightness: 1.05, saturate: 1.25, sepia: 0.25 },
  { name: 'Lembut', brightness: 1.08, contrast: 0.9, saturate: 0.9 },
  { name: 'Klasik', brightness: 0.95, contrast: 1.05, sepia: 0.55 },
  { name: 'Cerah', brightness: 1.12, contrast: 1.08, saturate: 1.2 },
  { name: 'Monokrom', contrast: 1.15, saturate: 0 },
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
function applyPixelFilter(ctx, width, height, f) {
  if (f.brightness === undefined && f.contrast === undefined && f.saturate === undefined && f.sepia === undefined) return;
  const image = ctx.getImageData(0, 0, width, height);
  const d = image.data;
  const b = f.brightness ?? 1;
  const c = f.contrast ?? 1;
  const s = f.saturate ?? 1;
  const a = 1 - (f.sepia ?? 0);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * b;
    let g = d[i + 1] * b;
    let bl = d[i + 2] * b;
    r = (r - 128) * c + 128;
    g = (g - 128) * c + 128;
    bl = (bl - 128) * c + 128;
    const r1 = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * bl;
    const g1 = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * bl;
    const b1 = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * bl;
    d[i] = (0.393 + 0.607 * a) * r1 + (0.769 - 0.769 * a) * g1 + (0.189 - 0.189 * a) * b1;
    d[i + 1] = (0.349 - 0.349 * a) * r1 + (0.686 + 0.314 * a) * g1 + (0.168 - 0.168 * a) * b1;
    d[i + 2] = (0.272 - 0.272 * a) * r1 + (0.534 - 0.534 * a) * g1 + (0.131 + 0.869 * a) * b1;
  }
  ctx.putImageData(image, 0, 0);
}

function drawBoothFrame(ctx, W, H, title, dateText) {
  const shade = ctx.createLinearGradient(0, H * 0.6, 0, H);
  shade.addColorStop(0, 'rgba(27,13,12,0)');
  shade.addColorStop(1, 'rgba(27,13,12,.88)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, H * 0.6, W, H * 0.4);

  ctx.strokeStyle = '#e2b866';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, W - 76, H - 76);
  ctx.globalAlpha = 1;

  // Motif pucuak rabuang di sepanjang tepi bawah.
  ctx.fillStyle = 'rgba(226,184,102,.85)';
  for (let x = 44; x < W - 44; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, H - 44);
    ctx.lineTo(x + 18, H - 70);
    ctx.lineTo(x + 36, H - 44);
    ctx.closePath();
    ctx.fill();
  }

  const houseWidth = 280;
  const scale = houseWidth / 600;
  const gold = ctx.createLinearGradient(0, H - 380, 0, H - 270);
  gold.addColorStop(0, '#f6dc9f');
  gold.addColorStop(1, '#a87c32');
  ctx.save();
  ctx.translate((W - houseWidth) / 2, H - 390);
  ctx.scale(scale, scale);
  ctx.fillStyle = gold;
  ctx.fill(new Path2D(HOUSE_ROOF));
  ctx.fill(new Path2D(HOUSE_BODY));
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,.6)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#f6dc9f';
  ctx.font = '96px "Pinyon Script", cursive';
  ctx.fillText(title, W / 2, H - 170);
  ctx.fillStyle = '#fbf3e4';
  ctx.font = '600 26px "Josefin Sans", sans-serif';
  ctx.fillText(dateText.toUpperCase().split('').join(String.fromCharCode(8202)), W / 2, H - 112);
  ctx.shadowBlur = 0;
}

function setupPhotobooth(title, dateText) {
  const stage = document.getElementById('booth-stage');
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
  const flash = document.getElementById('booth-flash');

  document.getElementById('booth-frame-names').textContent = title;
  document.getElementById('booth-frame-date').textContent = dateText;

  let stream = null;
  let current = BOOTH_FILTERS[0];
  let resultUrl = null;
  let resultBlob = null;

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

  const showLive = () => {
    stage.classList.remove('has-result');
    result.hidden = true;
    video.hidden = false;
    idle.hidden = true;
    filters.hidden = false;
    shotButton.hidden = false;
    startButton.hidden = true;
    download.hidden = true;
    share.hidden = true;
    retake.hidden = true;
  };

  const stopCamera = () => {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
  };

  startButton.addEventListener('click', async () => {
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
      showLive();
      note.textContent = 'Pilih filter, lalu tekan tombol bulat untuk mengambil foto.';
    } catch (error) {
      note.textContent = error.name === 'NotAllowedError'
        ? 'Izin kamera ditolak. Izinkan akses kamera di pengaturan browser, lalu coba lagi.'
        : 'Kamera tidak dapat dibuka. Pastikan tidak sedang dipakai aplikasi lain.';
    } finally {
      startButton.disabled = false;
    }
  });

  const countdown = async () => {
    for (const number of [3, 2, 1]) {
      count.textContent = number;
      count.classList.remove('pop');
      void count.offsetWidth;
      count.classList.add('pop');
      await new Promise((resolve) => { setTimeout(resolve, 900); });
    }
    count.textContent = '';
  };

  shotButton.addEventListener('click', async () => {
    shotButton.disabled = true;
    await countdown();
    flash.classList.remove('go');
    void flash.offsetWidth;
    flash.classList.add('go');

    const W = 900;
    const H = 1200;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const scale = Math.max(W / vw, H / vh);
    const sw = W / scale;
    const sh = H / scale;
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, W, H);
    ctx.restore();
    applyPixelFilter(ctx, W, H, current);
    await document.fonts.load('96px "Pinyon Script"').catch(() => {});
    drawBoothFrame(ctx, W, H, title, dateText);

    resultBlob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.92); });
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = URL.createObjectURL(resultBlob);
    result.src = resultUrl;
    download.href = resultUrl;

    stage.classList.add('has-result');
    result.hidden = false;
    video.hidden = true;
    filters.hidden = true;
    shotButton.hidden = true;
    shotButton.disabled = false;
    download.hidden = false;
    retake.hidden = false;
    const file = new File([resultBlob], 'swafoto-pernikahan.jpg', { type: 'image/jpeg' });
    share.hidden = !navigator.canShare?.({ files: [file] });
    stopCamera();
    note.textContent = 'Foto siap. Simpan atau bagikan sebagai kenang-kenangan.';
  });

  share.addEventListener('click', async () => {
    const file = new File([resultBlob], 'swafoto-pernikahan.jpg', { type: 'image/jpeg' });
    try {
      await navigator.share({ files: [file], title: `The Wedding of ${title}` });
    } catch (error) {
      if (error.name !== 'AbortError') showToast('Gagal membagikan foto');
    }
  });

  retake.addEventListener('click', () => {
    startButton.click();
  });
}

function setupReveal() {
  const elements = document.querySelectorAll('[data-anim]');
  if (!('IntersectionObserver' in window) || REDUCED_MOTION) {
    elements.forEach((element) => element.classList.add('in'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  elements.forEach((element) => observer.observe(element));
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
  document.body.classList.add('is-open');
  cover.classList.add('is-open');
  if (focus) document.getElementById('content').focus({ preventScroll: true });
  setTimeout(() => { cover.hidden = true; }, REDUCED_MOTION ? 0 : 1300);
}

async function init() {
  const openButton = document.getElementById('open-invitation');
  openButton.disabled = true;
  const guest = getGuestName();
  if (guest) document.getElementById('guest-name').textContent = guest;

  try {
    const data = await loadFile(DATA_FILE, 'json');
    const { bride, groom } = data.couple;
    const title = `${bride.nickname} & ${groom.nickname}`;
    const firstEvent = data.events[0];
    const { timeZone } = data.schedule;
    const longDate = firstEvent.start ? formatDate(firstEvent.start, timeZone) : 'Tanggal segera diumumkan';

    document.title = `The Wedding of ${title}`;
    document.getElementById('cover-names').textContent = title;
    document.getElementById('closing-names').textContent = title;
    document.getElementById('cover-date').textContent = longDate;
    document.getElementById('music-credit').textContent = MUSIC.credit;

    await bindText();
    renderPeople(data.couple);
    renderStory(data.story);
    renderEvents(data.events, data.schedule, title);
    renderGuestInfo(data.guestInfo.items);
    renderGifts(data.gifts.accounts);
    setupRsvp(data.rsvp.whatsapp, title, guest);
    setupPhotobooth(title, longDate);
    document.getElementById('booth-open').addEventListener('click', (event) => {
      event.currentTarget.hidden = true;
      document.getElementById('booth').hidden = false;
      document.getElementById('booth-start').click();
    });
    if (firstEvent.start) startCountdown(firstEvent.start);
    const playMusic = setupMusic(MUSIC.src);
    setupReveal();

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
