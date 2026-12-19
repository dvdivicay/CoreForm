const assert = require("node:assert/strict");
require("node:fs").mkdirSync(".localtools", { recursive: true });
const { chromium } = require("playwright-core");
(async () => {
  const { createServer } = await import("vite");
  const server = await createServer({
    server: { host: "127.0.0.1", port: 5198, strictPort: true },
  });
  await server.listen();
  let browser;
  try {
    browser = await chromium.launch({
      channel: "chrome",
      args: ["--enable-unsafe-swiftshader"],
    });
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      deviceScaleFactor: 0.8,
    });
    page.setDefaultTimeout(12000);
    page.setDefaultNavigationTimeout(60000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning")
        console.log(m.text().slice(0, 150));
    });
    await page.addInitScript(() => {
      const date = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Asia/Manila",
      });
      const start = [
        {
          kind: "Settings",
          id: "business",
          name: "Studio",
          target: 10000000,
          rate: 15,
          watts: 150,
          life: 3000,
          reserve: 2,
          margin: 40,
          risk: 10,
          step: 5,
          minimum: 100,
        },
        {
          kind: "Printers",
          id: "M1",
          status: "Operational",
          name: "Anycubic Kobra X",
        },
      ];
      const rows = [
        ...start,
        { kind: "Customers", name: "Test customer", id: "C1" },
        {
          kind: "Jobs",
          id: "JOB-1",
          printer: "M1",
          name: "Impeller",
          date,
          hours: 4,
          status: "Printing",
          sale: "S5",
        },
        {
          kind: "Jobs",
          id: "JOB-2",
          printer: "M1",
          name: "Housing",
          date,
          hours: 8,
          status: "Queued",
        },
      ];
      for (let i = 0; i < 6; i++) {
        const d = new Date(date);
        d.setUTCDate(1);
        d.setUTCMonth(d.getUTCMonth() - 5 + i);
        const earned = d.toISOString().slice(0, 10);
        const amount = [1850, 3190, 2200, 4500, 3900, 5780][i] * 100;
        const name = [
          "Bearing housing",
          "Drive wheel",
          "Robot mount",
          "Phone stand",
          "Motor bracket",
          "Impeller",
        ][i];
        rows.push(
          {
            kind: "Orders",
            id: "O" + i,
            date: earned,
            status: "Completed",
            earned,
            customer: "C1",
            name,
            direct: Math.floor(amount * 0.29),
          },
          {
            kind: "Lines",
            sale: "O" + i,
            product: "P" + i,
            id: "L" + i,
            quantity: 1,
            amount,
          },
          {
            kind: "Payments",
            id: "PAY" + i,
            sale: "O" + i,
            date: earned,
            amount,
            type: "Balance",
          },
          {
            kind: "Expenses",
            date: earned,
            paid: earned,
            type: "Operating",
            id: "E" + i,
            amount: Math.floor(amount * 0.15),
          },
          {
            kind: "Products",
            id: "P" + i,
            date: earned,
            name,
            material: "PLA",
            status: "Active",
            category: "Engineering",
            amount,
            estimated: amount / 2,
            grams: 150,
            hours: 3,
          },
          {
            kind: "Spools",
            id: "F" + i,
            date,
            name: [
              "Obsidian",
              "Glacier",
              "Ember",
              "Natural",
              "Sunburst",
              "Azure",
            ][i],
            brand: "Prototype",
            color: ["Black", "White", "Orange", "Gray", "Yellow", "Blue"][i],
            material: i % 2 ? "PLA" : "PETG",
            amount: 85000,
            weight: 1000000,
            threshold: 200000,
          },
          {
            kind: "Adjustments",
            spool: "F" + i,
            id: "A" + i,
            weight: -[270, 560, 230, 36, 898, 360][i] * 1000,
          },
        );
        if (i > 2)
          rows.push(
            {
              kind: "Orders",
              id: "S" + i,
              date,
              customer: "C1",
              name,
              status: ["Confirmed", "Queued", "Printing"][i - 3],
              due: new Date(Date.parse(date) + (i - 4) * 86400000)
                .toISOString()
                .slice(0, 10),
            },
            {
              kind: "Lines",
              sale: "S" + i,
              product: "P" + i,
              id: "SL" + i,
              quantity: 1,
              amount,
            },
          );
      }
      window.__TAURI_INTERNALS__ = {
        invoke: async (cmd, params) => {
          if (cmd === "list")
            return location.search.includes("empty") ? start : rows;
          if (cmd === "files" && params.owner === "P0")
            return !params.name
              ? ["triangle.stl"]
              : btoa(
                  "solid test\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid test",
                );
          if (cmd === "local_model") throw Error("Offline");
          if (cmd === "save") {
            window.writeAttempted = true;
            throw Error("Write attempted");
          }
          return [];
        },
      };
    });
    const capture = async (name) => {
      await page.waitForTimeout(360);
      console.log(
        name,
        await page.evaluate(() => [
          document.querySelector("main")?.scrollWidth,
          document.querySelector("main")?.clientWidth,
          document.querySelector("main")?.scrollHeight,
        ]),
      );
      assert(
        await page.evaluate(
          () =>
            document.querySelector("main").scrollWidth <=
              document.querySelector("main").clientWidth &&
            !window.writeAttempted,
        ),
        name,
      );
      await page.screenshot({ path: ".localtools/" + name + ".png" });
    };
    const root = "http://127.0.0.1:5198/";
    await page.goto(root);
    await page.waitForSelector(".floor");
    await capture("welcome");
    await page
      .getByRole("button", { name: "Open Studio", exact: true })
      .click();
    await capture("dashboard");
    await page.getByLabel("Chart", { exact: true }).selectOption("Cash flow");
    await page.locator(".recharts-bar").first().waitFor();
    await capture("cash");
    await page.getByLabel("Toggle sidebar").click();
    await page.getByLabel("Toggle sidebar").click();
    const link = async (k) => {
      await page.locator('nav a[href="#/' + k + '"]').click();
      await page.waitForTimeout(150);
    };
    await link("Spools");
    await capture("spools");
    await page.getByRole("button", { name: "Table", exact: true }).click();
    await page.waitForSelector("table");
    await link("Orders");
    await capture("orders");
    await link("Products");
    await capture("products");
    await page
      .getByRole("button", { name: "View Bearing housing" })
      .first()
      .click();
    await page.getByText("Inspect triangle.stl").click();
    await page.waitForSelector("canvas");
    await capture("model");
    await page.getByText("Zoom in", { exact: true }).click();
    await page.getByText("Rotate left", { exact: true }).click();
    await page.getByText("Reset view").click();
    await page.keyboard.press("Escape");
    await link("Jobs");
    await capture("jobs");
    await link("Calculator");
    await capture("calculator");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await page.getByText("Explain pricing").click();
    await capture("assistant");
    await page
      .getByLabel("Question", { exact: true })
      .fill("Record PHP 150 for packaging supplies via Cash");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.getByRole("button", { name: "Confirm and save" }).waitFor();
    await capture("core-review");
    await page.getByRole("button", { name: "Discard", exact: true }).click();
    await page.locator(".assistant summary").click();
    await page.getByText("Find local models").click();
    await page.getByText(/Ollama unavailable/).waitFor();
    await page.keyboard.press("Escape");
    await link("Products");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await page.getByLabel("Draft context").selectOption("P0");
    await page.getByText("Draft a quotation", { exact: true }).click();
    await page.getByText("Review draft").click();
    await page.getByText("Save Quotes").waitFor();
    await capture("quotation");
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.getByLabel("Theme").selectOption("Light");
    await link("Dashboard");
    await capture("wide");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await page.getByLabel("Voice settings").click();
    await capture("voice-light");
    await page.keyboard.press("Escape");
    await link("Reports");
    await capture("reports");
    await page.setViewportSize({ width: 1240, height: 710 });
    await page.goto(root + "?empty#/Dashboard");
    await page.waitForSelector(".floor");
    await capture("welcome-empty");
    await page
      .getByRole("button", { name: "Open Studio", exact: true })
      .click();
    await capture("empty");
    await page.getByText("New order").click();
    await capture("editor");
    await page.keyboard.press("Escape");
    await page.getByLabel("Theme").selectOption("Dark");
    await page.getByLabel("Reduce effects").click();
    await page.setViewportSize({ width: 900, height: 600 });
    await capture("compact");
    await page.getByLabel("Welcome screen").click();
    await capture("welcome-compact");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await capture("voice-compact");
    assert.equal(
      await page
        .locator("dialog.assistant")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(33, 34, 36)",
    );
    await page.keyboard.press("Escape");
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
