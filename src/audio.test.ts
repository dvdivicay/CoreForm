import { test, expect, vi } from "vitest";
import { Detector, level, selectVoice } from "./audio";
import { canMove, Session, voiceCommand, spoken } from "./voiceSession";
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn().mockResolvedValue(null),
}));
test("VAD rejects background noise and segments speech into bounded mono PCM", () => {
  const d = new Detector(640),
    quiet = new Float32Array(512).fill(0.001);
  for (let i = 0; i < 65; i++) expect(d.add(quiet)).toBe(false);
  for (let i = 0; i < 6; i++)
    expect(d.add(new Float32Array(512).fill(0.14))).toBe(false);
  for (let i = 0; i < 19; i++) expect(d.add(quiet)).toBe(false);
  expect(d.add(quiet)).toBe(true);
  expect(atob(d.bytes()).length).toBe((12 + 3 + 20) * 1024);
  expect(level(quiet)).toBeCloseTo(0.001);
});
test("cancel prevents stale replies and conflicting speech sessions", () => {
  const session = new Session(
    () => {},
    () => {},
  );
  const token = session.cancel();
  session.move("INITIALIZING");
  session.move("LISTENING");
  expect(canMove("LISTENING", "SPEAKING")).toBe(false);
  expect(() => session.move("EXECUTING_TOOL")).toThrow();
  session.cancel();
  expect(session.current(token)).toBe(false);
  expect(session.phase).toBe("IDLE");
});
test("speech controls and measured voice", () => {
  expect(
    selectVoice(["Microsoft Zira Desktop", "Microsoft David Desktop"]),
  ).toContain("David");
  expect(voiceCommand("Core, stop listening.")).toBe("stop");
  expect(voiceCommand("Core, repeat that.")).toBe("repeat");
  expect(spoken("₱12.50")).toBe("12.50 pesos");
});
