// Ilustrasi V3 digambar dengan kode: pohon, kelapa, gunung, rumah gadang, dan rangkaian bunga
// bergaya lukisan toile merah. Semua gambar dibuat sendiri, tidak memakai berkas dari pihak lain.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (name, attrs = {}, parent) => {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (parent) parent.append(node);
    return node;
  };
  const f = (value) => Number(value.toFixed(1));

  // Angka acak yang selalu sama untuk benih yang sama, agar gambar tidak berubah tiap dimuat.
  const seeded = (seed) => {
    let state = seed;
    return (min = 0, max = 1) => {
      state = (state * 16807) % 2147483647;
      return min + (state / 2147483647) * (max - min);
    };
  };

  const RED = ['#6e1010', '#861b1b', '#a23434', '#7a1515'];
  const PINK = ['#c98080', '#d9a0a0', '#e6bcbc', '#cf9090'];
  const ROOF = 'M0 150C30 135 45 80 22 2C60 70 100 100 140 104C165 95 175 70 162 30C190 80 230 96 262 92C285 80 298 40 300 0C302 40 315 80 338 92C370 96 410 80 438 30C425 70 435 95 460 104C500 100 540 70 578 2C555 80 570 135 600 150Z';

  // Segumpal daun: lingkaran bertumpuk dengan bintik terang, seperti arsiran lukisan toile.
  function foliage(parent, rnd, cx, cy, radius, palette) {
    const count = Math.round(radius * 1.7) + 10;
    for (let i = 0; i < count; i += 1) {
      const angle = rnd(0, Math.PI * 2);
      const distance = rnd(0, radius) * rnd(0.5, 1);
      el('circle', {
        cx: f(cx + Math.cos(angle) * distance * 1.25),
        cy: f(cy + Math.sin(angle) * distance * 0.8),
        r: f(radius * rnd(0.1, 0.22)),
        fill: palette[Math.floor(rnd(0, palette.length))],
      }, parent);
    }
    for (let i = 0; i < count / 2; i += 1) {
      const angle = rnd(0, Math.PI * 2);
      const distance = rnd(0, radius);
      el('circle', {
        cx: f(cx + Math.cos(angle) * distance * 1.2),
        cy: f(cy + Math.sin(angle) * distance * 0.75),
        r: f(rnd(0.5, 1.2)),
        fill: '#fbeedd',
        opacity: f(rnd(0.35, 0.7)),
      }, parent);
    }
  }

  // Pohon rindang: batang melengkung, dahan menyebar, dan gumpalan daun di tiap ujung dahan.
  function tree(symbol, seed, palette) {
    const rnd = seeded(seed);
    const trunk = palette[0];
    const baseX = 110;
    const topX = 110 + rnd(-18, 18);
    el('path', {
      d: `M${baseX - 7} 300C${baseX - 3} 240 ${topX - 12} 200 ${topX - 3} 120L${topX + 3} 120C${topX + 8} 200 ${baseX + 5} 240 ${baseX + 8} 300Z`,
      fill: trunk,
    }, symbol);
    const branches = 9;
    for (let i = 0; i < branches; i += 1) {
      const side = i % 2 ? 1 : -1;
      const startY = 250 - i * 17;
      const startX = baseX + (topX - baseX) * ((300 - startY) / 180);
      const endX = startX + side * rnd(38, 92);
      const endY = startY - rnd(30, 80);
      el('path', {
        d: `M${f(startX)} ${f(startY)}Q${f(startX + side * 20)} ${f(startY - 34)} ${f(endX)} ${f(endY)}`,
        fill: 'none',
        stroke: trunk,
        'stroke-width': f(rnd(1.6, 3.4)),
        'stroke-linecap': 'round',
      }, symbol);
      foliage(symbol, rnd, endX, endY, rnd(18, 28), palette);
      foliage(symbol, rnd, (startX + endX) / 2 + side * 8, (startY + endY) / 2 - 16, rnd(13, 20), palette);
      foliage(symbol, rnd, endX + side * rnd(8, 22), endY + rnd(6, 20), rnd(10, 16), palette);
    }
    foliage(symbol, rnd, topX, 96, 34, palette);
    foliage(symbol, rnd, topX + rnd(-30, 30), 62, 26, palette);
  }

  // Dahan yang menjuntai dari sudut atas, dengan ranting dan gumpalan daun.
  function bough(symbol, seed) {
    const rnd = seeded(seed);
    const color = RED[0];
    el('path', { d: 'M-12 -6C50 14 110 26 196 86', fill: 'none', stroke: color, 'stroke-width': 6, 'stroke-linecap': 'round' }, symbol);
    el('path', { d: 'M-12 30C20 60 30 110 26 170', fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round' }, symbol);
    for (let i = 0; i < 7; i += 1) {
      const t = 0.12 + i * 0.13;
      const x = -12 + 208 * t;
      const y = -6 + 92 * t * t + 20 * t;
      const endX = x + rnd(-26, 30);
      const endY = y + rnd(30, 92);
      el('path', { d: `M${f(x)} ${f(y)}Q${f(x + rnd(-8, 8))} ${f((y + endY) / 2)} ${f(endX)} ${f(endY)}`, fill: 'none', stroke: color, 'stroke-width': f(rnd(1.4, 2.6)), 'stroke-linecap': 'round' }, symbol);
      foliage(symbol, rnd, endX, endY, rnd(15, 24), RED);
      foliage(symbol, rnd, x + rnd(-6, 6), y + rnd(8, 20), rnd(10, 16), RED);
    }
    for (let i = 0; i < 4; i += 1) foliage(symbol, rnd, rnd(4, 40), 70 + i * 34, rnd(14, 22), RED);
  }

  // Pohon kelapa: batang ramping dan pelepah bersirip.
  function palm(symbol, seed) {
    const rnd = seeded(seed);
    const color = '#a88f48';
    const dark = '#8a7335';
    const lean = rnd(-34, 34);
    const crownX = 100 + lean;
    const crownY = 96;
    el('path', {
      d: `M100 320C${100 + lean * 0.2} 240 ${crownX - lean * 0.5} 170 ${crownX} ${crownY}`,
      fill: 'none', stroke: color, 'stroke-width': 6, 'stroke-linecap': 'round',
    }, symbol);
    for (let y = 300; y > crownY + 10; y -= 12) {
      const x = 100 + lean * ((320 - y) / 224) ** 1.4;
      el('path', { d: `M${f(x - 3)} ${y}L${f(x + 3)} ${y - 2}`, stroke: dark, 'stroke-width': 1 }, symbol);
    }
    const fronds = 11;
    for (let i = 0; i < fronds; i += 1) {
      const angle = (-200 + (i / (fronds - 1)) * 220) * Math.PI / 180;
      const length = rnd(62, 92);
      const droop = 26 + Math.abs(Math.cos(angle)) * 30;
      const endX = crownX + Math.cos(angle) * length;
      const endY = crownY + Math.sin(angle) * length * 0.7 + droop;
      const midX = crownX + Math.cos(angle) * length * 0.55;
      const midY = crownY + Math.sin(angle) * length * 0.8 - 8;
      el('path', {
        d: `M${f(crownX)} ${crownY}Q${f(midX)} ${f(midY)} ${f(endX)} ${f(endY)}`,
        fill: 'none', stroke: dark, 'stroke-width': 1.6, 'stroke-linecap': 'round',
      }, symbol);
      let leaflets = '';
      for (let t = 0.12; t < 1; t += 0.065) {
        // Titik pada lengkung pelepah, lalu sirip daun ke dua sisi.
        const x = (1 - t) ** 2 * crownX + 2 * (1 - t) * t * midX + t ** 2 * endX;
        const y = (1 - t) ** 2 * crownY + 2 * (1 - t) * t * midY + t ** 2 * endY;
        const size = 16 * (1 - Math.abs(t - 0.45) * 1.3);
        leaflets += `M${f(x)} ${f(y)}l${f(-size * 0.25)} ${f(size)}M${f(x)} ${f(y)}l${f(size * 0.5)} ${f(size * 0.8)}`;
      }
      el('path', { d: leaflets, fill: 'none', stroke: color, 'stroke-width': 1.3, 'stroke-linecap': 'round' }, symbol);
    }
    el('circle', { cx: f(crownX - 4), cy: crownY + 6, r: 4, fill: dark }, symbol);
    el('circle', { cx: f(crownX + 5), cy: crownY + 7, r: 4, fill: dark }, symbol);
  }

  // Rumah gadang bergaya toile: atap bergonjong berlapis dengan arsiran, dinding berukir.
  function house(symbol) {
    const roof = (x, y, scale, fill) => {
      const group = el('g', { transform: `translate(${x} ${y}) scale(${scale})` }, symbol);
      el('path', { d: 'M40 150H560V236H40Z', fill: '#ecd6cb', stroke: '#6e1010', 'stroke-width': 2 }, group);
      el('path', { d: ROOF, fill, stroke: '#6e1010', 'stroke-width': 3, 'stroke-linejoin': 'round' }, group);
      let hatch = '';
      for (let i = 0; i < 46; i += 1) {
        const hx = 14 + i * 12.6;
        hatch += `M${f(hx)} 146L${f(hx + 5)} ${f(112 + Math.sin(i * 0.9) * 6)}`;
      }
      el('path', { d: hatch, stroke: '#6e1010', 'stroke-width': 1.4, opacity: 0.55 }, group);
      el('path', { d: 'M20 150H580', stroke: '#6e1010', 'stroke-width': 5 }, group);
      return group;
    };
    roof(46, 30, 0.34, '#dba9a9');
    roof(196, 22, 0.36, '#d79f9f');
    roof(98, 48, 0.34, '#cf9292');
    roof(0, 70, 0.667, '#c47f7f');

    el('path', { d: 'M22 170H378V236H22Z', fill: '#e9c9c0', stroke: '#6e1010', 'stroke-width': 2 }, symbol);
    let carving = '';
    for (let x = 30; x < 372; x += 12) carving += `M${x} 181l4-5 4 5-4 5Z`;
    el('path', { d: carving, fill: '#8a1c1c' }, symbol);
    for (let i = 0; i < 9; i += 1) {
      if (i === 4) continue;
      el('rect', { x: 34 + i * 38, y: 194, width: 20, height: 30, rx: 2, fill: '#7a1515', opacity: 0.85 }, symbol);
    }
    el('path', { d: 'M160 170L200 126L240 170Z', fill: '#cf9292', stroke: '#6e1010', 'stroke-width': 2 }, symbol);
    el('path', { d: 'M184 236V204Q200 188 216 204V236Z', fill: '#6e1010' }, symbol);
    let stilts = '';
    for (let x = 36; x < 372; x += 34) stilts += `M${x} 238V276`;
    el('path', { d: `${stilts}M176 244H224M170 256H230M164 268H236`, stroke: '#6e1010', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }, symbol);
  }

  // Rangkaian bunga di tepi bawah: daun di belakang, mawar merah dan merah muda, bunga putih kecil.
  function flowers(symbol, seed) {
    const rnd = seeded(seed);
    const use = (id, x, y, scale, rotate, extra = {}) => el('use', {
      href: `#${id}`, transform: `translate(${f(x)} ${f(y)}) rotate(${f(rotate)}) scale(${f(scale * 10) / 10})`, ...extra,
    }, symbol);
    for (let i = 0; i < 44; i += 1) use('leaf-shape', rnd(-10, 400), rnd(64, 150), rnd(0.6, 1.2), rnd(-170, -10));
    for (let i = 0; i < 9; i += 1) {
      const x = rnd(10, 380);
      const y = rnd(22, 56);
      el('path', { d: `M${f(x)} 140Q${f(x + rnd(-10, 10))} 96 ${f(x)} ${f(y)}`, stroke: '#9b3a3a', 'stroke-width': 1.2, fill: 'none' }, symbol);
      for (let j = 0; j < 6; j += 1) el('circle', { cx: f(x + rnd(-6, 6)), cy: f(y + j * 7), r: 2.2, fill: '#c8474d' }, symbol);
    }
    for (let i = 0; i < 24; i += 1) {
      const x = 4 + i * 16.6 + rnd(-6, 6);
      const y = 98 + (i % 3) * 18 + rnd(-8, 8);
      use('rose-head', x, y, rnd(0.42, 0.74), rnd(0, 360), { fill: i % 3 === 1 ? 'url(#g-blush)' : 'url(#g-rose)' });
    }
    for (let i = 0; i < 20; i += 1) use('jasmine', rnd(6, 384), rnd(84, 146), rnd(0.7, 1.15), rnd(0, 72));
  }

  // Pemandangan utuh: langit, gunung, pohon jauh, danau, pohon dan kelapa di tepi, rumah gadang.
  function scene(symbol) {
    el('rect', { width: 390, height: 844, fill: 'url(#g-sky)' }, symbol);
    el('path', { d: 'M0 300C40 270 70 262 100 250C130 240 150 262 176 246C200 232 220 236 250 262C290 250 330 268 390 290V420H0Z', fill: '#ecd2c0' }, symbol);
    el('path', { d: 'M0 340C60 318 110 306 150 322C200 300 240 330 280 318C320 308 360 326 390 332V440H0Z', fill: '#e6c3b2' }, symbol);
    el('path', { d: 'M0 470H390V560H0Z', fill: '#f3e0cf' }, symbol);
    const place = (id, x, y, scale, opacity = 1, flip = false) => el('use', {
      href: `#${id}`, transform: `translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`, opacity,
    }, symbol);
    place('tree-pink-a', 120, 330, 0.42, 0.7);
    place('tree-pink-b', 210, 336, 0.46, 0.7);
    place('tree-pink-a', 300, 322, 0.4, 0.6, true);
    place('tree-pink-b', -40, 250, 1.05, 0.9);
    place('tree-pink-a', 430, 240, 1.1, 0.9, true);
    place('palm-a', 20, 240, 1.2);
    place('palm-b', 240, 230, 1.25);
    place('palm-a', 96, 360, 0.75, 0.9, true);
    place('tree-red-a', -140, 310, 1.2);
    place('tree-red-b', 530, 330, 1.2, 1, true);
    place('house-toile', 35, 500, 0.82);
    // Dahan yang menjuntai dari sudut atas.
    el('use', { href: '#bough-a' }, symbol);
    el('use', { href: '#bough-b', transform: 'translate(390 0) scale(-1 1)' }, symbol);
  }

  // Bentuk dasar bunga dan warna gradasi yang dipakai rangkaian bunga dan langit.
  const BASE_DEFS = `
    <radialGradient id="g-rose" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#d9484f"/><stop offset=".55" stop-color="#9a1319"/><stop offset="1" stop-color="#520a0d"/></radialGradient>
    <radialGradient id="g-blush" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fdeae3"/><stop offset=".6" stop-color="#f0b6a9"/><stop offset="1" stop-color="#c77b6e"/></radialGradient>
    <linearGradient id="g-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6c8560"/><stop offset="1" stop-color="#2b3d2f"/></linearGradient>
    <linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbeedd"/><stop offset=".45" stop-color="#f6e2cf"/><stop offset="1" stop-color="#f0d2c2"/></linearGradient>
    <g id="rose-head">
      <path d="M0-30C17-30 30-18 30 0S17 30 0 30-30 18-30 0-17-30 0-30Z"/>
      <path d="M-24-6C-22-24 0-30 14-22C2-20-10-12-14 2Z" opacity=".5" fill="#000"/>
      <path d="M-18 4C-20-14-4-24 10-18C20-12 20 4 10 12C2 18-12 16-18 4Z" opacity=".3" fill="#fff"/>
      <path d="M-8-4C-6-12 6-12 8-4C10 4 2 8-2 6C-6 4-4-2 0-2" fill="none" stroke="#3b0608" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M-22 10C-16 22 10 26 22 12M-26-4C-22-20-6-28 8-26" fill="none" stroke="#3b0608" stroke-width="1.2" opacity=".6"/>
    </g>
    <g id="leaf-shape"><path d="M0 0C10-18 32-26 52-22C46-4 24 8 0 0Z" fill="url(#g-leaf)"/><path d="M2-1C16-8 30-14 44-19" fill="none" stroke="#a9bb9a" stroke-width="1" opacity=".7"/></g>
    <g id="jasmine"><g fill="#fffaf0" stroke="#e2cfb0" stroke-width=".6"><ellipse cy="-6" rx="3.4" ry="6"/><ellipse cy="-6" rx="3.4" ry="6" transform="rotate(72)"/><ellipse cy="-6" rx="3.4" ry="6" transform="rotate(144)"/><ellipse cy="-6" rx="3.4" ry="6" transform="rotate(216)"/><ellipse cy="-6" rx="3.4" ry="6" transform="rotate(288)"/></g><circle r="2" fill="#d9b25c"/></g>`;

  const root = el('svg', { xmlns: NS });
  const defs = el('defs', {}, root);
  defs.innerHTML = BASE_DEFS;
  const part = (id) => el('g', { id }, defs);
  tree(part('tree-red-a'), 11, RED);
  tree(part('tree-red-b'), 29, RED);
  tree(part('tree-pink-a'), 47, PINK);
  tree(part('tree-pink-b'), 83, PINK);
  bough(part('bough-a'), 23);
  bough(part('bough-b'), 71);
  palm(part('palm-a'), 5);
  palm(part('palm-b'), 17);
  house(part('house-toile'));
  flowers(part('flower-band'), 61);
  scene(part('scene'));

  // Tiap gambar dijadikan satu berkas SVG lalu dipakai sebagai latar CSS,
  // sehingga browser cukup menggambarnya sekali walau dipakai di banyak bagian.
  const defsMarkup = new XMLSerializer().serializeToString(defs);
  const image = (name, id, width, height) => {
    const markup = `<svg xmlns="${NS}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${defsMarkup}<use href="#${id}"/></svg>`;
    const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
    document.documentElement.style.setProperty(`--img-${name}`, `url("${url}")`);
  };
  image('scene', 'scene', 390, 844);
  image('flowers', 'flower-band', 390, 150);
  image('tree', 'bough-a', 220, 220);
  image('tree-b', 'bough-b', 220, 220);
  image('house', 'house-toile', 400, 280);
})();
