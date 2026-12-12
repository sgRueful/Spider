// Рисунки «Сокобана»: темы наборов (сад, склад, подземелье), ящики, украшения внутри уровня.
// Всё нарисовано здесь же векторами (SVG), без чужих картинок.
// Украшения (кусты, лужи, лава, валуны…) — это стены: проходить и толкать через них нельзя.
window.SKART = (() => {
  let uid = 0;
  const svg = b => `<svg viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
  const uri = s => `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">' + s + '</svg>')}")`;
  const hash = (a, b) => { let t = (Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 1597334677)) >>> 0; t ^= t >>> 15; t = Math.imul(t, 2246822519) >>> 0; t ^= t >>> 13; return t >>> 0; };
  const shadow = '<ellipse cx="54" cy="58" rx="40" ry="36" fill="rgba(0,0,0,.28)"/>';

  const THEMES = {
    garden: { boxes: ['crate', 'basket'], deco: ['bush', 'bush', 'stump', 'flowers', 'pond'], pool: 'pond', goal: '#fff27a' },
    ware:   { boxes: ['carton', 'barrel', 'cont'], deco: ['puddle', 'tires', 'barrier'], pool: 'puddle', goal: '#ffd23a' },
    dun:    { boxes: ['stone', 'chest'], deco: ['lava', 'boulder', 'column', 'lava'], pool: 'lava', goal: '#62e2ff' }
  };
  const theme = (set, n) => set == 1 ? 'garden' : set == 2 ? 'ware' : set == 4 ? 'dun' : ['garden', 'ware', 'dun'][(n - 1) % 3];

  // ---------- ящики ----------
  const weave = () => { let s = ''; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 21 + c * 15 + (r % 2 ? 7 : 0); if (x + 12 <= 82) s += `<rect x="${x}" y="${22 + r * 14}" width="12" height="9" rx="4" fill="${(r + c) % 2 ? '#c4974f' : '#e8c47e'}"/>`; } return s; };
  const ribs = () => { let s = ''; for (let x = 19; x <= 81; x += 10) s += `<path d="M${x} 15V85" stroke="#a5361f" stroke-width="3.5"/><path d="M${x + 2} 15V85" stroke="#e57055" stroke-width="1.2"/>`; return s; };
  const BOX = {
    crate: () => svg(`<rect x="7" y="7" width="86" height="86" rx="7" fill="#c78a4c" stroke="#5e3718" stroke-width="4"/>
      <rect x="17" y="17" width="66" height="66" fill="#b47a40" stroke="#7a4a22" stroke-width="3"/>
      <path d="M17 39H83M17 61H83" stroke="#8f5c2c" stroke-width="2.5" opacity=".7"/>
      <path d="M20 74L74 20L81 27L27 81Z" fill="#d89c5c" stroke="#7a4a22" stroke-width="3" stroke-linejoin="round"/>
      <g fill="#4a2a12"><circle cx="12" cy="12" r="2.6"/><circle cx="88" cy="12" r="2.6"/><circle cx="12" cy="88" r="2.6"/><circle cx="88" cy="88" r="2.6"/></g>
      <path d="M10 14Q10 10 14 10H86" stroke="#f3c48c" stroke-width="2.4" fill="none" opacity=".8"/>`),
    basket: () => svg(`<rect x="8" y="8" width="84" height="84" rx="22" fill="#a97a38" stroke="#5a3b14" stroke-width="4"/>
      <rect x="16" y="16" width="68" height="68" rx="16" fill="#d6ac64"/>${weave()}
      <rect x="16" y="16" width="68" height="68" rx="16" fill="none" stroke="#86602a" stroke-width="3"/>
      <path d="M26 52Q50 22 74 52" stroke="#5a3b14" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M26 52Q50 22 74 52" stroke="#c99a52" stroke-width="4" fill="none" stroke-linecap="round"/>`),
    carton: () => svg(`<rect x="7" y="9" width="86" height="82" rx="4" fill="#c99a5e" stroke="#6d4b24" stroke-width="4"/>
      <path d="M9 50H91" stroke="#8f6a3a" stroke-width="2.5"/>
      <rect x="42" y="11" width="16" height="78" fill="#e6c88f" stroke="#b38c55" stroke-width="1.5"/>
      <rect x="63" y="60" width="22" height="17" rx="2" fill="#f5f0e6"/><path d="M66 65.5h16M66 71h10" stroke="#9a9184" stroke-width="2"/>
      <path d="M18 74V60m-5 5l5-5 5 5M30 74V60m-5 5l5-5 5 5" stroke="#5e4020" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M11 13H40" stroke="#e8c48e" stroke-width="2.2"/>`),
    barrel: () => svg(`<circle cx="50" cy="50" r="42" fill="#2f6db3" stroke="#163864" stroke-width="4"/>
      <circle cx="50" cy="50" r="33" fill="#3b84cf" stroke="#1f4c80" stroke-width="3"/>
      <circle cx="50" cy="50" r="23" fill="none" stroke="#2a64a6" stroke-width="2.2"/>
      <circle cx="64" cy="37" r="5.5" fill="#1f4c80" stroke="#a8cdf2" stroke-width="1.6"/>
      <path d="M23 36A30 30 0 0 1 38 20" stroke="#b3d6f7" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".85"/>`),
    cont: () => svg(`<rect x="7" y="9" width="86" height="82" rx="5" fill="#c94a32" stroke="#561a10" stroke-width="4"/>${ribs()}
      <g fill="#3a1610"><rect x="9" y="11" width="10" height="9" rx="1.5"/><rect x="81" y="11" width="10" height="9" rx="1.5"/><rect x="9" y="80" width="10" height="9" rx="1.5"/><rect x="81" y="80" width="10" height="9" rx="1.5"/></g>`),
    stone: () => svg(`<rect x="7" y="7" width="86" height="86" rx="6" fill="#7f7a8c" stroke="#28242f" stroke-width="4"/>
      <path d="M9 9H91L80 20H20Z" fill="#aaa5b8"/><path d="M9 9L20 20V80L9 91Z" fill="#9690a5"/>
      <path d="M91 9V91L80 80V20Z" fill="#5d586a"/><path d="M9 91H91L80 80H20Z" fill="#4a4656"/>
      <rect x="20" y="20" width="60" height="60" fill="#8a8597"/>
      <path class="rn" d="M50 30V70M37 41L50 53L63 41M39 67H61" stroke="#4e4a5a" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
    chest: () => svg(`<rect x="8" y="12" width="84" height="78" rx="9" fill="#7b4724" stroke="#2e170a" stroke-width="4"/>
      <path d="M10 42V21Q10 14 17 14H83Q90 14 90 21V42Z" fill="#9a5b2e"/><path d="M8 42H92" stroke="#2e170a" stroke-width="3"/>
      <rect x="22" y="13" width="9" height="76" fill="#d1ad45" stroke="#6b5214" stroke-width="1.5"/>
      <rect x="69" y="13" width="9" height="76" fill="#d1ad45" stroke="#6b5214" stroke-width="1.5"/>
      <rect x="41" y="34" width="18" height="20" rx="3" fill="#ecc95e" stroke="#6b5214" stroke-width="2"/>
      <circle cx="50" cy="42" r="3" fill="#3a2a0a"/><path d="M50 43v6" stroke="#3a2a0a" stroke-width="2.4"/>
      <rect x="8" y="12" width="84" height="78" rx="9" fill="none" stroke="#2e170a" stroke-width="4"/>`)
  };
  const boxKinds = th => THEMES[th].boxes;
  const box = (th, n) => { const k = boxKinds(th); return BOX[k[(n - 1) % k.length]](); };

  // ---------- украшения ----------
  const flower = (x, y, c) => `<g fill="${c}"><circle cx="${x}" cy="${y - 6}" r="5"/><circle cx="${x + 6}" cy="${y - 2}" r="5"/><circle cx="${x + 4}" cy="${y + 5}" r="5"/><circle cx="${x - 4}" cy="${y + 5}" r="5"/><circle cx="${x - 6}" cy="${y - 2}" r="5"/></g><circle cx="${x}" cy="${y}" r="3.6" fill="#ffcf3a"/>`;
  // водоём из нескольких клеток: перемычки к соседям той же группы, чтобы края сливались
  const shape = (nb, p, r) => {
    let s = `<rect x="${p}" y="${p}" width="${100 - 2 * p}" height="${100 - 2 * p}" rx="${r}"/>`;
    if (nb.n) s += `<rect x="${p}" y="0" width="${100 - 2 * p}" height="50"/>`;
    if (nb.s) s += `<rect x="${p}" y="50" width="${100 - 2 * p}" height="50"/>`;
    if (nb.w) s += `<rect x="0" y="${p}" width="50" height="${100 - 2 * p}"/>`;
    if (nb.e) s += `<rect x="50" y="${p}" width="50" height="${100 - 2 * p}"/>`;
    if (nb.n && nb.e && nb.ne) s += '<rect x="50" y="0" width="50" height="50"/>';
    if (nb.n && nb.w && nb.nw) s += '<rect x="0" y="0" width="50" height="50"/>';
    if (nb.s && nb.e && nb.se) s += '<rect x="50" y="50" width="50" height="50"/>';
    if (nb.s && nb.w && nb.sw) s += '<rect x="0" y="50" width="50" height="50"/>';
    return s;
  };
  const pool = (nb, rim, fill, extra) => svg(`<g fill="${rim}">${shape(nb, 5, 22)}</g><g fill="${fill}">${shape(nb, 13, 15)}</g>${extra}`);
  const DECO = {
    bush: h => svg(`${shadow}<g fill="#2b6a2a"><circle cx="33" cy="56" r="24"/><circle cx="67" cy="56" r="24"/><circle cx="50" cy="35" r="24"/><circle cx="50" cy="68" r="22"/></g>
      <g fill="#3e8e37"><circle cx="35" cy="50" r="17"/><circle cx="65" cy="52" r="17"/><circle cx="50" cy="32" r="17"/><circle cx="50" cy="62" r="14"/></g>
      <g fill="#64b854"><circle cx="40" cy="41" r="7"/><circle cx="58" cy="27" r="6"/><circle cx="68" cy="45" r="5"/></g>
      <g fill="${h % 2 ? '#e2475a' : '#fff6e0'}"><circle cx="29" cy="62" r="3.6"/><circle cx="57" cy="66" r="3.6"/><circle cx="72" cy="58" r="3.2"/><circle cx="46" cy="47" r="3"/></g>`),
    stump: h => svg(`${shadow}<path d="M14 62l-8 6M84 64l9 5M30 84l-4 9" stroke="#4a2c14" stroke-width="6" stroke-linecap="round"/>
      <circle cx="50" cy="52" r="37" fill="#6a4122" stroke="#3b220f" stroke-width="4"/><circle cx="50" cy="52" r="29" fill="#dcae70"/>
      <g fill="none" stroke="#b07c44" stroke-width="2.5"><circle cx="50" cy="52" r="22"/><circle cx="50" cy="52" r="14.5"/><circle cx="50" cy="52" r="7"/></g>
      <path d="M50 52L74 38" stroke="#8a5a2a" stroke-width="2.5"/>
      ${h % 3 === 0 ? '<ellipse cx="80" cy="80" rx="11" ry="8" fill="#d8443a" stroke="#6a1a14" stroke-width="2"/><circle cx="76" cy="78" r="2" fill="#fff"/><circle cx="84" cy="80" r="1.8" fill="#fff"/>' : ''}`),
    flowers: h => svg(`<rect x="9" y="9" width="82" height="82" rx="18" fill="#6e4a2c" stroke="#47301a" stroke-width="4"/>
      <g fill="#3f8f38"><ellipse cx="22" cy="48" rx="7" ry="4"/><ellipse cx="78" cy="50" rx="7" ry="4"/><ellipse cx="50" cy="80" rx="7" ry="4"/><ellipse cx="50" cy="22" rx="7" ry="4"/></g>
      ${flower(31, 31, h % 2 ? '#ff8fb8' : '#ffffff')}${flower(68, 30, '#ffffff')}${flower(50, 52, h % 2 ? '#b98cff' : '#ff8fb8')}${flower(31, 70, '#ff8fb8')}${flower(69, 69, h % 2 ? '#ffffff' : '#b98cff')}`),
    pond: (h, nb) => pool(nb, '#8d9188', '#3a8ed2', `<g class="rip" fill="none" stroke="#a6d6fa" stroke-width="3" stroke-linecap="round"><path d="M28 44q8-6 16 0"/><path d="M54 64q8-6 16 0"/></g>${h % 2 ? '<g fill="#4fa64a"><circle cx="66" cy="34" r="8"/></g><path d="M66 34L72 28" stroke="#3a8ed2" stroke-width="3"/>' : ''}`),
    puddle: (h, nb) => pool(nb, '#767b78', '#5d88a9', '<g class="rip" fill="none" stroke="#b6d4ea" stroke-width="2.6" stroke-linecap="round"><path d="M30 42q7-5 14 0"/><path d="M56 62q7-5 14 0"/></g><path d="M40 70q10 4 20-2" stroke="rgba(255,220,120,.45)" stroke-width="3" fill="none" stroke-linecap="round"/>'),
    lava: (h, nb) => pool(nb, '#2b1610', '#ff5a16', `<g class="lv"><circle cx="34" cy="38" r="10" fill="#ffad33"/><circle cx="66" cy="62" r="8" fill="#ffcf4f"/><circle cx="62" cy="32" r="5" fill="#ffad33"/></g>
      <circle class="bb" style="animation-delay:-${h % 23 / 10}s" cx="${30 + h % 30}" cy="${58 + h % 9}" r="4.5" fill="#ffe08a"/><circle class="bb" style="animation-delay:-${h % 17 / 7}s" cx="${48 + h % 20}" cy="${30 + h % 12}" r="3.4" fill="#fff0b0"/>`),
    tires: h => { let t = ''; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, c = Math.cos(a), si = Math.sin(a); t += `<path d="M${(50 + c * 31).toFixed(1)} ${(50 + si * 31).toFixed(1)}L${(50 + c * 38).toFixed(1)} ${(50 + si * 38).toFixed(1)}"/>`; }
      return svg(`${shadow}<circle cx="50" cy="50" r="40" fill="#26262b" stroke="#0e0e11" stroke-width="3.5"/><g stroke="#45454d" stroke-width="3.5" stroke-linecap="round">${t}</g>
      <circle cx="50" cy="50" r="26" fill="#3a3a41" stroke="#141418" stroke-width="3"/><circle cx="50" cy="50" r="17" fill="#55555d" stroke="#1d1d22" stroke-width="2.5"/>
      <circle cx="50" cy="50" r="10" fill="#1d1d22"/><path d="M24 34A30 30 0 0 1 38 22" stroke="#6a6a74" stroke-width="3" fill="none" stroke-linecap="round"/>`); },
    barrier: () => { const id = 'skb' + (++uid); return svg(`<clipPath id="${id}"><rect x="9" y="24" width="82" height="52" rx="10"/></clipPath>${shadow.replace('ry="36"', 'ry="26"')}
      <rect x="9" y="24" width="82" height="52" rx="10" fill="#f2c230"/>
      <g clip-path="url(#${id})" fill="#2a2210"><path d="M2 76L26 24H38L14 76Z"/><path d="M30 76L54 24H66L42 76Z"/><path d="M58 76L82 24H94L70 76Z"/></g>
      <rect x="9" y="24" width="82" height="52" rx="10" fill="none" stroke="#2a2008" stroke-width="4"/>
      <path d="M14 30H60" stroke="rgba(255,255,255,.45)" stroke-width="2.4" stroke-linecap="round"/>`); },
    boulder: h => svg(`${shadow}<g transform="rotate(${h % 360} 50 50)"><path d="M22 30L42 13L71 18L89 40L84 71L61 88L29 84L11 62Z" fill="#6e6a73" stroke="#29262d" stroke-width="4" stroke-linejoin="round"/>
      <path d="M24 31L42 16L49 38Z" fill="#908c96"/><path d="M44 15L70 20L85 38L51 38Z" fill="#817d88"/>
      <path d="M49 38L24 31M49 38L86 39M49 38L61 86M49 38L13 61" stroke="#55515a" stroke-width="2.5" fill="none"/></g>`),
    column: h => svg(`<circle cx="56" cy="58" r="39" fill="rgba(0,0,0,.35)"/><circle cx="50" cy="50" r="39" fill="#665f72" stroke="#221f28" stroke-width="4"/>
      <circle cx="50" cy="50" r="31" fill="#857e91" stroke="#4b4655" stroke-width="2.5"/><circle cx="50" cy="50" r="21" fill="#958ea2"/>
      <path d="M27 36A27 27 0 0 1 45 23" stroke="#bdb6c9" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${h % 2 ? '<path d="M60 30l6 12-5 8 7 10" stroke="#3f3a48" stroke-width="2.2" fill="none"/>' : ''}`)
  };
  // Тип украшения для группы внутренних стен; в подземелье хотя бы одна группа — лава
  const pickDeco = (th, comps, seed) => {
    const T = THEMES[th], out = comps.map((c, k) => T.deco[hash(seed, c[0] + k * 7) % T.deco.length]);
    if (th === 'dun' && comps.length && !out.includes('lava')) { let big = 0; comps.forEach((c, k) => { if (c.length > comps[big].length) big = k; }); out[big] = 'lava'; }
    return out;
  };
  const deco = (type, h, nb) => DECO[type](h, nb);

  // ---------- полы, стены, места ----------
  const leaves = () => { let s = '<rect width="100" height="100" fill="#3b8636"/>'; const P = [[12, 15, 14, '#2c6c2a'], [45, 10, 16, '#2c6c2a'], [82, 20, 15, '#2c6c2a'], [25, 48, 16, '#2c6c2a'], [66, 50, 17, '#2c6c2a'], [10, 85, 15, '#2c6c2a'], [48, 84, 16, '#2c6c2a'], [88, 82, 14, '#2c6c2a'], [30, 25, 10, '#4c9e42'], [70, 28, 11, '#4c9e42'], [48, 60, 11, '#4c9e42'], [16, 66, 10, '#4c9e42'], [84, 62, 10, '#4c9e42'], [30, 92, 9, '#4c9e42'], [28, 20, 4, '#79c766'], [68, 23, 4.5, '#79c766'], [46, 55, 4.5, '#79c766'], [14, 61, 4, '#79c766'], [82, 57, 4, '#79c766']]; P.forEach(([x, y, r, c]) => s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`); return s; };
  const bricks = () => { let s = '<rect width="100" height="100" fill="#c2b29c"/>'; const C = ['#9c4530', '#8c3c29', '#a64d35', '#94412d']; let k = 0; for (let r = 0; r < 4; r++) { const off = r % 2 ? -25 : 0; for (let x = off; x < 100; x += 50) s += `<rect x="${x + 1.5}" y="${r * 25 + 1.5}" width="47" height="22" rx="1.5" fill="${C[k++ % 4]}"/><rect x="${x + 3}" y="${r * 25 + 2.5}" width="44" height="3" fill="rgba(255,255,255,.12)"/>`; } return s; };
  const masonry = () => '<rect width="100" height="100" fill="#1f1c25"/>' + [[2, 2, 54, 30, '#4a4454'], [58, 2, 40, 30, '#423c4b'], [2, 34, 30, 30, '#3e3947'], [34, 34, 64, 30, '#4f4859'], [2, 66, 44, 32, '#47414f'], [48, 66, 50, 32, '#3c3745']].map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/><rect x="${x + 2}" y="${y + 1}" width="${w - 4}" height="3" rx="1.5" fill="rgba(255,255,255,.1)"/>`).join('');
  const css = `
#lvb>i>svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible}
.t-garden .fl,.t-garden .dk{background:${uri('<path d="M18 30l2-7 2 7M70 66l2-7 2 7M44 84l2-6 2 6" stroke="#4f8f3a" stroke-width="2.2" fill="none" stroke-linecap="round"/>')},#68a74d}
.t-garden .a{background-color:#63a248}
.t-garden .wl{background:${uri(leaves())};background-size:100% 100%;border-radius:calc(var(--cs)*.14);box-shadow:inset 0 calc(var(--cs)*-.07) 0 rgba(0,0,0,.25),0 2px 3px rgba(0,0,0,.3)}
.t-garden .gl::after{inset:19%;border-radius:50%;background:radial-gradient(#7a5434 0 52%,#5c3c22 54%);border:calc(var(--cs)*.045) dashed #fff6c0;opacity:1}
.t-ware .fl,.t-ware .dk{background:${uri('<path d="M0 .6H100M.6 0V100" stroke="rgba(0,0,0,.22)" stroke-width="1.2"/><circle cx="30" cy="40" r="1.3" fill="rgba(0,0,0,.18)"/><circle cx="72" cy="22" r="1" fill="rgba(255,255,255,.18)"/><circle cx="60" cy="78" r="1.4" fill="rgba(0,0,0,.15)"/>')},#8f928e}
.t-ware .a{background-color:#8a8d89}
.t-ware .wl{background:${uri(bricks())};background-size:100% 100%;border-radius:calc(var(--cs)*.06);box-shadow:inset 0 calc(var(--cs)*-.05) 0 rgba(0,0,0,.28),0 2px 3px rgba(0,0,0,.35)}
.t-ware .gl::after{inset:15%;border-radius:calc(var(--cs)*.06);border:calc(var(--cs)*.06) dashed #f2c230;opacity:1}
.t-dun .fl,.t-dun .dk{background:${uri('<rect width="100" height="100" fill="#2a2631"/><rect x="1.5" y="1.5" width="47" height="47" rx="3" fill="#433d4d"/><rect x="51.5" y="1.5" width="47" height="47" rx="3" fill="#3d3846"/><rect x="1.5" y="51.5" width="47" height="47" rx="3" fill="#3b3644"/><rect x="51.5" y="51.5" width="47" height="47" rx="3" fill="#45404f"/>')};background-size:100% 100%}
.t-dun .a{filter:brightness(.93)}
.t-dun .wl{background:${uri(masonry())};background-size:100% 100%;border-radius:calc(var(--cs)*.05);box-shadow:inset 0 calc(var(--cs)*-.05) 0 rgba(0,0,0,.4),0 2px 4px rgba(0,0,0,.5)}
.t-dun .gl::after{inset:17%;border-radius:50%;border:calc(var(--cs)*.045) solid #6fe3ff;box-shadow:0 0 calc(var(--cs)*.16) #33c4ff,inset 0 0 calc(var(--cs)*.1) #33c4ff;animation:rune 2.4s ease-in-out infinite;opacity:1}
.t-dun .gl::before{content:"";position:absolute;inset:37%;border:calc(var(--cs)*.035) solid #9ff0ff;transform:rotate(45deg);opacity:.85;animation:rune 2.4s ease-in-out infinite}
@keyframes rune{50%{opacity:.55}}
.t-garden{--goal:${THEMES.garden.goal}}.t-ware{--goal:${THEMES.ware.goal}}.t-dun{--goal:${THEMES.dun.goal}}
.bx.on svg{filter:drop-shadow(0 0 calc(var(--cs)*.1) var(--goal)) brightness(1.08)}
.bx.on::after{content:"✓";position:absolute;right:0;top:0;width:32%;height:32%;border-radius:50%;background:var(--goal);color:#2a2410;font:700 calc(var(--cs)*.22)/calc(var(--cs)*.32) system-ui,sans-serif;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.5)}
.bx.on .rn{stroke:#7ae8ff}
.rip{animation:rip 3s ease-in-out infinite}
@keyframes rip{50%{opacity:.35;transform:translateY(2px)}}
.dk .lv{animation:lava 2.2s ease-in-out infinite}
@keyframes lava{50%{opacity:.6}}
.bb{transform-box:fill-box;transform-origin:center;animation:bub 2.3s ease-in infinite}
@keyframes bub{0%{transform:scale(.2);opacity:0}60%{opacity:1}90%{transform:scale(1.25);opacity:.9}100%{transform:scale(1.4);opacity:0}}
@media (prefers-reduced-motion:reduce){.rip,.lv,.bb,.t-dun .gl::after,.t-dun .gl::before{animation:none!important}}
`;
  return { theme, box, deco, pickDeco, css, hash, THEMES };
})();
