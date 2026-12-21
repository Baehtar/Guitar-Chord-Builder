const $ = (s) => document.querySelector(s);
const paths = {
  board:
    '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14m6-14v14M3 10h18m-18 4h18"/>',
  bookmark: '<path d="M6 20V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15l-6-4Z"/>',
  fork: '<g transform="rotate(30 12 12)"><path d="M8 3v7a4 4 0 0 0 8 0V3m-4 11v7"/></g>',
  layers: '<path d="m3 8 9-5 9 5-9 5Zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
  diagram:
    '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 3v18m6-18v18M4 9h16m-16 6h16"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4Zm12-1a6 6 0 0 1 0 8m2-11a9 9 0 0 1 0 14"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4Zm13 1 5 5m0-5-5 5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1-1.5 2.5m0 3h.01"/>',
  keys: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.01m4 0h.01m4 0h.01m4 0h.01m-12 4h.01m3 2h7m2-2h.01"/>',
  panels: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 4.5c0-1 1-1.5 1.9-1l12 7.5c.8.5.8 1.5 0 2l-12 7.5c-.9.5-1.9 0-1.9-1Z"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  prev: '<path d="m14 6-6 6 6 6"/>',
  next: '<path d="m10 6 6 6-6 6"/>',
  sliders:
    '<path d="M4 8h8m4 0h4M4 16h3m4 0h9"/><circle cx="14" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>',
  pointer: '<path d="m4 3 5 17 3-7 7-3Z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
  tuning:
    '<path d="M3 7h18M3 12h18M3 17h18"/><circle cx="8" cy="7" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="10" cy="17" r="1.8"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  reset: '<path d="M3 9h5M3 9V4m1 4a8 8 0 1 1-1 7"/>',
};
const icon = (name, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ''}</svg>`;
document.querySelectorAll('[data-icon]').forEach((e) => {
  e.innerHTML = icon(e.dataset.icon);
});
const G = Guitar,
  storeKey = 'fretform.shapes.v1';
const s = {
  page: 'builder',
  root: 0,
  type: 'major',
  tuning: 'standard',
  index: 0,
  shape: [],
  custom: false,
  mode: 'map',
  labels: 'notes',
  muted: false,
  saved: [],
  target: 0,
};
function validShape(shape) {
  return (
    Array.isArray(shape) &&
    shape.length === 6 &&
    shape.every((n) => Number.isInteger(n) && n >= -1 && n <= 12)
  );
}
function readSaved() {
  try {
    const rows = JSON.parse(localStorage.getItem(storeKey) || '[]');
    return Array.isArray(rows)
      ? rows.filter(
          (r) =>
            r &&
            Number.isInteger(r.root) &&
            r.root >= 0 &&
            r.root < 12 &&
            Object.prototype.hasOwnProperty.call(G.types, r.type) &&
            Object.prototype.hasOwnProperty.call(G.tunings, r.tuning) &&
            validShape(r.shape),
        )
      : [];
  } catch {
    return [];
  }
}
s.saved = readSaved();
const tuning = () => G.tunings[s.tuning],
  list = () => G.voicings(s.root, s.type, s.tuning);
const allTones = () => G.tones(s.root, s.type);
const chromaticDegrees = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♯5', '6', '♭7', '7'];
const chromaticNames = [
  'Root',
  'Minor second',
  'Major second',
  'Minor third',
  'Major third',
  'Perfect fourth',
  'Tritone',
  'Perfect fifth',
  'Minor sixth',
  'Major sixth',
  'Minor seventh',
  'Major seventh',
];
function displayedTones() {
  if (!s.custom) return allTones();
  const chord = G.identify(s.shape, s.tuning, s.root, s.type);
  if (chord.type) return G.tones(chord.root, chord.type);
  const played = new Set(s.shape.flatMap((f, i) => (f < 0 ? [] : [(tuning().midi[i] + f) % 12])));
  const expected = allTones();
  return [...played]
    .sort((a, b) => ((a - s.root + 12) % 12) - ((b - s.root + 12) % 12))
    .map((pc) => {
      const distance = (pc - s.root + 12) % 12;
      return (
        expected.find((t) => t.pc === pc) || {
          pc,
          name: G.names[pc],
          degree: chromaticDegrees[distance],
          label: chromaticNames[distance],
          color: 4,
        }
      );
    });
}
const symbol = () => G.names[s.root] + G.types[s.type][1];
function selectShape() {
  s.shape = [...(list()[s.index] || [-1, -1, -1, -1, -1, -1])];
  s.custom = false;
}
selectShape();
function shapeName(shape) {
  const held = shape.filter((n) => n > 0);
  return shape.includes(0)
    ? 'Open position'
    : held.length
      ? 'Position ' + Math.min(...held)
      : 'Muted strings';
}
const fretsText = (shape) => shape.map((f) => (f < 0 ? '×' : f)).join(' ');
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2300);
}
function notifySound() {
  const el = $('#audio-toggle');
  el.innerHTML =
    icon(s.muted ? 'mute' : 'volume', 16) + '<span>Sound ' + (s.muted ? 'off' : 'on') + '</span>';
  el.setAttribute('aria-pressed', String(!s.muted));
}
async function play(pitches, explicit = false) {
  if (!pitches.length) {
    toast('Choose a note on the fretboard first.');
    return;
  }
  if (s.muted) {
    if (!explicit) return;
    s.muted = false;
    notifySound();
  }
  try {
    await G.sound(pitches);
  } catch {
    toast('Audio playback is unavailable in this browser.');
  }
}
function playShape() {
  play(
    s.shape.flatMap((f, i) => (f < 0 ? [] : [tuning().midi[i] + f])),
    true,
  );
  const el = $('#play');
  if (el && s.shape.some((f) => f >= 0)) {
    el.classList.add('playing');
    el.innerHTML = icon('volume', 16) + 'Playing';
    setTimeout(() => {
      if (el.isConnected) {
        el.classList.remove('playing');
        el.innerHTML = icon('play', 16) + 'Play chord';
      }
    }, 750);
  }
}
function choices(obj, value, label) {
  return Object.entries(obj)
    .map(
      ([k, v]) =>
        `<option value="${k}" ${String(k) === String(value) ? 'selected' : ''}>${label(v, k)}</option>`,
    )
    .join('');
}
function select(id, label, options, cls = '') {
  return `<label class="field ${cls}"><span>${label}</span><span class="select-wrap"><select id="${id}">${options}</select>${icon('chevron', 15)}</span></label>`;
}
function title(text, description, action = '') {
  return `<div class="page-intro"><div><h1>${text}</h1><p>${description}</p></div>${action}</div>`;
}
function cardTitle(iconName, text) {
  return `<div class="card-title"><span class="card-icon">${icon(iconName, 19)}</span><h2>${text}</h2></div>`;
}
function seg(id, value, options) {
  return `<div class="segment" role="group" aria-label="${id === 'mode' ? 'Fretboard view' : 'Note labels'}">${options.map(([k, name]) => `<button data-${id}="${k}" aria-pressed="${value === k}" class="${value === k ? 'selected' : ''}">${name}</button>`).join('')}</div>`;
}
function same(r) {
  return (
    r.root === s.root &&
    r.type === s.type &&
    r.tuning === s.tuning &&
    r.shape.join() === s.shape.join()
  );
}
function fretboard() {
  const tones = displayedTones(),
    strings = tuning().midi;
  const intervalRoot = tones.find((tone) => tone.degree === '1')?.pc ?? s.root;
  const widths = [0.64, ...Array.from({ length: 12 }, (_, i) => 1.13 - 0.022 * i)],
    total = widths.reduce((a, b) => a + b);
  let x = 0;
  const centers = [],
    ends = [];
  for (const w of widths) {
    centers.push(((x + w / 2) / total) * 100);
    x += w;
    ends.push((x / total) * 100);
  }
  const pct = (n) => n.toFixed(3) + '%';
  const marks = [3, 5, 7, 9, 12]
    .flatMap((f) =>
      (f === 12 ? [32, 68] : [50]).map(
        (top) => `<span class="inlay" style="left:${pct(centers[f])};top:${top}%"></span>`,
      ),
    )
    .join('');
  const wires = ends
    .slice(0, -1)
    .map((pos, i) => `<span class="fret ${i === 0 ? 'nut' : ''}" style="left:${pct(pos)}"></span>`)
    .join('');
  const rows = [5, 4, 3, 2, 1, 0]
    .map((string, row) => {
      const top = 10 + row * 16;
      const buttons = centers
        .map((c, f) => {
          const pc = (strings[string] + f) % 12,
            t = tones.find((t) => t.pc === pc);
          const shown = s.mode === 'map' ? !!t : s.shape[string] === f;
          const label =
            s.labels === 'notes'
              ? t?.name || G.names[pc]
              : t?.degree || chromaticDegrees[(pc - intervalRoot + 12) % 12];
          return `<button tabindex="${f === 0 && row === 0 ? 0 : -1}" data-string="${string}" data-fret="${f}" class="note-hit ${shown ? 'visible tone-' + (t?.color ?? 4) : ''}" style="left:${pct(c)};width:${pct((widths[f] / total) * 100)}" aria-label="String ${6 - string}, ${f === 0 ? 'open' : 'fret ' + f}, ${t?.name || G.names[pc]}${shown && s.mode === 'shape' ? ', selected' : ''}"><span>${label}</span></button>`;
        })
        .join('');
      return `<span class="string-label" style="top:${top}%">${G.names[strings[string] % 12]}</span><div class="string-row" style="top:${top}%;--weight:${1 + 0.46 * row}px"><div class="wire"></div>${buttons}</div>`;
    })
    .join('');
  return `<section class="panel fret-panel"><div class="panel-heading">${cardTitle('board', 'Fretboard')}${seg(
    'labels',
    s.labels,
    [
      ['notes', 'Notes'],
      ['intervals', 'Intervals'],
    ],
  )}</div>
    <div class="board-stage">
      <div class="string-rail" aria-hidden="true">${[...strings].reverse().map((pitch,row) => `<span style="top:${10 + row * 16}%">${G.names[pitch % 12]}</span>`).join('')}</div>
      <div class="board-scroll" role="region" aria-label="Scrollable guitar fretboard"><div class="board-area"><div class="fret-numbers">${centers.map((c, i) => `<span class="${[3, 5, 7, 9, 12].includes(i) ? 'marked' : ''}" style="left:${pct(c)}">${i === 0 ? '0' : i}</span>`).join('')}</div>
      <div class="neck">${marks}${wires}${rows}</div></div></div>
    </div>
    <div class="board-footer"><div class="legend">${tones.map((t) => `<span><b class="swatch tone-${t.color}"></b>${t.label}</span>`).join('')}</div>
    <div class="view-controls">${s.mode === 'shape' ? '<button class="text-button" id="clear-shape">Clear shape</button>' : ''}${seg('mode', s.mode, [
      ['map', 'All tones'],
      ['shape', 'Voicing'],
    ])}</div></div></section>`;
}
function revealShape() {
  if (s.page !== 'builder' || s.mode !== 'shape') return;
  const scroller = $('.board-scroll');
  if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return;
  const selected = [...scroller.querySelectorAll('.note-hit.visible')];
  if (!selected.length) return;
  const viewport = scroller.getBoundingClientRect();
  const rects = selected.map(note => note.getBoundingClientRect());
  const left = Math.min(...rects.map(rect => rect.left));
  const right = Math.max(...rects.map(rect => rect.right));
  const shift = left < viewport.left || right - left > viewport.width
    ? left - viewport.left
    : Math.max(0, right - viewport.right);
  if (shift) scroller.scrollBy({left: shift, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}
function diagram(shape, root, tun) {
  const held = shape.filter((n) => n > 0),
    min = held.length ? Math.min(...held) : 1,
    max = Math.max(0, ...held),
    base = max > 4 ? min : 1,
    rows = Math.max(4, max - base + 1);
  const x = (i) => 19 + i * 12,
    y = (i) => 18 + i * (49 / rows);
  let parts = '';
  for (let i = 0; i < 6; i++) parts += `<path d="M${x(i)} 18v49"/>`;
  for (let i = 0; i <= rows; i++)
    parts += `<path d="M19 ${y(i)}h60" stroke-width="${i === 0 && base === 1 ? 3 : 1}"/>`;
  if (base > 1) parts += `<text x="10" y="28" class="chart-label">${base}</text>`;
  shape.forEach((f, i) => {
    if (f < 0) parts += `<path d="m${x(i) - 2} 8 4 4m0-4-4 4" stroke="#a8a6b1"/>`;
    else if (!f) parts += `<circle cx="${x(i)}" cy="10" r="2.4" stroke="#c0bdcc" fill="none"/>`;
    else
      parts += `<circle cx="${x(i)}" cy="${y(f - base + 0.5)}" r="4" stroke="none" fill="${(G.tunings[tun].midi[i] + f) % 12 === root ? '#c0a0ff' : '#87c5b8'}"/>`;
  });
  return `<svg class="diagram" aria-label="Fingering ${fretsText(shape)}" role="img" viewBox="0 0 96 78" fill="none" stroke="#595763" stroke-width="1.1">${parts}</svg>`;
}
function builder() {
  const notes = displayedTones(),
    v = list(),
    detected = G.identify(s.shape, s.tuning, s.root, s.type),
    saved = s.saved.some(same);
  const breakdownName =
    s.custom
      ? detected.name
      : symbol() + (s.type === 'major' ? ' major' : '');
  const chordRoot = s.custom && detected.type ? detected.root : s.root;
  const chordType = s.custom && detected.type ? detected.type : s.type;
  const named = !s.custom || detected.type;
  const summaryName = named ? G.names[chordRoot] : detected.name;
  const quality = named ? G.types[chordType][0] : '';
  const bass = s.custom && detected.name.includes('/') ? detected.name.split('/')[1] : '';
  return (
    title(
      'Chord builder',
      'Build a chord and explore its notes across the fretboard.',
      `<button class="secondary" id="save" ${s.shape.every((n) => n < 0) ? 'disabled' : ''}>${icon(saved ? 'check' : 'bookmark', 16)}${saved ? 'Saved' : 'Save chord'}</button>`,
    ) +
    `<section class="config" aria-label="Chord controls">
      <div class="chord-readout">
        <div class="chord-name ${named ? '' : 'custom-name'}"><strong>${summaryName}</strong><span>${quality}${bass ? ' / ' + bass : ''}</span></div>
        <div class="chord-spelling">${notes.map(note => `<span class="tone-${note.color}">${note.name}</span>`).join('')}</div>
      </div>
      ${select(
      'root',
      'Root note',
      choices(G.names, s.root, (v) => v),
      'root-select',
    )}${select(
      'type',
      'Chord type',
      choices(G.types, s.type, (v) => v[0]),
    )}${select(
      'tuning',
      'Tuning',
      choices(G.tunings, s.tuning, (v) => v.name),
    )}
    <div class="play-box"><button class="primary" id="play">${icon('play', 15)}Play chord</button></div></section>` +
    fretboard() +
    `<div class="details-grid"><section class="panel details"><div class="panel-heading">${cardTitle('layers', 'Chord breakdown')}<span class="chord-tag">${breakdownName}</span></div>
    <div class="tone-cards ${notes.length >= 4 ? 'four' : ''} ${notes.length > 4 ? 'many' : ''}">${notes.length ? notes.map((n) => `<button class="tone-tile tone-${n.color}" data-tone="${n.pc}" aria-label="Play ${n.name}, ${n.label}"><span class="tile-top"><strong>${n.name}</strong><span class="degree">${n.degree}</span></span><span>${n.label}</span></button>`).join('') : '<p class="hint">Choose a fret to add the first note.</p>'}</div></section>
    <section class="panel details"><div class="panel-heading">${cardTitle('diagram', 'Chord voicing')}<div class="pager"><button class="icon-btn" data-step="-1" aria-label="Previous voicing">${icon('prev', 14)}</button><span>${s.index + 1} / ${v.length}</span><button class="icon-btn" data-step="1" aria-label="Next voicing">${icon('next', 14)}</button></div></div>
    <div class="voicing-content"><div class="chart-box">${diagram(s.shape, s.root, s.tuning)}</div><div><h3>${s.custom ? detected.name : shapeName(s.shape)}</h3><div class="fretting">${fretsText(s.shape)}</div><button class="text-button" id="view-shape">${s.custom ? 'Reset fingering' : s.mode === 'shape' ? 'Show all tones' : 'View on fretboard'}${icon(s.custom ? 'reset' : 'board', 14)}</button></div></div></section></div>
    <p class="hint">${icon('pointer', 15)}${s.mode === 'shape' ? 'Tap a fret to move a note. Tap a selected note to mute its string.' : 'Tap any fret to hear its note. Switch to Voicing to edit a shape.'}</p>`
  );
}
function library() {
  const cards = s.saved
    .map((r, i) => {
      const found = G.identify(r.shape, r.tuning, r.root, r.type);
      return `<article class="panel saved-card"><div class="saved-head"><span class="chord-tag">${G.tunings[r.tuning].name}</span><button class="icon-btn" data-remove="${i}" aria-label="Remove saved chord">${icon('trash', 16)}</button></div>${diagram(r.shape, r.root, r.tuning)}<h2>${found.name}</h2><p>${fretsText(r.shape)}</p><button class="secondary" data-load="${i}">${icon('board', 15)}Open shape</button></article>`;
    })
    .join('');
  return (
    title('Saved chords', 'Your collection of chord shapes and tunings.') +
    (cards
      ? `<div class="saved-grid">${cards}</div>`
      : `<section class="panel empty"><div class="empty-icon">${icon('bookmark', 27)}</div><h2>Your collection starts here</h2><p>Save a shape from the chord builder to keep it here.</p><a class="primary" href="#builder">${icon('plus', 16)}Build a chord</a></section>`)
  );
}
let micSession = null,
  micRequest = 0,
  micPending = false;
function tuner() {
  const strings = tuning().midi,
    midi = strings[s.target],
    freq = 440 * 2 ** ((midi - 69) / 12);
  return (
    title('String tuner', 'Tune by ear or use your microphone to check each string.') +
    `<section class="panel tuner"><div class="panel-heading">${cardTitle('fork', 'Tuning reference')}${select(
      'tuning',
      'Tuning',
      choices(G.tunings, s.tuning, (v) => v.name),
      'compact',
    )}</div>
    <div class="tuner-readout"><div class="target-label">String ${6 - s.target}</div><strong>${G.names[midi % 12]}<small>${Math.floor(midi / 12) - 1}</small></strong><div class="hz">${freq.toFixed(2)} Hz</div></div>
    <div class="meter"><span id="needle"></span></div><div class="meter-labels"><span>Flat</span><span>In tune</span><span>Sharp</span></div>
    <p id="meter-status" role="status">${micSession ? 'Play the selected string.' : micPending ? 'Waiting for microphone access…' : 'Select a string to hear its target pitch.'}</p>
    <div class="string-choices">${strings.map((m, i) => `<button class="${i === s.target ? 'active' : ''}" aria-pressed="${i === s.target}" data-target="${i}"><small>${6 - i}</small>${G.names[m % 12]}</button>`).join('')}</div>
    <div class="tuner-actions"><button class="primary" id="reference">${icon('play', 15)}Play reference</button><button class="secondary" id="mic">${icon('mic', 17)}${micSession ? 'Stop microphone' : micPending ? 'Cancel microphone' : 'Use microphone'}</button></div></section>`
  );
}
function render() {
  const boardScroll = $('.board-scroll')?.scrollLeft || 0;
  const focus = document.activeElement;
  const focusId = focus?.id;
  const data = focus?.tagName === 'BUTTON' ? Object.entries(focus.dataset) : [];
  $('#main').dataset.screen = s.page;
  $('#main').innerHTML =
    s.page === 'builder' ? builder() : s.page === 'tuner' ? tuner() : library();
  if (boardScroll && $('.board-scroll')) $('.board-scroll').scrollLeft = boardScroll;
  $('#saved-count').textContent = s.saved.length;
  $('#side-tuning').textContent = tuning().name;
  $('#side-strings').textContent = tuning()
    .midi.map((n) => G.names[n % 12])
    .join(' ');
  document.querySelectorAll('[data-page]').forEach((a) => {
    a.classList.toggle('active', a.dataset.page === s.page);
    if (a.dataset.page === s.page) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  $('#crumb-page').textContent = $('h1').textContent;
  $('#crumb-group').textContent = s.page === 'tuner' ? 'Tools' : 'Workspace';
  document.title = $('h1').textContent + ' · Fretform';
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  else if (data.length)
    $('#main')
      .querySelector(data.map(([k, v]) => '[data-' + k + '="' + v + '"]').join(''))
      ?.focus({ preventScroll: true });
}
function route() {
  stopMic();
  s.page = { saved: 'saved', tuner: 'tuner' }[location.hash.slice(1)] || 'builder';
  render();
  window.scrollTo(0, 0);
  revealShape();
}
function persist(next) {
  try {
    localStorage.setItem(storeKey, JSON.stringify(next));
    s.saved = next;
    return true;
  } catch {
    toast('This browser could not save the chord collection.');
    return false;
  }
}
function stopMic() {
  micRequest++;
  micPending = false;
  if (!micSession) return;
  cancelAnimationFrame(micSession.frame);
  micSession.stream.getTracks().forEach((t) => t.stop());
  micSession.ctx.close().catch(() => {});
  micSession = null;
}
async function microphone() {
  if (micSession || micPending) {
    stopMic();
    render();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    $('#meter-status').textContent =
      'Microphone tuning needs HTTPS or localhost. Reference tones are available.';
    return;
  }
  const req = ++micRequest;
  let stream, ctx;
  try {
    micPending = true;
    render();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (req !== micRequest) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    await ctx.resume();
    if (req !== micRequest) {
      stream.getTracks().forEach((t) => t.stop());
      await ctx.close();
      return;
    }
    const source = ctx.createMediaStreamSource(stream),
      analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    source.connect(analyser);
    micSession = { stream, ctx, frame: 0 };
    micPending = false;
    render();
    const samples = new Float32Array(4096);
    let last = 0;
    function tick(time) {
      if (!micSession || req !== micRequest) return;
      if (time - last > 110) {
        last = time;
        analyser.getFloatTimeDomainData(samples);
        const hz = G.pitch(samples, ctx.sampleRate),
          target = 440 * 2 ** ((tuning().midi[s.target] - 69) / 12);
        const cents = hz ? 1200 * Math.log2(hz / target) : 0;
        $('#needle').style.left = 50 + Math.max(-48, Math.min(48, cents * 0.9)) + '%';
        $('#needle').classList.toggle('live', !!hz);
        $('#meter-status').textContent = hz
          ? (Math.abs(cents) <= 5 ? 'In tune' : cents < 0 ? 'Tune up' : 'Tune down') +
            ' · ' +
            hz.toFixed(1) +
            ' Hz · ' +
            Math.round(cents) +
            ' cents'
          : 'Play the selected string.';
      }
      micSession.frame = requestAnimationFrame(tick);
    }
    micSession.frame = requestAnimationFrame(tick);
  } catch (e) {
    stream?.getTracks().forEach((t) => t.stop());
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
    if (req !== micRequest) return;
    micSession = null;
    micPending = false;
    render();
    $('#meter-status').textContent =
      e.name === 'NotAllowedError'
        ? 'Microphone access was declined. You can tune with reference tones.'
        : 'No microphone signal is available. You can tune with reference tones.';
  }
}
$('#main').addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'root') s.root = Number(el.value);
  else if (el.id === 'type') s.type = el.value;
  else if (el.id === 'tuning') s.tuning = el.value;
  else return;
  s.index = 0;
  selectShape();
  render();
  revealShape();
});
$('#main').addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;
  const d = el.dataset;
  if ('fret' in d) {
    const string = +d.string,
      fret = +d.fret;
    if (s.mode === 'shape') {
      const remove = s.shape[string] === fret;
      s.shape[string] = remove ? -1 : fret;
      s.custom = true;
      if (!remove) play([tuning().midi[string] + fret]);
      render();
    } else {
      play([tuning().midi[string] + fret]);
      el.classList.remove('sounded');
      void el.offsetWidth;
      el.classList.add('sounded');
    }
  } else if (d.mode || d.labels) {
    if (d.mode) s.mode = d.mode;
    else s.labels = d.labels;
    render();
    if (d.mode === 'shape') revealShape();
  } else if ('tone' in d) play([48 + ((+d.tone - s.root + 12) % 12) + s.root], true);
  else if ('step' in d) {
    s.index = (s.index + Number(d.step) + list().length) % list().length;
    selectShape();
    s.mode = 'shape';
    render();
    revealShape();
  } else if (el.id === 'play') playShape();
  else if (el.id === 'clear-shape') {
    s.shape = Array(6).fill(-1);
    s.custom = true;
    render();
  } else if (el.id === 'view-shape') {
    if (s.custom) {
      selectShape();
      s.mode = 'shape';
    } else s.mode = s.mode === 'map' ? 'shape' : 'map';
    render();
    revealShape();
  } else if (el.id === 'save') {
    s.saved = readSaved();
    if (s.saved.some(same)) {
      toast('This shape is in Saved chords.');
      render();
      return;
    }
    if (
      persist([...s.saved, { root: s.root, type: s.type, tuning: s.tuning, shape: [...s.shape] }])
    ) {
      render();
      toast('Chord added to Saved chords');
    }
  } else if ('remove' in d) {
    const entry = s.saved[+d.remove];
    if (
      persist(
        readSaved().filter(
          (r) =>
            !(
              r.root === entry.root &&
              r.type === entry.type &&
              r.tuning === entry.tuning &&
              String(r.shape) === String(entry.shape)
            ),
        ),
      )
    ) {
      render();
      toast('Chord removed');
    }
  } else if ('load' in d) {
    const r = s.saved[+d.load];
    Object.assign(s, r, { shape: [...r.shape], mode: 'shape' });
    const idx = list().findIndex((v) => v.join() === r.shape.join());
    s.index = Math.max(0, idx);
    s.custom = idx < 0;
    location.hash = 'builder';
  } else if ('target' in d) {
    s.target = +d.target;
    play([tuning().midi[s.target]], true);
    render();
  } else if (el.id === 'reference') play([tuning().midi[s.target]], true);
  else if (el.id === 'mic') microphone();
});
$('#audio-toggle').onclick = () => {
  s.muted = !s.muted;
  notifySound();
};
$('#guide').onclick = $('#mobile-guide').onclick = () => $('#guide-dialog').showModal();
window.fretformBack = () => {
  const guide = $('#guide-dialog');
  if (!guide.open) return false;
  guide.close();
  return true;
};
$('#close-guide').onclick = () => $('#guide-dialog').close();
$('#guide-dialog').addEventListener('click', (e) => {
  if (e.target === $('#guide-dialog')) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      e.target.close();
  }
});
window.addEventListener('keydown', (e) => {
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    $('#guide-dialog').open ||
    e.target.matches('input,select,textarea')
  )
    return;
  const note = e.target.closest('[data-fret]');
  if (note && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    const f = Math.max(
      0,
      Math.min(
        12,
        +note.dataset.fret + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0),
      ),
    );
    const n = Math.max(
      0,
      Math.min(
        5,
        +note.dataset.string + (e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0),
      ),
    );
    const next = $('[data-string="' + n + '"][data-fret="' + f + '"]');
    note.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
    return;
  }
  if (e.key === '?' && !e.repeat) $('#guide-dialog').showModal();
  if (e.code === 'Space' && s.page === 'builder' && !e.target.closest('button,a') && !e.repeat) {
    e.preventDefault();
    playShape();
  }
});
window.addEventListener('hashchange', route);
window.addEventListener('pagehide', stopMic);
window.addEventListener('fretform:background', () => {
  if (micSession || micPending) {
    stopMic();
    render();
  }
});
window.addEventListener('storage', (e) => {
  if (e.key === storeKey || e.key === null) {
    s.saved = readSaved();
    render();
  }
});
notifySound();
route();
