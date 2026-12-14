// Run from the repo root with the local preview on port 3199.
const fs = require("node:fs");
const { chromium } = require("playwright");
const fixture = require("./fixtures.cjs");
const origin = "http://127.0.0.1:3199";
const base = "tools/redesign";
const routes = fs
  .readFileSync(base + "/route-coverage.md", "utf8")
  .split(/\r?\n/)
  .filter((l) => /^\| R\d\d /.test(l) && !l.includes("| Inaccessible |"))
  .map((line) => {
    const [, id, raw] = line.split("|").map((s) => s.trim());
    const path = raw
      .replaceAll("`", "")
      .replace("(global shell)", "/home")
      .split(",")[0]
      .replace(":joinCode", "123456")
      .replace(":slug", id === "R13" ? "thu-do" : "dia-ly")
      .replace(/:(quizId|id)\b/, "3")
      .replace(/:\w+/g, "1")
      // Each Arcade game is a separate sample session.
      .replace(
        /^(\/arcade\/sessions\/)1$/,
        (m, p) => p + ({ R44: 2, R45: 3, R46: 4 }[id] ?? 1),
      );
    return { id, path };
  });
const sizes = { mobile: [390, 844], tablet: [768, 1024], desktop: [1440, 900] };
async function capture(browser, size, entry) {
  const [width, height] = sizes[size];
  const { id, path } = entry;
  const p = await browser.newPage({
    viewport: { width, height },
    locale: "en-US",
    timezoneId: "Asia/Ho_Chi_Minh",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const errors = [],
    missing = new Set(),
    calls = [];
  try {
    await p.clock.setFixedTime(new Date("2026-12-13T04:00:00Z"));
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 130)));
    await p.addInitScript((id) => {
      localStorage.setItem(
        "quizmate-theme",
        [
          "R01",
          "R02",
          "R05",
          "R09",
          "R39",
          "R41",
          "R43",
          "R45",
          "R47",
        ].includes(id)
          ? "light"
          : "dark",
      );
      // Reopen the checked Recall turn, as after a reload.
      if (id === "R43") sessionStorage.setItem("quizmate.arcade.view.1", "0");
      if (!["R01", "R02", "R04", "R05", "R09", "R39"].includes(id))
        localStorage.setItem("token", "local-fixture");
    }, id);
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin === origin && !u.pathname.startsWith("/api/"))
        return r.continue();
      const key = u.pathname.replace(/^\/api\//, "");
      const json = fixture(key, r.request().method(), id);
      calls.push(key);
      if (json !== undefined) return r.fulfill({ json });
      if (!key.startsWith("/hubs/")) missing.add(key);
      return r.fulfill({ status: 404, json: { title: "Unavailable" } });
    });
    await p.goto(origin + path);
    await p.waitForLoadState("networkidle");
    if (missing.size) await p.waitForTimeout(1100);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(250);
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const metrics = await p.evaluate(async () => {
      const a = await axe.run(document, {
        runOnly: {
          type: "tag",
          values: [
            "wcag2a",
            "wcag2aa",
            "wcag21a",
            "wcag21aa",
            "wcag22aa",
            "best-practice",
          ],
        },
      });
      const code = document.querySelector('[aria-label="1 2 3 4 5 6"]');
      return {
        url: location.pathname,
        heading: document.querySelector("h1")?.innerText,
        overflow: document.documentElement.scrollWidth - innerWidth,
        codeSize: code ? getComputedStyle(code).fontSize : undefined,
        issues: a.violations.map((v) => [v.id, v.nodes[0].target[0]]),
        text: document.body.innerText,
      };
    });
    const snap = () =>
      p.screenshot({
        type: "jpeg",
        quality: 85,
        animations: "disabled",
        caret: "hide",
      });
    let image = await snap();
    let stable = false;
    for (let i = 0; i < 4 && !stable; i++) {
      await p.waitForTimeout(250);
      const next = await snap();
      stable = image.equals(next);
      image = next;
    }
    return {
      image,
      record: {
        id,
        ...metrics,
        stable,
        errors,
        missing: [...missing],
        creates: calls.filter((k) => k === "quiz-sessions").length,
      },
    };
  } finally {
    await p.close();
  }
}
// Allow small JPEG rasterization differences, rejecting isolated high-contrast changes.
async function matches(browser, id, image, reference) {
  if (image.equals(reference)) return true;
  console.log(id, "checking pixel differences");
  const page = await browser.newPage();
  try {
    return await page.evaluate(
      async (files) => {
        const [a, b] = await Promise.all(
          files.map(async (file) => {
            const img = new Image();
            img.src = "data:image/jpeg;base64," + file;
            await img.decode();
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            return ctx.getImageData(0, 0, img.width, img.height);
          }),
        );
        if (a.width !== b.width || a.height !== b.height) return false;
        let changed = 0;
        for (let i = 0; i < a.data.length; i += 4) {
          const delta = Math.max(
            ...[0, 1, 2].map((k) => Math.abs(a.data[i + k] - b.data[i + k])),
          );
          if (delta > 20) return false;
          if (delta) changed++;
        }
        return changed <= a.width * b.height * 0.002;
      },
      [image, reference].map((file) => file.toString("base64")),
    );
  } finally {
    await page.close();
  }
}
async function run() {
  const out = process.argv[2];
  const baseline = process.argv[4];
  if (!out) throw Error("Supply an output directory");
  const path = require("node:path");
  if (baseline && path.resolve(out) === path.resolve(baseline))
    throw Error("Use a separate output directory");
  if (routes.length !== 48 || new Set(routes.map((r) => r.id)).size !== 48)
    throw Error("Expected R00 to R39 and R41 to R48");
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    console.log(browser.version());
    await Promise.all(
      Object.keys(sizes).map(async (size) => {
        const dir = out + "/" + size;
        fs.mkdirSync(dir, { recursive: true });
        const rows = [];
        for (const entry of routes) {
          if (process.argv[3] && !new RegExp(process.argv[3]).test(entry.id))
            continue;
          const { image, record } = await capture(browser, size, entry);
          const filename = entry.id + ".jpg";
          const invalid =
            !record.stable ||
            record.errors.length ||
            record.overflow ||
            record.issues.length ||
            !record.heading ||
            record.text.includes("Unexpected Application Error") ||
            record.missing.some((k) => k !== "quizzes/3/reviews/1") ||
            record.url !==
              (entry.id === "R30" ? "/quiz-sessions/1/host" : entry.path);
          if (invalid) {
            console.error(size, entry.id, "inspect observations");
            process.exitCode = 1;
          }
          if (
            baseline &&
            !(await matches(
              browser,
              entry.id,
              image,
              fs.readFileSync(baseline + "/" + size + "/" + filename),
            ))
          ) {
            console.error(size, entry.id, "screenshot changed");
            process.exitCode = 1;
          }
          fs.writeFileSync(dir + "/" + filename, image);
          rows.push(record);
          fs.writeFileSync(
            dir + "/observations.json",
            JSON.stringify(rows, null, 2) + "\n",
          );
        }
      }),
    );
  } finally {
    await browser.close();
  }
}
if (require.main === module)
  run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
module.exports = { routes, sizes, capture };
