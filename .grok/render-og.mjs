import { chromium } from "playwright";
import { pathToFileURL } from "node:url";

const browser = await chromium.launch({
  args: ["--font-render-hinting=none", "--disable-lcd-text"],
});
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 2,
});
const url = pathToFileURL("/workspace/.grok/og-card.html").href;
await page.goto(url, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await document.fonts.ready;
});
const metrics = await page.evaluate(() => {
  const word = document.getElementById("word");
  const tag = document.getElementById("tag");
  const wr = word.getBoundingClientRect();
  const tr = tag.getBoundingClientRect();
  const cs = getComputedStyle(word);
  return {
    fontFamily: cs.fontFamily,
    fontSize: cs.fontSize,
    word: { x: wr.x, y: wr.y, w: wr.width, h: wr.height, text: word.textContent },
    tag: { x: tr.x, y: tr.y, w: tr.width, h: tr.height, text: tag.textContent },
    fonts: [...document.fonts].map((f) => `${f.family} ${f.status} ${f.weight}`),
  };
});
console.log(JSON.stringify(metrics, null, 2));
await page.screenshot({
  path: "/workspace/.grok/og-raw.png",
  type: "png",
  clip: { x: 0, y: 0, width: 1200, height: 630 },
});

const icon = await browser.newPage({
  viewport: { width: 128, height: 64 },
  deviceScaleFactor: 2,
});
await icon.setContent(`<!DOCTYPE html><html><body style="margin:0;background:#0c0b09;display:flex;gap:16px;align-items:center;padding:8px">
<img src="${pathToFileURL("/workspace/public/favicon.svg").href}" width="16" height="16"/>
<img src="${pathToFileURL("/workspace/public/favicon.svg").href}" width="32" height="32"/>
</body></html>`);
await icon.screenshot({ path: "/workspace/.grok/favicon-raster.png", type: "png" });
await browser.close();
