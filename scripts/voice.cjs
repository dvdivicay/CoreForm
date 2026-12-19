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
        console.log("Synthetic", p.action, result.confidence);
      }
      return result;
    });
    const samples = {};
    const { voices } = await speech({ action: "catalog" });
    const alternate = voices.find((name) => /zira/i.test(name)) || "";
    for (const text of [
      "Show me my pending orders",
      "Hey Core",
      "Open my dashboard",
    ])
      samples[text] = await speech({
        action: "speak",
        data: text,
        name: text === "Open my dashboard" ? alternate : "",
        rate: 0,
      });
    await page.addInitScript(
      ({ samples }) => {
        window.queue = JSON.parse(sessionStorage.getItem("samples") || "[]");
        window.active = [];
        window.writes = 0;
        window.__TAURI_INTERNALS__ = {
          invoke: async (cmd, p) => {
            if (cmd === "voice" && p.action === "wake" && window.miss) {
              window.miss = false;
              return { text: "", confidence: 0 };
            }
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
            if (cmd === "save" || cmd === "confirm_core") window.writes++;
            return [];
          },
        };
        const clips = new WeakMap();
        const input = new AudioContext({ sampleRate: 16000 });
        Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
          value: async () => {
            const text = window.queue.shift();
            if (!text)
              throw new DOMException("No test device", "NotFoundError");
            const { stream } = input.createMediaStreamDestination();
            window.active.push(stream.getAudioTracks()[0]);
            if (text !== "silence")
              clips.set(
                stream,
                await input.decodeAudioData(
                  Uint8Array.from(atob(samples[text]), (c) => c.charCodeAt(0))
                    .buffer,
                ),
              );
            return stream;
          },
        });
        const fromStream = AudioContext.prototype.createMediaStreamSource;
        AudioContext.prototype.createMediaStreamSource = function (stream) {
          const mic = fromStream.call(this, stream);
          if (!clips.has(stream)) return mic;
          const mix = this.createGain();
          mic.connect(mix);
          // Use the worklet clock to avoid gaps between synthetic audio devices.
          const source = this.createBufferSource();
          source.buffer = clips.get(stream);
          source.start(this.currentTime + 0.55);
          source.connect(mix);
          return mix;
        };
      },
      { samples },
    );
    await page.goto("http://127.0.0.1:5199/");
    const by = (name) => page.getByRole("button", { name, exact: true });
    const shot = (name) =>
      page.screenshot({ path: ".localtools/" + name + ".png" });
    const state = (phase) =>
      page.locator('.voiceDeck[data-phase="' + phase + '"]').waitFor();
    await by("Open Studio").click();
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
    await by("Open Studio").click();
    await by("Ask").click();
    await by("Voice settings").click();
    assert.equal(
      await page.getByLabel("Activation").inputValue(),
      "Continuous",
    );
    await page.getByLabel("Review transcripts before sending").check();
    await page.getByLabel("Mute Core").uncheck();
    await page.getByLabel("Speak a startup briefing").check();
    await page.getByLabel("Listen for Hey Core on launch").check();
    await page.evaluate(() =>
      sessionStorage.setItem(
        "samples",
        JSON.stringify(["Hey Core", "Hey Core", "Show me my pending orders"]),
      ),
    );
    await page.evaluate(() => {
      const prefs = JSON.parse(localStorage.getItem("core.voice.v1"));
      localStorage.setItem(
        "core.voice.v1",
        JSON.stringify({ ...prefs, timeout: 10 }),
      );
    });
    await page.reload();
    await page.evaluate(() => {
      window.miss = true;
    });
    const welcomeState = (phase) =>
      page
        .locator('.coreIndicator[data-phase="' + phase + '"]')
        .waitFor({ timeout: 26000 });
    await welcomeState("SPEAKING");
    await shot("welcome-speaking");
    await welcomeState("WAKE_WORD_LISTENING");
    await shot("welcome-armed");
    await state("WAITING_FOR_CONFIRMATION");
    assert.match(
      await page.getByLabel("Question", { exact: true }).inputValue(),
      /pending orders/i,
    );
    assert.equal(await page.evaluate(() => window.active.length), 3);
    await page.evaluate(() => window.queue.push("silence", "silence"));
    await by("Close assistant").click();
    const armed = page.locator('.coreStop[data-phase="WAKE_WORD_LISTENING"]');
    await armed.waitFor();
    await page.waitForTimeout(10500);
    assert(await armed.isVisible());
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await page.locator(".coreStop").filter({ hasText: "Resume" }).waitFor();
    assert(
      await page.evaluate(() =>
        window.active.every((t) => t.readyState === "ended"),
      ),
    );
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await armed.click();
    await page.locator(".coreStop").filter({ hasText: "Resume" }).waitFor();
    assert(
      await page.evaluate(() =>
        window.active.every((t) => t.readyState === "ended"),
      ),
    );
    assert.equal(await page.evaluate(() => window.writes), 0);
    console.log(
      "Verified spoken launch, wake retry, transcript, focus and Stop",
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
