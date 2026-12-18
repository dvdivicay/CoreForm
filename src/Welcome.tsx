import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Boxes,
  ClipboardList,
  Mic,
  Printer,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Modal } from "./ui";
import type { Row } from "./domain";
import { studioSummary } from "./conversation";
import type { Preferences } from "./audio";
import type { Phase } from "./voiceSession";
import "./welcome.css";

const tau = 2 * Math.PI;
function Filament({ energy }: { energy: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d");
    if (!c) return;
    c.save();
    c.scale(2, 2);
    c.translate(320, 320);
    const ring = (
      r: number,
      start: number,
      end: number,
      color: string,
      width = 1,
    ) => {
      c.beginPath();
      c.arc(0, 0, r, start, end);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    };
    for (const radius of [242, 263, 286, 308])
      ring(radius, 0, tau, "#fff3", 0.65);
    for (let k = 0; k < 180; k++) {
      const t = (tau * k) / 180;
      c.save();
      c.rotate(t);
      c.fillStyle = k % 15 ? "#ffffff5c" : "#ffd400";
      c.fillRect(269, 0, k % 15 ? 3 : 12, k % 15 ? 1 : 2);
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      ring(286, (tau * i) / 4 + 0.21, (tau * i) / 4 + 0.37, "#ffd400", 3);
      ring(242, (tau * i) / 4 + 0.57, (tau * i) / 4 + 0.98, "#fff8", 1);
    }
    const glow = c.createRadialGradient(0, 0, 20, 0, 0, 272);
    glow.addColorStop(0, "#ffd40008");
    glow.addColorStop(0.56, "#ffc0001f");
    glow.addColorStop(1, "#ffba0000");
    c.fillStyle = glow;
    c.fillRect(-273, -273, 546, 546);
    c.rotate(-0.24);
    for (let k = 0; k < 170; k++) {
      const v = Math.min(1, k / 131);
      const z = (v - 0.5) * 2;
      const angle = 2.75 * v + Math.max(0, k - 131) * 0.018;
      c.beginPath();
      for (let i = 0; i <= 360; i++) {
        const t = (tau * i) / 360;
        const f = Math.cos(3 * (t - angle));
        const r =
          (151 +
            33 * f +
            13 * Math.cos(t * 6 - angle * 6) +
            13 * Math.cos(z * 3)) *
          (k <= 131 ? 1 : 1 - (k - 131) * 0.024);
        const x = r * Math.cos(t),
          y = 0.72 * r * Math.sin(t) + z * 96;
        if (!i) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.fillStyle = "#15130c";
      c.fill();
      const light = c.createLinearGradient(-158, -100, 168, 90);
      light.addColorStop(0, "#926111");
      light.addColorStop(0.2, "#ffce00");
      light.addColorStop(0.43, "#fff6b3");
      light.addColorStop(0.64, "#ffce00");
      light.addColorStop(0.83, "#a66706");
      light.addColorStop(1, "#ffe346");
      c.lineWidth = k % 11 === 0 ? 1.6 : 1.05;
      c.strokeStyle = light;
      c.stroke();
    }
    c.restore();
  }, []);
  return (
    <div className="filamentArt" aria-hidden="true">
      <div className="scanOrbit" />
      <canvas
        ref={ref}
        width="1280"
        height="1280"
        style={{ transform: "scale(" + (1 + energy * 0.035) + ")" }}
      />
      <span className="axis north">+</span>
      <span className="axis south">+</span>
    </div>
  );
}
const zone = "Asia/Manila";
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: zone,
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
const calendar = new Intl.DateTimeFormat("en-GB", {
  timeZone: zone,
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
export function Welcome({
  rows,
  prefs,
  phase,
  status,
  energy,
  enter,
  setWake,
  setGreeting,
  stop,
  retry,
  paused,
}: {
  rows: Row[];
  prefs: Preferences;
  phase: Phase;
  status: string;
  energy: number;
  enter: () => void;
  setWake: (v: boolean) => void;
  setGreeting: (v: boolean) => void;
  stop: () => void;
  retry: () => void;
  paused: boolean;
}) {
  const [now, tick] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const hour = Number(clock.format(now).slice(0, 2));
  const counts = useMemo(() => {
    const { open, printing, low } = studioSummary(rows);
    return [
      {
        icon: ClipboardList,
        label: "Open orders",
        n: open,
      },
      {
        icon: Printer,
        label: "Printing now",
        n: printing,
      },
      {
        icon: Boxes,
        label: "Low stock",
        n: low,
      },
    ];
  }, [rows]);
  const briefing =
    prefs.enabled && prefs.greet && !prefs.muted && prefs.volume > 0;
  const wake = phase === "WAKE_WORD_LISTENING",
    speaking = phase === "SPEAKING" || phase === "GENERATING_RESPONSE";
  const active =
    wake || speaking || phase === "INITIALIZING" || phase === "TRANSCRIBING";
  const label = wake
    ? "Say “Hey Core”"
    : speaking
      ? "Welcome briefing"
      : phase === "TRANSCRIBING"
        ? "Checking wake phrase"
        : phase === "INITIALIZING"
          ? "Starting microphone"
          : paused
            ? "Wake listening paused"
            : prefs.wakeOnLaunch
              ? "Wake listening stopped"
              : "Microphone off";
  return (
    <Modal label="Welcome to CoreForm Studio" className="launch" close={enter}>
      <div className="launchFrame">
        <div className="launchHead">
          <div className="launchLogo">
            <img src="/dark.png" alt="" />
            <span>
              COREFORM<small>STUDIO</small>
            </span>
          </div>
          <div className="clockBlock">
            <span>{calendar.format(now)}</span>
            <b>{clock.format(now)}</b>
            <span>CEBU</span>
          </div>
        </div>
        <div className="launchBody">
          <div className="salute">
            <div className="overline">
              <i />
              STUDIO ONLINE
            </div>
            <h1>
              Good {hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}
              ,<br />
              <em>Jay.</em>
            </h1>
            <div className="launchButtons">
              <button className="primary enterStudio" autoFocus onClick={enter}>
                Open Studio <ArrowRight />
              </button>
              <button
                className="briefSwitch"
                aria-label="Speak welcome briefing"
                aria-pressed={briefing}
                onClick={() => setGreeting(!briefing)}
              >
                {briefing ? <Volume2 /> : <VolumeX />} Briefing{" "}
                {briefing ? "on" : "off"}
              </button>
            </div>
            <label className="wakeSwitch">
              <input
                type="checkbox"
                aria-label="Listen for Hey Core on launch"
                checked={prefs.wakeOnLaunch}
                onChange={(e) => setWake(e.target.checked)}
              />
              Listen for “Hey Core” on launch
            </label>
            <p>
              {wake
                ? "Say the phrase, then wait for the listening cue."
                : "Local voice detection while Studio is in focus."}
            </p>
          </div>
          <div className="artStage">
            <Filament energy={energy} />
            <div className="coreIndicator" data-phase={phase}>
              <div aria-live="polite">
                <Mic />
                <span>
                  <small>CORE</small>
                  {label}
                </span>
              </div>
              {active ? (
                <button aria-label="Stop Core" onClick={stop}>
                  <Square />
                  Stop
                </button>
              ) : prefs.wakeOnLaunch && !paused ? (
                <button onClick={retry}>Resume</button>
              ) : null}
            </div>
            {status && <p role="status">{status}</p>}
          </div>
        </div>
        <div className="briefStats">
          {counts.map(({ n, label, icon: Icon }) => (
            <div key={label}>
              <Icon />
              <b>{n}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
