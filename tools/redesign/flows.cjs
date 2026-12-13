const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fixture = require("./fixtures.cjs");
const { sizes } = require("./capture.cjs");
const origin = "http://127.0.0.1:3199";

async function verify(browser, size) {
  const [width, height] = sizes[size];
  const p = await browser.newPage({
    viewport: { width, height },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(5500);
  const button = (name) => p.getByRole("button", { name, exact: true });
  let login = false,
    submission,
    persona = "R08";
  try {
    await p.clock.setFixedTime(new Date("2026-12-13T04:00:00Z"));
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin === origin && !u.pathname.startsWith("/api/"))
        return r.continue();
      const key = u.pathname.replace(/^\/api\//, "");
      if (key === "quiz-sessions/1/guest-tokens")
        return r.fulfill({
          json: {
            sessionId: 1,
            guestId: "local-guest",
            displayName: "An",
            token: "fixture",
            expiresAt: "2026-12-14T04:00:00Z",
          },
        });
      if (key === "assignments/mine") {
        const first = fixture(key, "GET", persona).items[0];
        return r.fulfill({
          json: {
            page: 1,
            pageSize: 12,
            totalCount: 2,
            items: [
              {
                ...first,
                id: 2,
                title: "Later assignment",
                dueAt: "2026-12-18T12:00:00Z",
              },
              first,
            ],
          },
        });
      }
      if (key === "quizzes" && u.search.includes("missingquiz"))
        return r.fulfill({
          json: { items: [], page: 1, pageSize: 12, totalCount: 0 },
        });
      if (key === "auth/login")
        return login
          ? r.fulfill({
              json: {
                ...fixture("auth/me", "GET", "R08"),
                token: "local-fixture",
              },
            })
          : r.fulfill({ status: 400, json: { title: "Invalid details" } });
      if (key === "results" && r.request().method() === "POST")
        submission = r.request().postDataJSON();
      if (["classrooms/1", "assignments/1"].includes(key))
        assert.notEqual(r.request().method(), "DELETE");
      if (key === "quizzes/3/draft") {
        const draft = structuredClone(fixture(key, "GET", persona));
        draft.timeMinutes = null;
        draft.questions[0].answers.forEach((a) => (a.isCorrect = false));
        return r.fulfill({ json: draft });
      }
      const json = fixture(key, r.request().method(), persona);
      return json === undefined
        ? r.fulfill({ status: 404, json: { title: "Unavailable" } })
        : r.fulfill({ json });
    });
    await p.goto(origin + "/");
    const join = p.locator("main input").first();
    const box = await join.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= height);
    console.log(size, "R01 join input bottom", box.y + box.height);
    await join.fill("123456");
    if (!p.url().includes("/join/")) await join.press("Enter");
    await p.waitForURL("**/join/123456");
    const guest = p.locator("#guest-display-name");
    assert.equal(await guest.getAttribute("maxlength"), "50");
    await guest.fill("An");
    await guest.press("Enter");
    await p.waitForURL("**/quizzes/participate/1");
    console.log(
      size,
      "R02 F03 guest submitted via Enter, participant route reached",
    );
    await p.goto(origin + "/library");
    await p.waitForURL("**/login?**");
    const original = p.url();
    const identifier = p.locator('input[name="identifier"]');
    const password = p.locator('input[name="password"]');
    await identifier.fill("student");
    await password.fill(crypto.randomUUID());
    await p.getByText("Show", { exact: true }).click();
    assert.equal(await password.getAttribute("type"), "text");
    await p.getByText("Hide", { exact: true }).click();
    await button("Sign in").click();
    await p.waitForLoadState("networkidle");
    assert.equal(p.url(), original);
    assert.equal(await identifier.inputValue(), "student");
    assert((await password.inputValue()).length > 0);
    login = true;
    await button("Sign in").click();
    await p.waitForURL("**/library**");
    await p.getByRole("heading", { name: "My Library" }).waitFor();
    console.log(size, "R05 F05 login retry returned to Library");
    await p.goto(origin + "/home");
    const link = p
      .getByRole("link", { name: "QA Dogfood – Thủ đô các nước", exact: true })
      .last();
    await link.scrollIntoViewIfNeeded();
    assert((await p.locator("main").innerText()).includes("Ôn tập giữa kỳ"));
    assert(!(await p.locator("main").innerText()).includes("Later assignment"));
    await link.focus();
    await p.keyboard.press("Shift+Tab");
    await p.keyboard.press("Tab");
    assert(
      await link.evaluate(
        (a) =>
          a === document.activeElement &&
          parseFloat(getComputedStyle(a.closest(".group")).outlineWidth) >= 2,
      ),
      "visible keyboard outline around the card",
    );
    const hits = await link.evaluate((a) => {
      const card = a.closest(".group"),
        rect = card.getBoundingClientRect();
      return (
        document.elementFromPoint(rect.left + 7, rect.top + 8)?.closest("a") ===
        a
      );
    });
    assert(hits, "card edge must activate link");
    await p.keyboard.press("Enter");
    await button("Start Quiz").click();
    await p.getByRole("radio", { name: "Hà Nội" }).waitFor();
    const next = button("Next");
    const bottom = (await next.boundingBox()).y;
    await p.keyboard.press("1");
    await next.click();
    await p.keyboard.press("2");
    assert(Math.abs((await next.boundingBox()).y - bottom) < 2);
    await next.click();
    await p.keyboard.press("1");
    await button("Flag").click();
    await button("Review & submit").click();
    await button("Submit Quiz").click();
    await button("Submit").click();
    await p.waitForURL("**/quizzes/3/results/1");
    await p.getByText("Not passed", { exact: true }).waitFor();
    const text = await p.locator("main").innerText();
    assert(
      text.includes("3. Thủ đô") &&
        text.indexOf("3. Thủ đô") < text.indexOf("1. Thủ đô"),
    );
    assert.equal(submission.publishedId, 5);
    assert.deepEqual(
      submission.resultAnswers.map((a) => a.answerId),
      [10, 21, 30],
    );
    console.log(
      size,
      "R29 R31 F01 result answers preserved, incorrect question first",
    );
    persona = "R19";
    for (const [path, name, action] of [
      ["/assignments/1", "Ôn tập giữa kỳ", "Delete assignment"],
      ["/classrooms/1", "Địa lý 10A", "Delete classroom"],
    ]) {
      await p.goto(origin + path);
      await button("Actions for " + name).click();
      await p.getByRole("menuitem", { name: action }).click();
      const dialog = p.getByRole("alertdialog");
      await dialog.waitFor();
      if (path.startsWith("/classrooms")) {
        assert(await button(action).isDisabled());
        await dialog.getByRole("textbox").fill(name);
        assert(await button(action).isEnabled());
      }
      await p.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      console.log(size, action, "confirmed guard, dismissed without deletion");
    }
    await p.goto(origin + "/question-bank");
    await button("Build from matrix").click();
    const drawer = p.getByRole("dialog");
    await drawer.waitFor();
    console.log(
      size,
      "R24",
      Math.round((await drawer.boundingBox()).width),
      (await drawer.innerText()).slice(-150),
    );
    await p.keyboard.press("Escape");
    await p.goto(origin + "/quizzes/999");
    await p.getByRole("heading", { name: "Quiz not found" }).waitFor();
    assert.equal(await button("Try again").count(), 0);
    assert.equal(await p.getByRole("alert").count(), 0);
    console.log(size, "R12 404 without retry or extra alert");
    await p.goto(origin + "/quizzes/all");
    await p.locator("main input[type=search]").first().fill("missingquiz");
    await p.waitForURL("**/*missingquiz*");
    await button("Clear filters").click();
    await p.waitForURL("**/quizzes/all");
    console.log(size, "R11 query and reset");
    await p.goto(origin + "/settings");
    const changed = () =>
      p.evaluate(
        () =>
          !window.dispatchEvent(
            new Event("beforeunload", { cancelable: true }),
          ),
      );
    const display = p.locator("input[name=displayName]");
    await display.waitFor();
    assert(!(await changed()));
    await display.fill("Edited");
    await p.waitForTimeout(200);
    assert(await changed());
    console.log(size, "R26 beforeunload prevented after edit");
    await p.goto(origin + "/quizzes/3/edit");
    await p.getByRole("heading", { name: "Edit Quiz" }).first().waitFor();
    await button("Publish").click();
    await p.waitForTimeout(400);
    const messages = p.locator("main [role=alert] button");
    assert.equal(await messages.count(), 1);
    assert.match(await messages.first().innerText(), /correct answer/);
    await messages.last().click();
    await p.waitForTimeout(250);
    assert.equal(
      await p.evaluate(() => document.activeElement.tagName),
      "INPUT",
    );
    console.log(size, "R27 validation linked to input in edit mode");
  } finally {
    await p.close();
  }
}
async function run() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const size of Object.keys(sizes)) await verify(browser, size);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
