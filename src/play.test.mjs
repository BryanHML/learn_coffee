// Opens the café in a hidden Chrome and makes a mocha, with hints and then from memory, at 6 times speed.
// Run `python serve.py`, then: node src/play.test.mjs [address]. Set CHROME if Chrome is somewhere unusual.
// shortcut: plays one drink of lesson 8, so the other lessons are only checked for loading. Add a player per lesson when one breaks.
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
async function play() {
  const title = () => document.querySelector('#panel h2')?.textContent ?? '';
  const button = (text) => [...document.querySelectorAll('.choices button')].find((b) => b.innerText.startsWith(text));
  const tag = (text) => [...document.querySelectorAll('.part:not([hidden])')].find((b) => b.textContent === text);
  const until = async (what, look) => {
    for (const end = Date.now() + 20000; Date.now() < end;) {
      const found = look();
      if (found) return found;
      await new Promise((r) => setTimeout(r, 5));
    }
    throw new Error(`waited too long for "${what}" at "${title()}"`);
  };
  const click = async (text) => (await until(text, () => button(text))).click();
  const makeMocha = async () => {
    await until('first question', () => title().includes('before the espresso'));
    await click('Chocolate');
    await until('second question', () => title().includes('which milk'));
    await click('Milk with thin foam');
    await until('pouring', () => title() === 'Pour the milk');
    (await until('milk jug', () => tag('Milk jug'))).click();
    await until('178 ml', () => +(document.querySelector('[data-kind=pour] b')?.textContent ?? 0) >= 178);
    (await until('stop', () => tag('Stop'))).click();
    await until('the result', () => button('Clear up'));
    const passed = !!document.querySelector('#panel > .stamp');
    await click('Clear up');
    return passed;
  };
  await until('the café to open', () => document.getElementById('loader').classList.contains('done'));
  await click('8'); await click('Mocha'); await click('Make it with hints');
  const hints = await makeMocha();
  await click('Start');
  const memory = await makeMocha();
  const end = await until('the end', () => button('Finish lesson') && title());
  await click('Finish lesson');
  await until('the lesson list', () => title() === 'Learn espresso');
  return { hints, memory, end, stamped: !!document.querySelector('.choices button:nth-child(8) .stamp') };
}

const profile = mkdtempSync(join(tmpdir(), 'cafe-')), port = join(profile, 'DevToolsActivePort');
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1366,768', 'about:blank'], { stdio: 'ignore' });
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
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${faster})()` });
  const opened = new Promise((r) => { socket.addEventListener('message', ({ data }) => data.includes('Page.domContentEventFired') && r()); });
  const { errorText } = await send('Page.navigate', { url: process.argv[2] ?? 'http://localhost:8123/' });
  assert(!errorText, `The café is not running (${errorText}). Start it with: python serve.py`);
  await opened;
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `(${play})()`, awaitPromise: true, returnByValue: true });
  assert(!exceptionDetails, exceptionDetails?.exception?.description);
  assert.deepEqual(result.value, { hints: true, memory: true, end: 'You know the mocha', stamped: true });
  assert.deepEqual(errors, []);
  console.log('lesson 8 plays from start to finish');
  socket.close();
} finally {
  browser.kill();
  await new Promise((r) => setTimeout(r, 700)); // Chrome lets go of its folder a moment later
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system clears its temp folder */ }
}
