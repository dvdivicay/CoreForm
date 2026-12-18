const assert = require("node:assert/strict");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { chromium } = require("playwright-core");
function speech(p) {
  return new Promise((resolve, reject) => {
    const proc = execFile(
      path.resolve("src-tauri/gen/CoreSpeech.exe"),
      [],
      { windowsHide: true, timeout: 24000, maxBuffer: 8000000 },
      (error, stdout) => {
        if (error) return reject(error);
        try {
          resolve(JSON.parse(stdout));
        } catch (e) {
          reject(e);
        }
      },
    );
    proc.stdin.end(JSON.stringify(p));
  });
}
(async () => {
  require("node:fs").mkdirSync(".localtools", { recursive: true });
  const { createServer } = await import("vite");
  const server = await createServer({
    server: { host: "127.0.0.1", port: 5199, strictPort: true },
  });
  await server.listen();
  let browser;
  try {
    browser = await chromium.launch({
      channel: "chrome",
      args: ["--mute-audio", "--autoplay-policy=no-user-gesture-required"],
    });
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      deviceScaleFactor: 0.8,
    });
    page.setDefaultTimeout(17000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const answers = [];
    await page.exposeFunction("speechTest", async (p) => {
      const result = await speech(p);
      if (p.action === "listen" || p.action === "wake") {
        answers.push(result);
        console.log("Synthetic", p.action, result);
      }
      return result;
    });
    const samples = {};
    for (const text of [
      "Show me my pending orders",
      "Hey Core",
      "Open my dashboard",
    ])
      samples[text] = await speech({
        action: "speak",
        data: text,
        name: "",
        rate: 0,
      });
    await page.addInitScript(
      ({ samples }) => {
        window.queue = [];
        window.active = [];
        window.writes = 0;
        window.__TAURI_INTERNALS__ = {
          invoke: async (cmd, p) => {
            if (cmd === "voice") return window.speechTest(p);
            if (cmd === "list")
              return [
                { id: "business", kind: "Settings", name: "Test" },
                {
                  id: "A",
                  kind: "Orders",
                  status: "Queued",
                  name: "Assembly",
                  due: "2031-10-01",
                },
              ];
            if (cmd === "save") window.writes++;
            return [];
          },
        };
        Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
          value: async () => {
            const text = window.queue.shift();
            if (!text)
              throw new DOMException("No test device", "NotFoundError");
            const ctx = new AudioContext();
            const dest = ctx.createMediaStreamDestination();
            const s = ctx.createBufferSource();
            s.buffer = await ctx.decodeAudioData(
              Uint8Array.from(atob(samples[text]), (c) => c.charCodeAt(0))
                .buffer,
            );
            s.connect(dest);
            s.start(ctx.currentTime + 0.55);
            window.active.push(dest.stream.getAudioTracks()[0]);
            return dest.stream;
          },
        });
      },
      { samples },
    );
    await page.goto("http://127.0.0.1:5199/");
    const by = (name) => page.getByRole("button", { name, exact: true });
    const shot = (name) =>
      page.screenshot({ path: ".localtools/" + name + ".png" });
    const state = (phase) =>
      page.locator('.voiceDeck[data-phase="' + phase + '"]').waitFor();
    await by("Ask").click();
    await by("Voice settings").click();
    await page.getByLabel("Enable voice interaction").check();
    await shot("voice-settings");
    await by("Back to conversation").click();
    await page.evaluate(() => window.queue.push("Show me my pending orders"));
    await page.keyboard.press("F8");
    await state("LISTENING");
    await shot("voice-input");
    await state("WAITING_FOR_CONFIRMATION");
    assert.match(
      await page.getByLabel("Question", { exact: true }).inputValue(),
      /pending orders/i,
    );
    await by("Send").click();
    await state("SPEAKING");
    await shot("voice-output");
    await by("Stop Core").click();
    await state("IDLE");
    assert.equal(await page.evaluate(() => location.hash), "#/Orders");
    await page
      .locator(".answer")
      .getByText(/Assembly/)
      .waitFor();
    await by("Voice settings").click();
    await page.getByLabel("Activation").selectOption("Wake word");
    await by("Back to conversation").click();
    await page.evaluate(() =>
      window.queue.push("Hey Core", "Open my dashboard"),
    );
    await by("Start voice").click();
    await state("WAKE_WORD_LISTENING");
    await state("WAITING_FOR_CONFIRMATION");
    await shot("wake-transcript");
    assert.match(answers[2].text, /open my dashboard/i);
    assert.equal(answers[1].text.toLowerCase(), "hey core");
    await by("Send").click();
    await state("SPEAKING");
    await by("Stop Core").click();
    assert.equal(await page.evaluate(() => location.hash), "#/Dashboard");
    await by("Voice settings").click();
    await page.getByLabel("Activation").selectOption("Continuous");
    await page.getByLabel("Review transcripts before sending").uncheck();
    await page.getByLabel("Mute Core").check();
    await by("Back to conversation").click();
    await page.evaluate(() =>
      window.queue.push(
        "Show me my pending orders",
        "Show me my pending orders",
      ),
    );
    await by("Start voice").click();
    await state("TRANSCRIBING");
    await state("LISTENING");
    await by("Stop Core").click();
    assert(
      await page.evaluate(() =>
        window.active.every((t) => t.readyState === "ended"),
      ),
    );
    await by("Start voice").click();
    await state("UNAVAILABLE");
    await page.getByText(/Microphone unavailable/).waitFor();
    await page
      .getByLabel("Question", { exact: true })
      .fill("revenue this month");
    await by("Send").click();
    await page.getByText(/Recognized revenue/).waitFor();
    assert.equal(await page.evaluate(() => window.writes), 0);
    await page.reload();
    await by("Ask").click();
    await by("Voice settings").click();
    assert.equal(
      await page.getByLabel("Activation").inputValue(),
      "Continuous",
    );
    assert.deepEqual(errors, []);
    console.log(
      "Verified synthetic audio path, cancellation, availability and saved preferences",
    );
  } catch (e) {
    const p = browser?.contexts()[0]?.pages()[0];
    if (p) await p.screenshot({ path: ".localtools/voice-error.png" });
    throw e;
  } finally {
    await browser?.close();
    await server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
