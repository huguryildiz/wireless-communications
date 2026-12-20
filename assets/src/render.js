const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const path = require('path');
const {pathToFileURL} = require('url');

// Render social-preview.html to assets/social-preview.png (1280x640).
const assets = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME || undefined});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 640}, deviceScaleFactor: 1, reducedMotion: 'reduce'});
    await page.goto(pathToFileURL(path.join(__dirname, 'social-preview.html')).href);
    // Wait for the icon image to decode before the screenshot.
    await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())));
    // Fail if a chip is clipped or overlaps its neighbour.
    const boxes = await page.locator('.chip').evaluateAll(els => els.map(el => {
      const r = el.getBoundingClientRect();
      return {left: r.left, right: r.right, width: r.width, scrollWidth: el.scrollWidth};
    }));
    if (boxes.some((b, i) => b.right > 1216 || b.scrollWidth > b.width + 1 || (i && b.left < boxes[i-1].right))) {
      throw new Error('Chip clipping or overlap: ' + JSON.stringify(boxes));
    }
    await page.screenshot({path: path.join(assets, 'social-preview.png')});
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
