// Every sound is made here from hiss and tones, so there is nothing to download.
import { FOAM } from './coffee.js';

// Sounds that last. Each is a mix of layers: [source, filter, filter pitch, sharpness, loudness, tone].
const LASTING = {
  grinder: [['sawtooth', 'lowpass', 620, 1, .1, 116], ['hiss', 'bandpass', 1700, .6, .09], ['crackle', 'bandpass', 2400, .7, .8]],
  pump: [['triangle', 'lowpass', 500, 1, .16, 100], ['sawtooth', 'bandpass', 640, 1, .09, 100], ['hiss', 'bandpass', 520, .8, .07]],
  trickle: [['crackle', 'bandpass', 1500, 1.4, 1.2], ['hiss', 'bandpass', 1100, 1, .04]],
  splash: [['crackle', 'bandpass', 900, 1, .8], ['hiss', 'bandpass', 1300, .8, .07]],
  hiss: [['hiss', 'highpass', 3800, .5, .13]],
  tear: [['crackle', 'bandpass', 4200, .8, .8], ['hiss', 'bandpass', 5200, 1, .06]],
  roll: [['hiss', 'lowpass', 480, 1, .4], ['triangle', 'lowpass', 300, 1, .05, 88]],
  screech: [['sawtooth', 'bandpass', 2100, 5, .2, 1040], ['sawtooth', 'bandpass', 2300, 5, .2, 1105]],
};
// Short knocks: [pitch, seconds, loudness, hiss instead of a tone].
const SHORT = {
  knock: [[95, .16, .8], [210, .07, .35], [700, .05, .5, true]],
  tamp: [[70, .13, .5], [500, .08, .2, true]],
  clink: [[2350, .22, .1], [3720, .15, .07], [5900, .08, .04], [3000, .01, .2, true]],
  lock: [[310, .08, .22], [880, .05, .1], [1500, .04, .3, true]],
  click: [[420, .03, .1], [2200, .02, .35, true]],
  tap: [[1250, .12, .12], [240, .06, .35]],
};

// How loud each lasting sound is, 0 to 1, from what is running at the bar (`bar.heard`).
export const loudness = ({ grinding, pump, flow, purging, pouring, steam }) => ({
  grinder: +grinding,
  pump: +pump,
  trickle: flow && Math.min(1, .25 + flow / 4),
  splash: +pouring,
  hiss: purging ? 1 : steam ? .3 : 0,
  tear: +!!(steam && !steam.deep),
  roll: steam ? (steam.deep ? 1 : .3) : 0,
  screech: +!!(steam?.deep && steam.air < FOAM.thin[0]), // sunk before enough air went in
});

// The instruments, playing into `out`. Works in any audio context, so a test can listen in.
export function instruments(ctx, out = ctx.destination) {
  const make = (sample) => {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = sample();
    return buffer;
  };
  const random = () => Math.random() * 2 - 1;
  let grain = 0; // the crackle is about 150 tiny snaps a second: beans breaking, air tearing in, drops landing
  const NOISE = { hiss: make(random), crackle: make(() => { grain = Math.random() < 150 / ctx.sampleRate ? Math.random() : grain * .985; return grain * random(); }) };
  const source = (kind, tone) => {
    const s = NOISE[kind] ? new AudioBufferSourceNode(ctx, { buffer: NOISE[kind], loop: true }) : new OscillatorNode(ctx, { type: kind, frequency: tone });
    s.start();
    return s;
  };
  const lasting = Object.entries(LASTING).map(([name, layers]) => {
    const volume = new GainNode(ctx, { gain: 0 });
    for (const [kind, type, frequency, Q, gain, tone] of layers)
      source(kind, tone).connect(new BiquadFilterNode(ctx, { type, frequency, Q })).connect(new GainNode(ctx, { gain })).connect(volume);
    volume.connect(out);
    return { name, volume, now: 0 };
  });
  return {
    set(levels) {
      for (const v of lasting) if (v.now !== levels[v.name]) v.volume.gain.setTargetAtTime(v.now = levels[v.name], ctx.currentTime, .05);
    },
    hit(name) {
      const t = ctx.currentTime;
      for (const [frequency, length, loud, hiss] of SHORT[name]) {
        const volume = new GainNode(ctx, { gain: loud }), s = source(hiss ? 'hiss' : 'sine', frequency);
        volume.gain.setValueAtTime(loud, t);
        volume.gain.exponentialRampToValueAtTime(.0005, t + length);
        (hiss ? s.connect(new BiquadFilterNode(ctx, { type: 'bandpass', frequency })) : s).connect(volume).connect(out);
        s.stop(t + length);
      }
    },
  };
}

// `box` holds the on/off button, the volume bar and its number.
export function createSound(box) {
  const [button, slider, number] = box.children;
  let on = true, volume = 25, ctx = null, master = null, play = null;
  try { // fails if the browser blocks storage
    on = localStorage.getItem('espresso.sound') !== 'off';
    volume = Math.min(100, Math.max(0, parseFloat(localStorage.getItem('espresso.volume') ?? 25) || 0));
  } catch {}
  const show = () => {
    button.textContent = `Sound ${on ? 'on' : 'off'}`;
    slider.value = volume;
    number.textContent = `${Math.round(volume)}%`;
    box.classList.toggle('off', !on);
    master?.gain.setTargetAtTime(volume / 100, ctx.currentTime, .03);
  };
  const save = () => { try { localStorage.setItem('espresso.sound', on ? 'on' : 'off'); localStorage.setItem('espresso.volume', volume); } catch {} };
  // Browsers allow sound only after a click or a key press. A hidden page goes quiet, because the café stands still there.
  const settle = () => (on && !document.hidden ? ctx?.resume() : ctx?.suspend());
  const wake = () => {
    if (on && !ctx) {
      ctx = new AudioContext();
      master = new GainNode(ctx, { gain: volume / 100 });
      master.connect(ctx.destination);
      play = instruments(ctx, master);
    }
    settle();
  };
  button.onclick = () => { // the click then reaches the window and wakes or quiets the sound
    on = !on;
    show(); save();
  };
  const setVolume = (to) => { // changing the volume also turns the sound back on
    volume = Math.min(100, Math.max(0, to));
    on = true;
    show(); save(); settle();
  };
  slider.oninput = () => setVolume(+slider.value);
  // One notch of a mouse wheel is 5%. A touchpad sends many small moves, which add up smoothly.
  box.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.deltaY) setVolume(volume - Math.min(5, Math.max(-5, e.deltaY / 20)));
  }, { passive: false });
  addEventListener('click', wake);
  addEventListener('keydown', wake);
  document.addEventListener('visibilitychange', settle);
  show();
  const running = () => ctx?.state === 'running'; // otherwise knocks would pile up and all sound at once later
  return {
    update(heard) { if (running()) play.set(loudness(heard)); },
    hit(name) { if (running()) play.hit(name); },
  };
}
