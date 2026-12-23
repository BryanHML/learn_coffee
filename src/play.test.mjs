// Opens the café in a hidden Chrome the size of a small laptop window and plays it with real mouse clicks, at 6 times speed:
// a mocha in lesson 8, with hints (once poured short, so made again), then from memory with one wrong pick (no pass), then without (a pass), the certificate, and a latte in free practice.
// Run `python serve.py`, then: node src/play.test.mjs [address]. Set CHROME if Chrome is somewhere unusual.
// shortcut: lessons 1 to 7 are only checked for loading. Add a player per lesson when one breaks.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
assert(chrome, 'Chrome was not found. Set CHROME to its path.');

// These two run inside the page.
function faster() {
  const real = performance.now.bind(performance), next = requestAnimationFrame.bind(window), now = () => real() * 6;
  performance.now = now;
  window.requestAnimationFrame = (f) => next(() => f(now()));
}
function helpers() {
  window.title = () => document.querySelector('#panel h2')?.textContent ?? '';
  window.until = async (what, look) => {
    let found;
    for (const end = Date.now() + 15000; Date.now() < end;) {
      found = look();
      if (found && !found.covered) return found;
      await new Promise((r) => setTimeout(r, 5));
    }
    throw new Error(`waited too long for "${what}" at "${title()}"${found ? `: it is under ${found.covered}` : ''}`);
  };
  // Where to click the button, choice or name tag that starts with this text. Nothing may lie on top of it.
  window.spot = async (text) => {
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame); // a used tag goes away on the next frame
    return until(text, () => {
      const it = [...document.querySelectorAll('.choices button, .chips span, .part:not([hidden]) span')].find((b) => b.innerText.startsWith(text));
      if (!it) return null;
      it.scrollIntoView({ block: 'center' });
      const r = it.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y);
      return it.contains(top) ? { x, y } : { covered: (top?.closest('[id]') ?? top)?.id || 'something' };
    });
  };
  window.number = (kind, i = 0) => +(document.querySelectorAll(`[data-kind=${kind}] b`)[i]?.textContent ?? 0);
}

// Plays the café through `js` (runs in the page) and `mouse` (a real mouse).
async function play(js, mouse, type) {
  const click = async (...texts) => { for (const text of texts) { const { x, y } = await js(`spot(${JSON.stringify(text)})`); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); } };
  const when = (check) => js(`until(${JSON.stringify(check)}, () => ${check})`);
  const pour = async (ml) => { await click('Milk jug'); await when(`number('pour') >= ${ml}`); await click('Stop'); };
  const clearUp = async () => { // resolves with whether the drink passed
    await when(`title() !== 'Stop when it is right' && [...document.querySelectorAll('.choices button')].some((b) => b.innerText.startsWith('Clear up'))`);
    const passed = await js(`!!document.querySelector('#panel > .stamp')`);
    await click('Clear up');
    return passed;
  };
  const mocha = async (ml = 176) => { await click('Chocolate', 'Milk with thin foam'); await pour(ml); return clearUp(); };
  await when(`document.getElementById('loader').classList.contains('done')`);
  await new Promise((r) => setTimeout(r, 1200)); // the curtain is still opening
  await click('8', 'Mocha', 'Make it with hints');
  const short = await mocha(100); // too little milk: it has to be made again
  const hints = await mocha();
  await click('Start');
  await click('Nothing'); // a wrong pick shows the answer, so it can't pass
  const slipped = await mocha();
  await when(`title() === 'Not a pass this time'`);
  const early = await js(`localStorage.getItem('espresso.finished')`);
  await click('Pick another drink', 'Mocha', 'Make it from memory');
  const memory = await mocha();
  await when(`title() === 'You know the mocha'`);
  await js(`localStorage.setItem('espresso.finished', '[1,2,3,4,5,6,7,8]')`); // as if the others were done too
  await click('Finish lesson');
  await when(`title() === 'Your certificate'`);
  await type('Test Pig');
  await click('Save as PDF');
  await when(`document.querySelector('.say').innerText.startsWith('Saved')`);
  await click('Back to lessons');
  await when(`title().startsWith('All done') && !document.getElementById('certificate')`);
  const stamped = await js(`!!document.querySelector('.choices button:nth-child(8) .stamp')`);

  await click('豚', 'Latte', 'Set the machine', 'Nothing', 'Prepare it for me', 'Brew lever');
  await when(`number('shot') >= 35`);
  await click('Stop', 'Use it for the latte', 'Milk with thin foam', 'Start', 'Steam knob', 'Milk jug', 'Steam knob');
  await when(`number('milk', 1) >= 24`);
  await click('Sink the tip');
  await when(`number('milk') >= 58`);
  await click('Steam off', 'Steam knob', 'Milk jug', 'Next');
  await pour(195);
  const latte = await clearUp();

  const bar = await js(`(({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 }))(document.querySelector('#sound input').getBoundingClientRect())`);
  await mouse('mouseWheel', bar.x, bar.y, { deltaX: 0, deltaY: -100 });
  await when(`document.querySelector('#sound output').textContent === '30%'`);
  return { short, hints, slipped, early, memory, stamped, latte };
}

const profile = mkdtempSync(join(tmpdir(), 'cafe-')), port = join(profile, 'DevToolsActivePort');
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
try {
  for (let i = 0; i < 100 && !existsSync(port); i++) await new Promise((r) => setTimeout(r, 100));
  const pages = await (await fetch(`http://127.0.0.1:${readFileSync(port, 'utf8').split('\n')[0]}/json`)).json();
  const socket = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl), waiting = new Map(), errors = [];
  await new Promise((r) => { socket.onopen = r; });
  socket.onmessage = ({ data }) => {
    const { id, result, method, params } = JSON.parse(data);
    waiting.get(id)?.(result);
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((r) => { waiting.set(waiting.size + 1, r); socket.send(JSON.stringify({ id: waiting.size, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${faster})();(${helpers})()` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 585, deviceScaleFactor: 1, mobile: false });
  const opened = new Promise((r) => { socket.addEventListener('message', ({ data }) => data.includes('Page.domContentEventFired') && r()); });
  const { errorText } = await send('Page.navigate', { url: process.argv[2] ?? 'http://localhost:8123/' });
  assert(!errorText, `The café is not running (${errorText}). Start it with: python serve.py`);
  await opened;
  const js = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    assert(!exceptionDetails, exceptionDetails?.exception?.description);
    return result.value;
  };
  const mouse = (type, x, y, more = { button: 'left', clickCount: 1 }) => send('Input.dispatchMouseEvent', { type, x, y, ...more });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: profile });
  assert.deepEqual(await play(js, mouse, (text) => send('Input.insertText', { text })), { short: false, hints: true, slipped: false, early: null, memory: true, stamped: true, latte: true });
  assert.equal(readFileSync(join(profile, 'Pig Pig Coffee certificate.pdf'), 'latin1').slice(0, 5), '%PDF-');
  assert.deepEqual(errors, []);
  console.log('lesson 8, the certificate and free practice play from start to finish');
  socket.close();
} finally {
  browser.kill();
  await new Promise((r) => setTimeout(r, 700)); // Chrome lets go of its folder a moment later
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system clears its temp folder */ }
}
