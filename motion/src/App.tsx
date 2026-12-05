import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Player, type PlayerRef } from "@remotion/player";
import { AbsoluteFill, Html5Video, Loop, useVideoConfig } from "remotion";
import { Scene, palette } from "./Scene";
import {
  defaults,
  dimensions,
  directions,
  directionIds,
  formats,
  frameRates,
  templates,
  templateIds,
  treatments,
  type Direction,
  type Settings,
  type Template,
} from "./system";
import "./studio.css";
function Preview({
  settings,
  footage,
}: {
  settings: Settings;
  footage: boolean;
}) {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      {footage && (
        <Loop durationInFrames={Math.round(5 * fps)}>
          <Html5Video
            muted
            src="/coast.webm"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </Loop>
      )}
      <Scene {...settings} />
    </AbsoluteFill>
  );
}
function Field({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  return (
    <label>
      {name}
      {children}
    </label>
  );
}
function App() {
  const [p, set] = useState<Settings>(() => defaults("seam", "location"));
  const [footage, showFootage] = useState(true),
    [icons, setIcons] = useState<string[]>([]),
    [codec, format] = useState("mov");
  const [job, setJob] = useState<{ stage: string; id?: string; url?: string }>({
    stage: "",
  });
  const [compare, setCompare] = useState(false);
  const players = useRef<Array<PlayerRef | null>>([]);
  const { width, height, fps, durationInFrames } = dimensions(p);
  const [cursor, seekCursor] = useState(Math.round(fps * 1.5)),
    [playing, setPlaying] = useState(false);
  useEffect(() => {
    fetch("/icons.json")
      .then((r) => r.json())
      .then(setIcons)
      .catch(() => setJob({ stage: "Could not load the icon library." }));
  }, []);
  useEffect(() => {
    if (!job.id) return;
    let active = true;
    const timer = setInterval(async () => {
      try {
        const r = await fetch("/jobs/" + job.id);
        if (!r.ok) throw Error("Could not read render progress");
        const info = await r.json();
        if (active) setJob(info);
      } catch (e) {
        if (active) setJob({ stage: String(e) });
      }
    }, 600);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [job.id]);
  useEffect(() => {
    const player = players.current[0];
    if (!player) return;
    const frame = ({ detail }: { detail: { frame: number } }) =>
      seekCursor(detail.frame);
    const end = () => setPlaying(false);
    player.addEventListener("frameupdate", frame);
    player.addEventListener("ended", end);
    return () => {
      player.removeEventListener("frameupdate", frame);
      player.removeEventListener("ended", end);
    };
  }, [compare, p.direction, p.template]);
  const update = <K extends keyof Settings>(key: K, v: Settings[K]) =>
    set((old) => ({ ...old, [key]: v }));
  function stop() {
    players.current.forEach((x) => x?.pause());
    setPlaying(false);
  }
  function seek(frame: number) {
    players.current.forEach((x) => x?.seekTo(frame));
    seekCursor(frame);
  }
  function changeTemplate(t: Template) {
    stop();
    const next = defaults(p.direction, t);
    set({
      ...p,
      ...next,
      treatment: p.treatment,
      format: p.format,
      aspect: p.aspect,
      fps: p.fps,
    });
    format(next.background === "solid" ? "mp4" : "mov");
    seek(Math.round(p.fps * 0.5));
  }
  function choose(d: Direction) {
    stop();
    set({
      ...p,
      direction: d,
      enter: directions[d].entry,
      exit: directions[d].exit,
    });
  }
  function play() {
    if (playing) {
      stop();
      return;
    }
    const start = cursor >= durationInFrames - 1 ? 0 : cursor;
    players.current.forEach((x) => {
      x?.seekTo(start);
      x?.play();
    });
    setPlaying(true);
  }
  async function render() {
    setJob({ stage: "Preparing local render…", id: undefined });
    try {
      const r = await fetch("/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: p, format: codec }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      setJob(result);
    } catch (e) {
      setJob({ stage: String(e) });
    }
  }
  const setBackground = (value: Settings["background"]) => {
    update("background", value);
    if (value === "clear" && codec === "mp4") format("mov");
  };
  const options = (values: string[]) =>
    values.map((x) => <option key={x}>{x}</option>);
  const numbers = (
    name: string,
    key: "seconds" | "enter" | "exit",
    min: number,
    max: number
  ) => (
    <Field name={name}>
      <input
        type="number"
        min={min}
        max={max}
        step=".01"
        value={p[key]}
        onChange={(e) => {
          const n = e.target.valueAsNumber;
          if (Number.isFinite(n)) update(key, Math.max(min, Math.min(max, n)));
        }}
      />
    </Field>
  );
  const textEnabled = !["mark", "wordmark", "transition"].includes(p.template);
  const visible = compare ? directionIds : [p.direction];
  return (
    <>
      <header>
        <img
          src="/vectors/Juliett-Bravo-Wordmark-White.svg"
          alt="Juliett Bravo"
        />
        <span>Motion Studio</span>
      </header>
      <main>
        <div className="intro">
          <div>
            <p className="overline">Motion identity</p>
            <h1>Direction studies</h1>
          </div>
          <div className="switch">
            <button
              aria-pressed={!compare}
              onClick={() => {
                stop();
                setCompare(false);
              }}
            >
              Workbench
            </button>
            <button
              aria-pressed={compare}
              onClick={() => {
                stop();
                setCompare(true);
              }}
            >
              Compare three
            </button>
          </div>
        </div>
        <div className={"work " + (compare ? "compare" : "")}>
          <section className="editing">
            <div className="stageTop">
              <h2>{templates[p.template][0]}</h2>
              <span>
                {width} × {height} · {fps} fps
              </span>
            </div>
            <div className="screens">
              {visible.map((d, i) => {
                const settings =
                  d === p.direction
                    ? p
                    : {
                        ...p,
                        direction: d,
                        enter: directions[d].entry,
                        exit: directions[d].exit,
                      };
                return (
                  <div key={d} className="screen">
                    <div className="checker">
                      <Player
                        ref={(el) => {
                          players.current[i] = el;
                        }}
                        component={Preview}
                        inputProps={{
                          settings,
                          footage: footage && settings.background === "clear",
                        }}
                        compositionWidth={width}
                        compositionHeight={height}
                        fps={fps}
                        durationInFrames={durationInFrames}
                        initialFrame={Math.min(cursor, durationInFrames - 1)}
                        style={{
                          width: "100%",
                          maxHeight: compare ? 340 : 500,
                        }}
                      />
                    </div>
                    {compare && <h3>{directions[d].name}</h3>}
                  </div>
                );
              })}
            </div>
            <div className="transport">
              <button onClick={play}>{playing ? "Pause" : "Play"}</button>
              <input
                aria-label="Timeline frame"
                type="range"
                min="0"
                max={durationInFrames - 1}
                value={Math.min(cursor, durationInFrames - 1)}
                onChange={(e) => {
                  stop();
                  seek(+e.target.value);
                }}
              />
              <output>
                {(Math.min(cursor, durationInFrames - 1) / fps).toFixed(2)} s
              </output>
            </div>
            <div className="stageFooter">
              <label className="inline">
                <input
                  type="checkbox"
                  checked={footage}
                  disabled={p.background === "solid"}
                  onChange={(e) => showFootage(e.target.checked)}
                />{" "}
                Coastal footage behind overlay
              </label>
              <span>Preview only</span>
            </div>
            <h2 className="sectionTitle">Motion directions</h2>
            <div className="directions">
              {directionIds.map((d) => (
                <article
                  key={d}
                  className={d === p.direction ? "selected" : ""}
                >
                  <button
                    className="choose"
                    onClick={() => choose(d)}
                    aria-pressed={p.direction === d}
                  >
                    <span>{directions[d].name}</span>
                    <small>{d === p.direction ? "Selected" : "Select"}</small>
                  </button>
                  <p>{directions[d].lead}</p>
                  <details>
                    <summary>Design notes</summary>
                    <p>{directions[d].rationale}</p>
                    <p>
                      <b>Strength.</b> {directions[d].strength}
                    </p>
                    <p>
                      <b>Limitation.</b> {directions[d].limit}
                    </p>
                  </details>
                  <a href={"/demos/" + d + ".mp4"} download>
                    Download reel
                  </a>
                </article>
              ))}
            </div>
            <div className="recommend">
              <h3>Recommended for approval · Waist Cut</h3>
              <p>
                The single inward turn gives a small caption and a full-frame
                transition the same recognisable gesture. Its eased approach and
                firm crossing give both personalities a role.
              </p>
            </div>
          </section>
          <aside>
            <h2>Composition</h2>
            <Field name="Template">
              <select
                value={p.template}
                onChange={(e) => changeTemplate(e.target.value as Template)}
              >
                {templateIds.map((t) => (
                  <option value={t} key={t}>
                    {templates[t][0]}
                  </option>
                ))}
              </select>
            </Field>
            {textEnabled && (
              <>
                <Field name="Primary text">
                  <textarea
                    maxLength={300}
                    value={p.primary}
                    onChange={(e) => update("primary", e.target.value)}
                  />
                </Field>
                <Field name="Secondary text">
                  <input
                    maxLength={300}
                    value={p.secondary}
                    onChange={(e) => update("secondary", e.target.value)}
                  />
                </Field>
              </>
            )}
            {textEnabled && p.template !== "closing" && (
              <Field name="Approved icon">
                <select
                  value={p.icon}
                  onChange={(e) => update("icon", e.target.value)}
                >
                  {options(icons.length ? icons : [p.icon])}
                </select>
              </Field>
            )}
            <Field name="Colour treatment">
              <select
                value={p.treatment}
                onChange={(e) =>
                  update("treatment", e.target.value as Settings["treatment"])
                }
              >
                {Object.entries(treatments).map(([k, colors]) => (
                  <option value={k} key={k}>
                    {colors.join(" / ")}
                  </option>
                ))}
              </select>
            </Field>
            <div className="swatches">
              {treatments[p.treatment].map((k) => (
                <i key={k} style={{ background: palette[k] }} />
              ))}
            </div>
            <div className="pair">
              <Field name="Position">
                <select
                  value={p.position}
                  onChange={(e) =>
                    update("position", e.target.value as Settings["position"])
                  }
                >
                  {options(["top", "middle", "bottom"])}
                </select>
              </Field>
              <Field name="Alignment">
                <select
                  value={p.align}
                  onChange={(e) =>
                    update("align", e.target.value as Settings["align"])
                  }
                >
                  {options(["left", "center", "right"])}
                </select>
              </Field>
            </div>
            <Field name="Background">
              <select
                value={p.background}
                onChange={(e) =>
                  setBackground(e.target.value as Settings["background"])
                }
              >
                <option value="clear">Transparent</option>
                <option value="solid">Solid brand colour</option>
              </select>
            </Field>
            <div className="trio">
              {numbers("Duration (s)", "seconds", 0.5, 30)}
              {numbers("Entry (s)", "enter", 0.04, 5)}
              {numbers("Exit (s)", "exit", 0.04, 5)}
            </div>
            <h2>Local export</h2>
            <div className="pair">
              <Field name="Resolution">
                <select
                  value={p.format}
                  onChange={(e) =>
                    update("format", e.target.value as keyof typeof formats)
                  }
                >
                  <option value="review">Review 540p</option>
                  <option value="hd">Full HD</option>
                  <option value="uhd">UHD 4K</option>
                </select>
              </Field>
              <Field name="Aspect ratio">
                <select
                  value={p.aspect}
                  onChange={(e) =>
                    update("aspect", e.target.value as Settings["aspect"])
                  }
                >
                  <option value="wide">16∶9</option>
                  <option value="vertical">9∶16</option>
                </select>
              </Field>
            </div>
            <Field name="Frame rate">
              <select
                value={p.fps}
                onChange={(e) => update("fps", +e.target.value)}
              >
                {frameRates.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </Field>
            <Field name="File format">
              <select value={codec} onChange={(e) => format(e.target.value)}>
                <option value="mov">ProRes 4444 · MOV</option>
                <option disabled={p.background === "clear"} value="mp4">
                  H.264 · MP4
                </option>
                <option value="webm">VP9 · WebM</option>
                <option value="png">PNG sequence · ZIP</option>
              </select>
            </Field>
            <button
              className="render"
              onClick={render}
              disabled={!!job.id || job.stage.startsWith("Preparing")}
            >
              Render locally
            </button>
            <p role="status">
              {job.stage}{" "}
              {job.url && (
                <a href={job.url} download>
                  Download file
                </a>
              )}
            </p>
          </aside>
        </div>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
