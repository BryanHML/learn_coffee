// The certificate for finishing every lesson: an A4 page drawn on a canvas, saved as a picture or a PDF.
const W = 2400, H = 1697; // A4 on its side, about 200 dots per inch
const INDIGO = '#1d2c4d', PAPER = '#f4f1ea', INK = '#1b1a20', SOFT = '#4d5468', STAMP = '#c8351d';
const DISPLAY = '"Dela Gothic One", "Yu Gothic UI", sans-serif', BODY = '"Zen Maru Gothic", "Yu Gothic UI", sans-serif';
const TITLE = '修了証書', CAFE = '豚豚珈琲', NUMBERS = '一二三四五六七八';

// Fonts come in small pieces, one per group of characters, so ask for the ones this name needs.
export const fontsFor = (name) => Promise.all([
  document.fonts.load(`400 99px ${DISPLAY}`, name + TITLE + CAFE + NUMBERS + 'A'), document.fonts.load(`500 40px ${BODY}`, 'A'), document.fonts.load(`700 40px ${BODY}`, 'A'),
]).catch(() => {}); // offline: drawn in the computer's own fonts

export function drawCertificate(canvas, { name, date, lessons }) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const text = (words, x, y, font, color = INK, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(words, x, y); };
  const tilted = (x, y, angle, draw) => { g.save(); g.translate(x, y); g.rotate(angle); draw(); g.restore(); };

  // Paper, with the loose fibres of washi. Always the same ones, so the page does not flicker while you type.
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.lineWidth = 2;
  for (let i = 0; i < 300; i++) {
    const x = random() * W, y = random() * H, a = random() * 7, l = 8 + random() * 26;
    g.strokeStyle = i % 3 ? 'rgba(150, 128, 92, .12)' : 'rgba(255, 255, 255, .7)';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .7) * l * 1.6, y + Math.sin(a + .7) * l * 1.6); g.stroke();
  }

  // The shop curtain: four flaps on a rod, one character each.
  const flap = (W - 160) / 4;
  [...CAFE].forEach((c, i) => {
    const x = 80 + i * flap, gap = 7;
    g.fillStyle = INDIGO;
    g.beginPath(); g.moveTo(x, 70); g.lineTo(x + flap, 70); g.lineTo(x + flap, 150);
    g.lineTo(x + flap - gap, 372 + i % 2 * 10); g.quadraticCurveTo(x + flap / 2, 392 - i % 2 * 16, x + gap, 380 - i % 2 * 8); g.lineTo(x, 150); g.fill();
    text(c, x + flap / 2, 312, `400 190px ${DISPLAY}`, PAPER, 'center');
  });
  const rod = g.createLinearGradient(0, 52, 0, 88);
  rod.addColorStop(0, '#7a4a33'); rod.addColorStop(.45, '#4b2a1c'); rod.addColorStop(1, '#2c170f');
  g.fillStyle = rod; g.beginPath(); g.roundRect(48, 52, W - 96, 36, 18); g.fill();

  // The title reads downwards on the right, as on a Japanese certificate.
  [...TITLE].forEach((c, i) => text(c, 2170, 640 + i * 225, `400 200px ${DISPLAY}`, INK, 'center'));

  text('Certificate of completion', 170, 540, `700 50px ${BODY}`, SOFT);
  let size = 170;
  do g.font = `400 ${size -= 4}px ${DISPLAY}`; while (g.measureText(name).width > 1720 && size > 40);
  text(name, 170, 735, g.font);
  g.fillStyle = INK; g.fillRect(170, 785, 1720, 5);
  text('finished all eight lessons at Pig Pig Coffee, and has learned to', 170, 875, `500 50px ${BODY}`);
  text('make espresso, steam milk and build the whole café menu.', 170, 943, `500 50px ${BODY}`);

  // One ink stamp per lesson, none of them quite straight.
  lessons.forEach((lesson, i) => {
    const x = 235 + i * 226;
    tilted(x, 1105, [-.14, .06, -.05, .12, -.1, .04, -.13, .08][i], () => {
      g.fillStyle = STAMP; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.fill();
      g.strokeStyle = PAPER; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke();
      text(NUMBERS[i], 0, 23, `400 64px ${DISPLAY}`, PAPER, 'center');
    });
    g.font = `500 33px ${BODY}`;
    const lines = [''];
    for (const word of lesson.split(' ')) {
      const longer = `${lines.at(-1)} ${word}`.trim();
      if (g.measureText(longer).width > 205) lines.push(word); else lines[lines.length - 1] = longer;
    }
    lines.forEach((line, n) => text(line, x, 1222 + n * 42, g.font, INK, 'center'));
  });

  // Two pigs trot along the bottom, one after the other.
  const pig = (x, y, s) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.strokeStyle = g.fillStyle = '#e39a8c'; g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 7; g.stroke(new Path2D('M-72 -62c-16-4-24 6-17 14s17 0 11-9')); // tail
    g.lineWidth = 19; g.stroke(new Path2D('M-46 -30l-14 24M-24 -26l8 22M30 -26l-8 22M48 -30l16 22')); // legs
    g.beginPath(); g.ellipse(0, -58, 74, 44, 0, 0, 7); g.ellipse(68, -80, 38, 35, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(103, -74, 13, 16, 0, 0, 7); g.fill();
    g.fillStyle = '#c9776a'; g.fill(new Path2D('M46 -100q-14-12-10-32 22 0 34 18z')); // ear
    g.beginPath(); g.ellipse(107, -74, 7, 11, 0, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(80, -88, 5, 0, 7); g.fill();
    g.restore();
  };
  g.fillStyle = INDIGO; g.fillRect(170, 1560, 1720, 5);
  pig(1500, 1560, .9); pig(1745, 1560, 1.1);
  text(date, 170, 1500, `400 62px ${DISPLAY}`);

  // The café's seal.
  tilted(2170, 1520, -.05, () => {
    g.fillStyle = STAMP; g.beginPath(); g.roundRect(-92, -92, 184, 184, 14); g.fill();
    g.strokeStyle = PAPER; g.lineWidth = 5; g.beginPath(); g.roundRect(-80, -80, 160, 160, 8); g.stroke();
    [[34, -8], [34, 62], [-34, -8], [-34, 62]].forEach(([x, y], i) => text(CAFE[i], x, y, `400 62px ${DISPLAY}`, PAPER, 'center'));
  });
}

// A PDF holding one A4 page, filled by one JPEG. Returns the pieces of the file.
export function pdf(jpeg, width, height) {
  const page = '841.89 595.28', fill = `q ${page.replace(' ', ' 0 0 ')} 0 0 cm /I Do Q`;
  const objects = [
    ['<</Type/Catalog/Pages 2 0 R>>'],
    ['<</Type/Pages/Count 1/Kids[3 0 R]>>'],
    [`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${page}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`],
    [`<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>stream\n`, jpeg, '\nendstream'],
    [`<</Length ${fill.length}>>stream\n${fill}\nendstream`],
  ];
  const parts = ['%PDF-1.4\n'], starts = [];
  let at = parts[0].length; // every letter here is one byte
  const add = (piece) => { parts.push(piece); at += piece.length; };
  objects.forEach((object, i) => { starts.push(at); [`${i + 1} 0 obj\n`, ...object, '\nendobj\n'].forEach(add); });
  parts.push(`xref\n0 6\n0000000000 65535 f \n${starts.map((s) => `${String(s).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);
  return parts;
}

// Saves what is on the canvas to the downloads folder. Resolves with the name of the file.
export async function save(canvas, kind) {
  const picture = await new Promise((done) => canvas.toBlob(done, kind === 'pdf' ? 'image/jpeg' : 'image/png', .95));
  const file = kind === 'pdf' ? new Blob(pdf(new Uint8Array(await picture.arrayBuffer()), canvas.width, canvas.height), { type: 'application/pdf' }) : picture;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `Pig Pig Coffee certificate.${kind}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000); // the browser is still reading it
  return link.download;
}
