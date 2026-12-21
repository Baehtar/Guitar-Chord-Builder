/* The six entries in a shape run from the lowest string to the highest. */
const Guitar = (() => {
  const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const naturals = [0, 2, 4, 5, 7, 9, 11];
  const tunings = {
    standard: { name: 'Standard', midi: [40, 45, 50, 55, 59, 64] },
    dropD: { name: 'Drop D', midi: [38, 45, 50, 55, 59, 64] },
    openG: { name: 'Open G', midi: [38, 43, 50, 55, 59, 62] },
    dadgad: { name: 'DADGAD', midi: [38, 45, 50, 55, 57, 62] },
  };
  const types = {
    major: ['Major', '', [0, 4, 7], ['1', '3', '5']],
    minor: ['Minor', 'm', [0, 3, 7], ['1', '♭3', '5']],
    dom7: ['Dominant 7th', '7', [0, 4, 7, 10], ['1', '3', '5', '♭7']],
    maj7: ['Major 7th', 'maj7', [0, 4, 7, 11], ['1', '3', '5', '7']],
    min7: ['Minor 7th', 'm7', [0, 3, 7, 10], ['1', '♭3', '5', '♭7']],
    sus2: ['Suspended 2nd', 'sus2', [0, 2, 7], ['1', '2', '5']],
    sus4: ['Suspended 4th', 'sus4', [0, 5, 7], ['1', '4', '5']],
    dim: ['Diminished', 'dim', [0, 3, 6], ['1', '♭3', '♭5']],
    aug: ['Augmented', 'aug', [0, 4, 8], ['1', '3', '♯5']],
    power: ['Power chord', '5', [0, 7], ['1', '5']],
  };
  const intervalNames = {
    1: 'Root',
    2: 'Major second',
    '♭3': 'Minor third',
    3: 'Major third',
    4: 'Perfect fourth',
    '♭5': 'Diminished fifth',
    5: 'Perfect fifth',
    '♯5': 'Augmented fifth',
    '♭7': 'Minor seventh',
    7: 'Major seventh',
  };
  function tones(root, type) {
    const rootLetter = letters.indexOf(names[root][0]);
    return types[type][2].map((step, i) => {
      const pc = (root + step) % 12,
        degree = types[type][3][i];
      const letter = (rootLetter + Number(degree.slice(-1)) - 1) % 7;
      const offset = ((pc - naturals[letter] + 18) % 12) - 6;
      const accidental = offset > 0 ? '♯'.repeat(offset) : '♭'.repeat(-offset);
      return {
        pc,
        degree,
        name: letters[letter] + accidental,
        label: intervalNames[degree],
        color: i,
      };
    });
  }
  const open = {
    major: {
      0: [-1, 3, 2, 0, 1, 0],
      2: [-1, -1, 0, 2, 3, 2],
      4: [0, 2, 2, 1, 0, 0],
      5: [1, 3, 3, 2, 1, 1],
      7: [3, 2, 0, 0, 0, 3],
      9: [-1, 0, 2, 2, 2, 0],
    },
    minor: { 2: [-1, -1, 0, 2, 3, 1], 4: [0, 2, 2, 0, 0, 0], 9: [-1, 0, 2, 2, 1, 0] },
    dom7: {
      0: [-1, 3, 5, 3, 5, 3],
      2: [-1, -1, 0, 2, 1, 2],
      4: [0, 2, 0, 1, 0, 0],
      7: [3, 2, 0, 0, 0, 1],
      9: [-1, 0, 2, 0, 2, 0],
    },
    maj7: { 0: [-1, 3, 2, 0, 0, 0] },
    min7: { 9: [-1, 0, 2, 0, 1, 0] },
    sus2: { 2: [-1, -1, 0, 2, 3, 0] },
    sus4: { 2: [-1, -1, 0, 2, 3, 3] },
  };
  const cache = new Map();
  function voicings(root, type, tuning) {
    const key = [root, type, tuning].join('/');
    if (cache.has(key)) return cache.get(key);
    const strings = tunings[tuning].midi,
      required = types[type][2].map((s) => (s + root) % 12);
    const best = new Map(),
      preferred = tuning === 'standard' && open[type]?.[root];
    for (let start = 1; start <= 10; start++) {
      const choices = strings.map((pitch) =>
        [
          -1,
          ...(start === 1 ? [0] : []),
          ...Array.from({ length: Math.min(4, 13 - start) }, (_, i) => i + start),
        ].filter((f) => f < 0 || required.includes((pitch + f) % 12)),
      );
      function visit(shape) {
        if (shape.length < 6) {
          for (const fret of choices[shape.length]) visit([...shape, fret]);
          return;
        }
        const first = shape.findIndex((f) => f >= 0);
        let last = shape.length - 1;
        while (last > first && shape[last] < 0) last--;
        if (first < 0 || shape.slice(first, last + 1).includes(-1)) return;
        const notes = shape.flatMap((f, i) => (f >= 0 ? [(strings[i] + f) % 12] : []));
        if (notes.length < 3 || !required.every((n) => notes.includes(n))) return;
        const held = shape.filter((f) => f > 0),
          min = held.length ? Math.min(...held) : 0,
          max = Math.max(0, ...held);
        if (start > 1 && min !== start) return;
        let fingers = 0;
        for (const fret of new Set(held)) {
          let barring = false;
          for (const f of shape) {
            if (f < fret) barring = false;
            if (f === fret && !barring) {
              fingers++;
              barring = true;
            }
          }
        }
        if (fingers > 4) return;
        const score =
          (notes[0] === root ? 20 : 0) +
          notes.length * 3 -
          fingers * 2 -
          (max - min) * 1.5 +
          shape.filter((f) => f === 0).length * 1.4;
        const slot = shape.includes(0) ? 0 : min;
        if (!best.has(slot) || score > best.get(slot).score) best.set(slot, { shape, score });
      }
      visit([]);
    }
    const results = [
      ...(preferred ? [preferred] : []),
      ...Array.from(best)
        .sort((a, b) => a[0] - b[0])
        .map((e) => e[1].shape),
    ];
    const seen = new Set();
    const out = results
      .filter((s) => {
        const k = s.join();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 8);
    cache.set(key, out);
    return out;
  }
  function identify(shape, tuning, root, type) {
    const notes = shape.flatMap((f, i) => (f >= 0 ? [(tunings[tuning].midi[i] + f) % 12] : []));
    const pcs = [...new Set(notes)];
    if (!pcs.length) return { name: 'Muted strings' };
    if (pcs.length === 1) return { name: names[pcs[0]] + ' note' };
    const roots = [...new Set([root, notes[0], ...pcs])];
    for (const r of roots)
      for (const t of new Set([type, ...Object.keys(types)])) {
        const group = tones(r, t);
        if (group.length === pcs.length && group.every((n) => pcs.includes(n.pc))) {
          return {
            root: r,
            type: t,
            name:
              names[r] +
              types[t][1] +
              (notes[0] === r ? '' : '/' + group.find((n) => n.pc === notes[0]).name),
          };
        }
      }
    return { name: 'Custom shape' };
  }
  let context;
  const stringSamples = new Map();

  function pluckedString(midi) {
    if (stringSamples.has(midi)) return stringSamples.get(midi);
    const sampleRate = context.sampleRate;
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const period = Math.max(2, Math.round(sampleRate / frequency + 0.5));
    const wave = new Float32Array(period);
    for (let j = 0; j < period; j++) wave[j] = Math.random() * 2 - 1;
    const buffer = context.createBuffer(1, Math.round(sampleRate * 2.8), sampleRate);
    const out = buffer.getChannelData(0);
    for (let j = 0; j < out.length; j++) {
      const k = j % period;
      out[j] = wave[k];
      wave[k] = 0.4975 * (wave[k] + wave[(k + 1) % period]);
    }
    // Averaging adjacent samples shortens this delay line by half a sample.
    // Compensate for the integer delay so reference tones stay in tune.
    const sample = { buffer, playbackRate: (frequency * (period - 0.5)) / sampleRate };
    if (stringSamples.size >= 24) stringSamples.delete(stringSamples.keys().next().value);
    stringSamples.set(midi, sample);
    return sample;
  }

  async function sound(pitches, strum = true) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw Error('Audio is unavailable in this browser.');
    if (!context) context = new Audio();
    await context.resume();
    const samples = pitches.map(pluckedString);
    const start = context.currentTime + 0.008;
    samples.forEach((sample, i) => {
      const player = context.createBufferSource(),
        gain = context.createGain();
      player.buffer = sample.buffer;
      player.playbackRate.value = sample.playbackRate;
      player.connect(gain);
      gain.connect(context.destination);
      const t = start + (strum ? i * 0.064 : 0),
        level = pitches.length === 1 ? 0.88 : 0.64 / Math.sqrt(pitches.length);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(level, t + 0.006);
      gain.gain.setTargetAtTime(0.001, t + 1.65, 0.3);
      player.start(t);
      player.onended = () => {
        player.disconnect();
        gain.disconnect();
      };
    });
  }
  function pitch(buffer, sr) {
    let energy = 0;
    for (const n of buffer) energy += n * n;
    if (energy / buffer.length < 0.000035) return null;
    const low = Math.floor(sr / 425),
      high = Math.ceil(sr / 59),
      windowSize = Math.min(2048, buffer.length - high);
    const diff = new Float32Array(high + 1);
    let sum = 0;
    for (let lag = 1; lag <= high; lag++) {
      let d = 0;
      for (let j = 0; j < windowSize; j++) {
        const delta = buffer[j] - buffer[j + lag];
        d += delta * delta;
      }
      sum += d;
      diff[lag] = sum ? (d * lag) / sum : 1;
    }
    for (let lag = low; lag < high - 1; lag++)
      if (diff[lag] < 0.14) {
        while (lag < high - 1 && diff[lag + 1] < diff[lag]) lag++;
        const a = diff[lag - 1],
          b = diff[lag],
          c = diff[lag + 1],
          den = 2 * (a + c - 2 * b);
        return sr / (lag + (den ? (a - c) / den : 0));
      }
    return null;
  }
  return { names, types, tunings, tones, voicings, identify, sound, pitch };
})();
