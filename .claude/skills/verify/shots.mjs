// Drives the pages as annotator and admin, saves screenshots, and lists what a machine can see is wrong.
// Started by run.sh. The list is a help, not the verdict: always look at the screenshots too.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";

const { BASE, PROJECT, OUT, ONLY, ROOT, VERIFY_PASSWORD } = process.env;
const { chromium } = createRequire(join(ROOT, "front/package.json"))("playwright-core");

function browserPath() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const own = chromium.executablePath();
  if (existsSync(own)) return own;
  // playwright-core wants one exact build; any installed Chromium will do
  const base = join(homedir(), ".cache/ms-playwright");
  for (const d of existsSync(base) ? readdirSync(base).sort().reverse() : [])
    for (const p of ["chrome-linux-arm64/chrome", "chrome-linux/chrome", "chrome-linux64/chrome"])
      if (existsSync(join(base, d, p))) return join(base, d, p);
  throw new Error("no Chromium: set CHROMIUM=/path/to/chrome");
}

const SIZES = {
  narrow: { width: 320, height: 640 },
  iphone: { width: 390, height: 844 },
  ipad: { width: 820, height: 1180 },
  laptop: { width: 1440, height: 900 },
};
const Q = `?annotation_project_uuid=${PROJECT}`;
const PAGES = {
  anotator: { home: "/", label: `/annotation_projects/detail/annotation/${Q}`, profile: "/profile/", about: "/about/" },
  admin: {
    home: "/",
    projects: "/annotation_projects/",
    project: `/annotation_projects/detail/${Q}`,
    report: `/annotation_projects/detail/report/${Q}`,
    accounts: "/accounts/",
  },
};
const BLIND = /rimba_(metode|skor|sumber|kolam|ulang)/;
const found = [];
const add = (shot, what) => found.push(`${shot}: ${what}`);

// Runs in the page.
function inspect(lang) {
  const out = [];
  const say = (e) => `<${e.tagName.toLowerCase()}> "${(e.innerText || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 50)}"`;
  const W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 1)
    out.push(`page scrolls sideways (${document.documentElement.scrollWidth} px on ${W})`);
  const shown = (e) => {
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  // inside a table or tab bar that scrolls sideways on purpose
  const scrolls = (e) => {
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement)
      if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) return true;
    return false;
  };
  const small = {};
  for (const e of document.body.querySelectorAll("*")) {
    if (e.closest("svg,canvas,script,style")) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own || !shown(e)) continue;
    const cs = getComputedStyle(e);
    if (parseFloat(cs.fontSize) < 11) (small[cs.fontSize] ??= []).push(say(e));
    if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(cs.overflowX) && cs.display !== "inline" && !e.title)
      out.push(`text cut off: ${say(e)}`);
  }
  for (const [px, list] of Object.entries(small)) out.push(`text of ${px}, e.g. ${list[0]}`);
  const buttons = [...document.querySelectorAll("button, a[href], [role=button]")].filter(shown);
  for (const e of buttons) {
    const r = e.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (r.right > W + 1 || r.left < -1) out.push(...(scrolls(e) ? [] : [`outside the screen: ${say(e)}`]));
    else if (y > 0 && y < innerHeight) {
      const top = document.elementFromPoint(x, y);
      // a bar pinned to an edge covers what scrolls under it: that is fine
      let pinned = false;
      for (let p = top; p; p = p.parentElement) pinned ||= /fixed|sticky/.test(getComputedStyle(p).position);
      if (top && !pinned && !e.contains(top) && !top.contains(e)) out.push(`covered by ${say(top)}: ${say(e)}`);
    }
    if (e.tagName === "BUTTON" && e.innerText.trim().length <= 16) {
      const range = document.createRange();
      const lines = new Set();
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        range.selectNodeContents(walk.currentNode);
        if ([...range.getClientRects()].length > 1) lines.add(walk.currentNode.textContent.trim());
      }
      if (lines.size) out.push(`short button on two lines: ${say(e)}`);
    }
  }
  for (const p of new Set(buttons.map((b) => b.parentElement))) {
    const row = [...p.children].filter((c) => c.tagName === "BUTTON" && c.innerText.trim() && shown(c)).map((c) => c.getBoundingClientRect());
    const same = row.filter((r) => Math.abs(r.top + r.height / 2 - row[0].top - row[0].height / 2) < 4);
    const h = same.map((r) => r.height);
    if (same.length > 1 && Math.max(...h) - Math.min(...h) > 2) out.push(`buttons of different height in one row: ${say(p)}`);
  }
  if (lang === "en") {
    const id = document.body.innerText.match(/[^\n]*\b(yang|tidak|belum|klip|jawaban|memuat|dengan|untuk)\b[^\n]*/i);
    if (id) out.push(`Indonesian on the English page: "${id[0].trim().slice(0, 70)}"`);
  }
  return [...new Set(out)];
}

const browser = await chromium.launch({ executablePath: browserPath() });

async function open(role, lang) {
  const ctx = await browser.newContext({ viewport: SIZES.iphone, locale: lang === "id" ? "id-ID" : "en-GB" });
  await ctx.addInitScript((l) => {
    localStorage.setItem("rimba-lang", l);
    // counts React commits, to find a page that keeps rendering while nobody touches it
    window.__commits = 0;
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true, renderers: new Map(), inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {},
      onCommitFiberRoot: () => { window.__commits++; },
    };
  }, lang);
  const page = await ctx.newPage();
  page.at = `${role}-login`;
  page.on("pageerror", (e) => add(page.at, `page error: ${e.message.slice(0, 160)}`));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && add(page.at, `console: ${m.text().slice(0, 160)}`));
  page.on("response", async (r) => {
    if (r.status() >= 400 && !r.url().includes("/cdn-cgi/") && !page.at.endsWith("login"))
      add(page.at, `HTTP ${r.status()} ${new URL(r.url()).pathname}`);
    if (role !== "admin" && r.url().includes("/api/")) {
      const body = await r.text().catch(() => "");
      if (BLIND.test(body)) add(page.at, `BLIND FEATURE SENT TO AN ANNOTATOR: ${new URL(r.url()).pathname}`);
    }
  });
  await page.goto(`${BASE}/login/`);
  await page.fill("[name=username]", role === "admin" ? role : `${role}-${lang}`);
  await page.fill("[name=password]", VERIFY_PASSWORD);
  await page.press("[name=password]", "Enter");
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 15000 });
  const me = await page.request.get(`${BASE}/api/v1/users/me`);
  if (!me.ok()) throw new Error(`login as ${role} did not hold (HTTP ${me.status()})`);
  return page;
}

async function shot(page, name, size, lang) {
  const key = `${name}-${size}-${lang}`;
  page.at = key;
  await page.setViewportSize(SIZES[size]);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => window.__commits);
  await page.waitForTimeout(700);
  const idle = (await page.evaluate(() => window.__commits)) - before;
  if (idle > 5) add(key, `keeps rendering while idle (${idle} commits in 0.7 s)`);
  for (const f of await page.evaluate(inspect, lang)) add(key, f);
  if (size !== "narrow") await page.screenshot({ path: join(OUT, `${key}.png`) });
}

const wanted = (n) => !ONLY || n.includes(ONLY);

async function walk(lang) {
  for (const role of ["anotator", "admin"]) {
    const page = await open(role, lang);
    if (role === "anotator") {
      // the "what's new" introduction opens by itself at the first login
      await page.waitForTimeout(1500);
      if (wanted("anotator-intro")) await shot(page, "anotator-intro", "iphone", lang);
      const close = page.getByRole("dialog").getByRole("button", { name: lang === "id" ? "Tutup" : "Close" });
      await close.click({ timeout: 5000 }).catch(() => add(page.at, "the introduction did not open or close"));
    }
    for (const [name, path] of Object.entries(PAGES[role])) {
      if (!wanted(`${role}-${name}`)) continue;
      page.at = `${role}-${name}`;
      await page.goto(BASE + path);
      for (const size of lang === "id" ? Object.keys(SIZES) : ["iphone", "laptop"])
        await shot(page, `${role}-${name}`, size, lang);
    }
    if (role === "anotator" && wanted("flow")) await flow(page, lang);
    await page.context().close();
  }
}

// The annotator's real path: answer "no", name the species, go on, open "my answers", leave the page.
async function flow(page, lang) {
  const L = lang === "id"
    ? { no: "Tidak", next: "Berikutnya", mine: "Jawabanku" }
    : { no: "No", next: "Next", mine: "My answers" };
  const btn = (text) => page.getByRole("button", { name: new RegExp(`^\\W*${text}(\\s*\\d)?\\W*$`) }).first();
  const step = async (what, f) => {
    page.at = `flow-${what}-${lang}`;
    try { await f(); return true; } catch (e) { add(page.at, `step failed: ${e.message.split("\n")[0]}`); return false; }
  };
  page.setDefaultTimeout(8000);
  await page.setViewportSize(SIZES.iphone);
  await page.goto(BASE + PAGES.anotator.label);
  if (!(await step("no", () => btn(L.no).click()))) return;
  await shot(page, "flow-1-no", "iphone", lang);
  await shot(page, "flow-1-no", "laptop", lang);
  await step("species", () => page.getByRole("button", { name: /Babbler|Broadbill|Argus/ }).first().click());
  await shot(page, "flow-2-saved", "iphone", lang);
  await step("next", () => btn(L.next).click());
  await step("mine", () => btn(L.mine).click());
  await shot(page, "flow-3-mine", "iphone", lang);
  await step("leave", async () => {
    await page.setViewportSize(SIZES.laptop);
    await page.locator('a[href="/"], a[href="/home/"]').first().click();
    await page.waitForURL((u) => !u.pathname.includes("annotation_projects"));
  });
}

await Promise.all(["id", "en"].map(walk));
await browser.close();

// the same finding on several shots is one line
const by = new Map();
for (const f of found) {
  const i = f.indexOf(": ");
  const what = f.slice(i + 2);
  by.set(what, [...(by.get(what) ?? []), f.slice(0, i)]);
}
const text = [...by].map(([w, s]) => `- ${w}\n    ${[...new Set(s)].join(", ")}`).join("\n") || "no findings";
writeFileSync(join(OUT, "report.txt"), text + "\n");
console.log(text);
process.exit(by.size ? 1 : 0);
