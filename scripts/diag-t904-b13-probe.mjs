/* diag-t904-b13-probe — name the dashboard's console errors and 4xx/5xx
 * responses (the t184 B13/Z5 reds' offenders, named not guessed). */
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
const bad = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("response", (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(3000);
console.log("console errors:", errors.length);
errors.slice(0, 6).forEach((e) => console.log("  ERR:", e.slice(0, 200)));
console.log("bad responses:", bad.length);
bad.slice(0, 8).forEach((b) => console.log("  BAD:", b));
await browser.close();
