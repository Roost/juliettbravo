// This script is embedded in each editable HyperFrames project.
(async function initialise() {
  const c = config,
    root = document.querySelector("#root"),
    object = document.querySelector("#object"),
    s = c.styleToken;
  const variables = window.__hyperframes?.getVariables?.() ?? {};
  root.querySelectorAll("[data-var-text]").forEach((el) => {
    const key = el.dataset.varText;
    if (typeof variables[key] === "string") el.textContent = variables[key];
  });
  await Promise.all([
    document.fonts.load("500 32px Juliett"),
    document.fonts.load("700 48px Bravo"),
    document.fonts.load("500 24px Inter"),
    ...Array.from(document.images, (img) => img.decode()),
  ]);
  const masks = Array.from(
    document.querySelectorAll(".ink"),
    (el) => getComputedStyle(el).maskImage.match(/url\(["']?([^"')]+)/)?.[1]
  ).filter(Boolean);
  await Promise.all(
    [...new Set(masks)].map((src) => {
      const i = new Image();
      i.src = src;
      return i.decode();
    })
  );
  const area = object.parentElement;
  if (object.classList.contains("object")) {
    for (const el of object.querySelectorAll("[data-var-text],.numeral")) {
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (
        size > 5 &&
        (el.scrollWidth > area.clientWidth * 0.78 ||
          object.scrollHeight > area.clientHeight * 0.94)
      ) {
        size *= 0.92;
        el.style.fontSize = size + "px";
      }
    }
  }
  const tl = gsap.timeline({ paused: true }),
    entry = c.entry,
    end = Math.max(entry, c.duration - c.exit - 1 / c.fps);
  const w = object.offsetWidth, h = object.offsetHeight;
  if (c.preset === "qr-corner") object.style.transformOrigin = c.position;
  if (c.preset === "counter") object.style.minWidth = w + "px";
  // Sweep a single cubic past the frame. The overscan covers every corner at hold.
  function boundary(q, direction = c.curve.direction, finish = 1.38) {
    const vertical = direction % 2 === 1;
    const u = vertical ? h : w, v = vertical ? w : h;
    const leading = (-.38 + (finish+.38)*q)*u, bend = c.curve.lean*u*(c.preset === "wipe" ? .48 : 1);
    function point(offset, t) {
      let x = leading + offset*bend;
      if(direction >= 2) x = u-x;
      return vertical ? [t*v,x].join(" ") : [x,t*v].join(" ");
    }
    const outside = direction >= 2 ? u+2 : -2;
    const corner = t => vertical ? [t*v,outside].join(" ") : [outside,t*v].join(" ");
    const edge = "M"+point(-.8,-.02)+" C"+point(1.35,.17)+" "+point(.72,.64)+" "+point(.25,1.02);
    return {edge, clip:"path('"+edge+" L"+corner(1.02)+" L"+corner(-.02)+" Z')"};
  }
  const trace = root.querySelector("#ink-trace");
  if (trace) {
    // Measure the dash in output pixels so a full reveal reaches the endpoint
    // even when a portrait canvas stretches the original curve unevenly.
    const svg = trace.ownerSVGElement;
    const box = svg.viewBox.baseVal;
    const sx = svg.clientWidth / box.width, sy = svg.clientHeight / box.height;
    const segment = trace.getAttribute("d").replace(
      /(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => (Number(x)*sx)+","+(Number(y)*sy)
    );
    svg.removeAttribute("viewBox");
    trace.setAttribute("d", segment);
  }
  const progress = { in: 0, out: 0 };
  function paint() {
    const q = progress.in * (1 - progress.out);
    if (c.preset === "qr-corner") {
      object.style.transform = "scale(" + q + ")";
    } else if (c.component === "transition") {
      const shutter = object.firstElementChild;
      const direction = (c.curve.direction + (s.axis === "y" ? 1 : s.mask === "register" ? 2 : 0)) % 4;
      const cut = boundary(q, direction);
      shutter.style.clipPath = cut.clip;
      // Let a second ink follow the soft leading edge during the crossing.
      const rim = root.querySelector("#transition-edge");
      rim.setAttribute("d", cut.edge);
    } else if (c.component === "comparison") {
      const cut = boundary(progress.in, 0, c.split);
      object.querySelector(".after").style.clipPath = cut.clip;
      object.querySelector("#split-edge").setAttribute("d", cut.edge);
      object.style.opacity = 1 - progress.out;
    } else {
      object.style.opacity =
        s.mask === "waist" ? (q === 0 ? "0" : "1") : String(q);
      if (s.mask === "waist") object.style.clipPath = boundary(q).clip;
      else if (s.mask === "register")
        object.style.clipPath = "inset(0 " + (100 - 100 * q) + "% 0 0)";
      const shift = (1 - q) * s.distance * Math.min(c.w, c.h);
      object.style.transform =
        s.axis === "y"
          ? "translateY(" +
            shift +
            "px) scale(" +
            (s.scale + (1 - s.scale) * q) +
            ")"
          : "translateX(" + -shift + "px)";
    }
    if (trace) {
      trace.style.visibility = q > 0 ? "visible" : "hidden";
      trace.setAttribute("stroke-dashoffset", String(1-q));
    }
    for (const el of root.querySelectorAll("[data-reading]")) {
      const value = c.measurements[Number(el.dataset.reading)].value;
      el.textContent = new Intl.NumberFormat(c.locale, {
        minimumFractionDigits: c.precision,
        maximumFractionDigits: c.precision,
      }).format(c.preset === "counter" ? value * progress.in : value);
    }
    for (const el of root.querySelectorAll("#track,#pointer"))
      el.style.strokeDashoffset = String(1 - progress.in);
  }
  tl.to(progress, { in: 1, duration: entry, ease: s.ease, onUpdate: paint }, 0);
  tl.to(
    progress,
    {
      out: 1,
      duration: Math.max(0.01, c.duration - 1 / c.fps - end),
      ease: c.exitEase,
      onUpdate: paint,
    },
    end
  );
  if (c.preset === "subscribe") {
    const hold = end - entry;
    const beat = (fraction) => entry + hold * fraction;
    const tween = {duration: hold * c.engagement.settle, ease: s.ease};
    tl.to(".prompt", {...tween, opacity: 0}, beat(c.engagement.subscribe));
    for (const [selector, fraction] of [
      [".confirmed", c.engagement.subscribe],
      [".active-thumb", c.engagement.like],
      [".active-bell", c.engagement.bell],
    ]) tl.to(selector, {...tween, opacity: 1}, beat(fraction));
  }
  for (const node of root.querySelectorAll(".second"))
    tl.fromTo(
      node,
      { opacity: 0, y: Math.min(c.w, c.h) * s.distance * 0.24 },
      { opacity: 1, y: 0, duration: entry * (1 - s.stagger), ease: s.ease },
      entry * s.stagger
    );
  tl.to({}, { duration: 1 / c.fps }, c.duration - 1 / c.fps);
  paint();
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  // Local review transport uses the same paused timeline and the same source as capture.
  window.jbSeek = (t) => {
    tl.time(Math.min(c.duration, Math.max(0, t)), false);
    paint();
  };
})().catch((error) => {
  document.body.dataset.error = String(error);
  console.error(error);
});
