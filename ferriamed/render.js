// Usage: node render.js <outdir> [fps] [onlyTimes,comma]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2], fps = +(process.argv[3] || 30), only = process.argv[4];
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(__dirname, 'scene.html'));
  const times = only ? only.split(',').map(Number) : [...Array(30 * fps).keys()].map(i => i / fps);
  for (let i = 0; i < times.length; i++) {
    const data = await p.evaluate(t => { render(t); return document.getElementById('c').toDataURL('image/jpeg', .92); }, times[i]);
    fs.writeFileSync(path.join(out, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
  }
  await b.close();
})();
