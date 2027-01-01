import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" }).catch(() => {});
await page.waitForTimeout(1500);
const r = await page.evaluate(() => {
  const combos = {
    "plain webgl2": { },
    "molstar-attribs": { powerPreference: "high-performance", failIfMajorPerformanceCaveat: false, antialias: true, preserveDrawingBuffer: true, alpha: true, depth: true, premultipliedAlpha: true },
    "no-powerpref": { failIfMajorPerformanceCaveat: false, antialias: true, preserveDrawingBuffer: true, alpha: true, depth: true, premultipliedAlpha: true },
    "powerpref-low": { powerPreference: "low-power", antialias: true, preserveDrawingBuffer: true },
    "webgl1-molstar": { powerPreference: "high-performance", failIfMajorPerformanceCaveat: false, antialias: true, preserveDrawingBuffer: true, preferWebGl1: true },
    "caveat-true": { powerPreference: "high-performance", failIfMajorPerformanceCaveat: true, antialias: true, preserveDrawingBuffer: true },
  };
  const out = {};
  for (const [name, attrs] of Object.entries(combos)) {
    if (!attrs) continue;
    try {
      const c = document.createElement("canvas");
      let ctx = null;
      if (attrs.preferWebGl1) { delete attrs.preferWebGl1; ctx = c.getContext("webgl", attrs); }
      else ctx = c.getContext("webgl2", attrs);
      out[name] = ctx ? "OK" : "NULL";
    } catch (e) { out[name] = "THROW: " + e.message.slice(0, 80); }
  }
  return out;
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
