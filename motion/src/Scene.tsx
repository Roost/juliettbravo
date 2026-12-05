import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import sounds from "../../branding/Juliett Bravo - Approved Logo/Colours/Soundings.json";
import layout from "../../branding/Juliett Bravo - Approved Logo/Layout - provisional/Layout tokens.json";
import {
  defaults,
  directions,
  motion,
  templateIds,
  timings,
  treatments,
  type Settings,
  type Direction,
} from "./system";
export const palette = sounds.palette;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inkMask = (file: string) =>
  `url("${staticFile(file)}") center / contain no-repeat`;
const files = {
  mark: "vectors/Juliett-Bravo-Mark-Black.svg",
  wordmark: "vectors/Juliett-Bravo-Wordmark-Black.svg",
  waist: "waist.svg",
};
let fontsReady: Promise<unknown> | undefined;
function fonts() {
  if (!fontsReady)
    fontsReady = new Promise<void>((ok, fail) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = staticFile("fonts/brand.css");
      css.onload = () => ok();
      css.onerror = () => fail(Error("Brand stylesheet unavailable"));
      document.head.append(css);
    }).then(() =>
      Promise.all(
        ["500 64px Juliett", "700 64px Bravo", "500 24px Inter"].map((f) =>
          document.fonts.load(f)
        )
      )
    );
  return fontsReady;
}
function useAssets(icon: string) {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() =>
    delayRender("Preparing approved brand artwork")
  );
  useEffect(() => {
    let active = true;
    const paths = [...Object.values(files), "icons/" + icon + ".svg"];
    Promise.all([
      fonts(),
      ...paths.map((path) => {
        const img = new Image();
        img.src = staticFile(path);
        return img.decode();
      }),
    ])
      .then(() => {
        if (active) {
          setReady(true);
          continueRender(handle);
        }
      })
      .catch(cancelRender);
    return () => {
      active = false;
      continueRender(handle);
    };
  }, [icon, handle]);
  return ready;
}
function Ink({
  file,
  color,
  width,
  height,
}: {
  file: string;
  color: string;
  width: number;
  height: number;
}) {
  return (
    <div
      style={{
        width,
        height,
        backgroundColor: color,
        mask: inkMask(file),
        WebkitMask: inkMask(file),
        flexShrink: 0,
      }}
    />
  );
}
// Use actual shaped browser text metrics, including fallback glyphs. Keep words and bidi runs intact.
function TypeLine({
  value,
  maxSize,
  maxHeight,
  family,
  weight,
  tracking,
  upper = false,
}: {
  value: string;
  maxSize: number;
  maxHeight: number;
  family: string;
  weight: number;
  tracking: number;
  upper?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lo = 1,
      hi = Math.ceil(maxSize);
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      el.style.fontSize = mid + "px";
      if (el.scrollHeight <= maxHeight && el.scrollWidth <= el.clientWidth + 1)
        lo = mid;
      else hi = mid - 1;
    }
    el.style.fontSize = lo + "px";
  }, [value, maxSize, maxHeight, family, weight, tracking, upper]);
  return (
    <div
      dir="auto"
      ref={ref}
      style={{
        fontSize: maxSize,
        fontFamily: family + ", Inter, sans-serif",
        fontWeight: weight,
        lineHeight: 1.12,
        letterSpacing: tracking + "em",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
        textTransform: upper ? "uppercase" : undefined,
      }}
    >
      {value}
    </div>
  );
}
function aperture(p: number) {
  // The slight inward turn travels across an object-bounding-box mask.
  const x = -0.12 + 1.25 * p;
  return `M-1 -1 H${x + 0.09} V0 L${x + 0.025} .33 Q${x + 0.008} .4 ${
    x + 0.024
  } .47 Q${x + 0.045} .54 ${x + 0.025} .61 L${x - 0.08} 1 V2 H-1 Z`;
}
export function Scene(p: Settings) {
  const frame = useCurrentFrame(),
    { width: w, height: h, fps, durationInFrames: n } = useVideoConfig();
  const ready = useAssets(p.icon);
  const clip = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = Math.min(w, h) / 540,
    margin = (w * layout.outerMarginPercent) / 100;
  const d = directions[p.direction],
    [bg, fg, accent] = treatments[p.treatment].map((key) => palette[key]);
  const span = timings(p, (n - 1) / fps),
    time = frame / fps;
  const raw = clamp(time / span.entry),
    out = Easing.bezier(...motion.exitCurve)(
      clamp((time - (n - 1) / fps + span.exit) / span.exit)
    );
  const ease = Easing.bezier(
    ...(d.curve as readonly [number, number, number, number])
  );
  const progress = (delay = 0) => ease(clamp((raw - delay) / (1 - delay)));
  const style = (part = 0): React.CSSProperties => {
    const k = progress(part * d.stagger),
      q = k * (1 - out);
    if (p.direction === "seam")
      return {
        clipPath: `url(#${clip}-${part})`,
        transform: `translateX(${(1 - k) * d.travel * 35 * s}px)`,
      };
    if (p.direction === "tide")
      return {
        clipPath: "inset(0)",
        opacity: q,
        transform: `translateY(${(1 - q) * d.travel * 28 * s}px) scale(${
          motion.settleScale + (1 - motion.settleScale) * q
        })`,
      };
    return {
      opacity: clamp(q * 4),
      clipPath: `inset(0 ${100 * (1 - q)}% 0 0)`,
      transform: `translateX(${(1 - k) * d.travel * -180 * s}px)`,
    };
  };
  const isLogo =
    p.template === "mark" ||
    p.template === "wordmark" ||
    p.template === "closing";
  const isPanel = p.template === "location" || p.template === "data";
  const isTitle = p.template === "story" || p.template === "chapter";
  const role = layout.type.find(
    (r) =>
      r.role ===
      (
        {
          story: "Documentary title",
          chapter: "Chapter heading",
          location: "Location name",
          data: "Statistic / measurement",
        } as Record<string, string>
      )[p.template]
  )!;
  const axis = { left: "flex-start", center: "center", right: "flex-end" }[
    p.align
  ];
  const contentWidth = isPanel
    ? Math.min(w - margin * 2, 440 * s)
    : w * motion.titleZone;
  const q = progress() * (1 - out);
  // A transition is a true overlay shutter: clear, full coverage at the edit, clear.
  if (!ready) return null;
  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        background: p.background === "solid" ? bg : "transparent",
        color: fg,
        fontFamily: "Inter, sans-serif",
      }}
    >
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          {[0, 1, 2].map((i) => (
            <clipPath
              key={i}
              id={clip + "-" + i}
              clipPathUnits="objectBoundingBox"
            >
              <path d={aperture(progress(i * d.stagger) * (1 - out))} />
            </clipPath>
          ))}
        </defs>
      </svg>
      {p.template === "transition" ? (
        <AbsoluteFill
          style={{
            background: accent,
            ...(p.direction === "seam"
              ? { clipPath: `url(#${clip}-0)` }
              : p.direction === "tide"
              ? { transform: `translateY(${(1 - q) * 100}%)` }
              : { clipPath: `inset(0 ${(1 - q) * 100}% 0 0)` }),
          }}
        >
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              transform: "translate(-50%,-50%)",
            }}
          >
            <Ink
              file={p.direction === "seam" ? files.waist : files.mark}
              color={bg}
              width={65 * s}
              height={160 * s}
            />
          </div>
        </AbsoluteFill>
      ) : (
        <>
          {p.direction === "seam" && !isPanel && (
            <div
              style={{
                position: "absolute",
                right: "4%",
                top: "-12%",
                opacity: 0.28,
                ...style(),
              }}
            >
              <Ink
                file={files.waist}
                color={accent}
                width={h * 0.42}
                height={h * 1.27}
              />
            </div>
          )}
          <AbsoluteFill
            style={{
              padding: `${(h * layout.outerMarginPercent) / 100}px ${margin}px`,
              boxSizing: "border-box",
              display: "flex",
              alignItems: axis,
              justifyContent: {
                top: "flex-start",
                middle: "center",
                bottom: "flex-end",
              }[p.position],
            }}
          >
            <div
              style={{
                width: contentWidth,
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                alignItems: axis,
                textAlign: p.align,
                ...(isPanel
                  ? {
                      background: bg,
                      padding: 18 * s,
                      borderLeft: `${3 * s}px solid ${accent}`,
                      ...style(),
                    }
                  : {}),
              }}
            >
              {p.direction === "bearing" && (
                <div
                  style={{
                    height: 3 * s,
                    width: 48 * s,
                    background: accent,
                    marginBottom: 12 * s,
                    transformOrigin: "left",
                    transform: `scaleX(${progress() * (1 - out)})`,
                  }}
                />
              )}
              {isLogo ? (
                <>
                  <div style={style(1)}>
                    <Ink
                      file={p.template === "mark" ? files.mark : files.wordmark}
                      color={fg}
                      width={
                        p.template === "mark"
                          ? 185 * s
                          : Math.min(contentWidth, 475 * s)
                      }
                      height={p.template === "mark" ? 185 * s : 88 * s}
                    />
                  </div>
                  {p.template === "closing" && (
                    <div style={{ width: "100%", ...style(2) }}>
                      <TypeLine
                        value={p.primary}
                        maxSize={25 * s}
                        maxHeight={h * 0.15}
                        family="Juliett"
                        weight={500}
                        tracking={0}
                      />
                      <TypeLine
                        value={p.secondary}
                        maxSize={12 * s}
                        maxHeight={h * 0.09}
                        family="Inter"
                        weight={500}
                        tracking={0.04}
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10 * s,
                      width: "100%",
                      justifyContent: axis,
                      marginBottom: 8 * s,
                      color: accent,
                      ...style(),
                    }}
                  >
                    <Ink
                      file={"icons/" + p.icon + ".svg"}
                      color={accent}
                      width={20 * s}
                      height={20 * s}
                    />
                    <div style={{ maxWidth: "85%" }}>
                      <TypeLine
                        value={p.secondary}
                        maxSize={14 * s}
                        maxHeight={h * 0.15}
                        family={p.template === "story" ? "Juliett" : "Inter"}
                        weight={500}
                        tracking={0.03}
                      />
                    </div>
                  </div>
                  <div style={{ width: "100%", overflow: "hidden" }}>
                    <div style={style(1)}>
                      <TypeLine
                        value={p.primary}
                        maxSize={
                          (isTitle ? role.sizePx * 1.28 : role.sizePx) * s
                        }
                        maxHeight={h * (isTitle ? 0.43 : 0.22)}
                        family={role.family}
                        weight={role.weight}
                        tracking={role.trackingEm}
                        upper={role.case === "Upper"}
                      />
                    </div>
                  </div>
                </>
              )}
              {p.direction === "tide" && (
                <div
                  style={{
                    height: 1.4 * s,
                    width: Math.min(contentWidth, 200 * s),
                    background: accent,
                    marginTop: 12 * s,
                    transformOrigin: p.align,
                    transform: `scaleX(${q})`,
                  }}
                />
              )}
            </div>
          </AbsoluteFill>
        </>
      )}
    </AbsoluteFill>
  );
}
export function Reel({ direction }: { direction: Direction }) {
  const { fps } = useVideoConfig(),
    len = Math.round(motion.demoSeconds * fps);
  return (
    <AbsoluteFill style={{ background: palette.Carbon }}>
      {templateIds.map((template, i) => (
        <Sequence key={template} from={i * len} durationInFrames={len}>
          {["location", "data", "transition"].includes(template) && (
            <OffthreadVideo
              src={staticFile("coast.webm")}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )}
          <Scene
            {...defaults(direction, template)}
            seconds={motion.demoSeconds}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
