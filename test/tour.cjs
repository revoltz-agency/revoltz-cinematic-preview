const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const width of [360, 1440]) {
      const p = await browser.newPage({
        viewport: { width, height: width === 360 ? 800 : 900 },
        reducedMotion: "reduce",
        hasTouch: width === 360,
      });
      p.setDefaultTimeout(3500);
      p.on("pageerror", (err) => {
        throw err;
      });
      await p.goto(process.env.TOUR_URL || "http://localhost:3000");
      await p.waitForTimeout(400);
      const chat = p.locator("#hero .hero-chat");
      const url = new URL(await chat.getAttribute("href"));
      assert.equal(url.origin, "https://wa.me");
      assert(url.searchParams.get("text").includes("Revoltz"));
      const work = await p.locator("#hero .opening-scroll").boundingBox();
      const secondary = await chat.boundingBox();
      const mark = await p.locator("#hero strong").boundingBox();
      const panel = await p.locator("#hero .opening-overlay").boundingBox();
      const lift = await p.locator("#lift button").boundingBox();
      assert(mark.y + mark.height <= panel.y);
      assert(work.x + work.width <= secondary.x);
      assert(secondary.y + secondary.height < lift.y);
      assert(lift.y + lift.height <= p.viewportSize().height);
      assert.match(await p.innerText(".pricing-scene"), /FREE[\s\S]*499/);
      assert.match(await p.innerText(".pricing-scene"), /799/);
      assert.equal(
        await p
          .locator(".pricing-scene a[href^='https://pack.revoltz.cc']")
          .count(),
        1,
      );
      assert.deepEqual(
        await p.evaluate(() => [
          document.documentElement.scrollWidth,
          [...document.querySelectorAll("a,button,input,select,summary")]
            .filter(
              (e) =>
                e.offsetWidth && (e.offsetWidth < 44 || e.offsetHeight < 44),
            )
            .map((e) => [
              e.textContent.slice(0, 18),
              e.offsetWidth,
              e.offsetHeight,
            ]),
        ]),
        [width, []],
      );
      assert(
        await p.evaluate(() =>
          [...document.links].every((a) =>
            a.getAttribute("href").startsWith("#")
              ? document.getElementById(a.hash.slice(1))
              : ["https:", "mailto:", "tel:"].includes(a.protocol),
          ),
        ),
      );
      for (const a of await p.locator("#stops a").all()) {
        await p.click("#lift button");
        await a.click();
        assert.equal(new URL(p.url()).hash, await a.getAttribute("href"));
      }
      for (const a of await p
        .locator(".nav-links a,.opening-scroll,.static-opening a")
        .all()) {
        if (await a.isVisible()) {
          await a.click();
          assert.equal(new URL(p.url()).hash, await a.getAttribute("href"));
        }
      }
      for (let id of ["scan", "dish", "dish", "send"]) await p.click("#" + id);
      assert.match(await p.innerText("#ticket"), /2 ×/);
      await p.fill("#orders", "10");
      await p.fill("#bill", "100");
      assert.match(await p.innerText("#saving"), /6,000/);
      await p.selectOption("#doctor", { index: 1 });
      await p.selectOption("#slot", { index: 1 });
      for (let id of ["book", "next", "next"]) await p.click("#" + id);
      assert.match(await p.innerText("#queue"), /Doctor B.*11:00.*Your turn/);
      for (const style of await p.locator("#styles button").all()) {
        await style.click();
        assert.equal(await style.getAttribute("aria-pressed"), "true");
      }
      for (const faq of await p.locator("summary").all()) {
        await faq.press("Enter");
        assert(await faq.evaluate((e) => e.parentElement.open));
      }
      await p.click(".desk-submit");
      assert(await p.locator("form:invalid").count());
      for (const [name, value] of Object.entries({
        name: "Test",
        business: "Demo",
        email: "test@example.invalid",
        message: "Preview only",
      }))
        await p.fill("[name=" + name + "]", value);
      let received = false;
      await p.route("**/api/audit/requests", (r) =>
        r.fulfill({ json: { received } }),
      );
      await p.click(".desk-submit");
      await p.waitForSelector("#desk-status a");
      received = true;
      await p.click(".desk-submit");
      await p.waitForFunction(() =>
        document.querySelector("#desk-status").textContent.includes("received"),
      );
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const errors = await p.evaluate(async () =>
        (await axe.run()).violations
          .filter((v) => ["critical", "serious"].includes(v.impact))
          .map((v) => [v.id, v.nodes.map((n) => n.target)]),
      );
      assert.deepEqual(errors, []);
      await p.screenshot({ path: "tour" + width + ".png", fullPage: true });
      console.log(width, "passed");
    }
  } finally {
    await browser.close();
  }
}
run();
