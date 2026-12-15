import {destinationPicker} from "./globe-picker.js";
import markup from "./editor.html";
export function mountEditor(host, requested, direction) {
  host.innerHTML = markup;
  const globeBuilder = requested === "jb.navigation.animated-globe-journey.v1";

  const $ = (id) => host.querySelector("#"+id);
  const element = (tag, content) => {
    const e = document.createElement(tag);
    if (content !== undefined) e.textContent = content;
    return e;
  };
  const link = (title, url) => {
    const a = element("a", title);
    a.href = url;
    return a;
  };
  const opt = (value, label = value) => new Option(label, value);
  async function api(op, data) {
    const r = await fetch(
      "/library/api/" + op,
      data === undefined
        ? {}
        : {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(data),
          }
    );
    const result = await r.json();
    if (!r.ok) throw Error(result.error || r.statusText);
    return result;
  }
  let index,
    asset,
    params,
    size,
    fps,
    format,
    clock = 0,
    playing = false,
    revision = 0,
    timer;
  const say = (text) => ($("message").textContent = text);
  function stop() {
    playing = false;
    $("play").textContent = "Play";
    $("plate").pause();
  }
  function seek(t) {
    clock = Math.min(params.duration, Math.max(0, t));
    $("scrub").value = clock;
    $("time").value = clock.toFixed(2) + " s";
    $("frame").contentWindow?.jbSeek?.(clock);
    const video = $("plate");
    if ($("footage").checked && Number.isFinite(video.duration))
      video.currentTime = clock % video.duration;
  }
  function play() {
    if (playing) return stop();
    if (clock >= params.duration - 0.005) seek(0);
    playing = true;
    $("play").textContent = "Pause";
    const begin = performance.now() - clock * 1000;
    function step(now) {
      if (!playing) return;
      seek((now - begin) / 1000);
      if (clock >= params.duration) stop();
      else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function fit() {
    if (!index || !size) return;
    const [w, h] = index.delivery.sizes[size],
      v = $("viewer"),
      f = $("frame");
    v.style.width = "min(100%, " + (62 * w) / h + "vh)";
    v.style.aspectRatio = w + "/" + h;
    f.style.width = w + "px";
    f.style.height = h + "px";
    f.style.transform = "scale(" + v.clientWidth / w + ")";
  }
  const observer = new ResizeObserver(fit);
  observer.observe($("viewer"));
  let mounted = true;
  async function refresh() {
    const rev = ++revision;
    try {
      const project = await api("prepare", { id: asset.id, params, size, fps });
      if (rev !== revision) return;
      $("frame").onload = () => {
        const frame = $("frame").contentWindow;
        const ready = () => {
          if (rev !== revision) return;
          if (frame.document.body?.dataset.error) {
            say(frame.document.body.dataset.error);
            return;
          }
          if (frame.jbSeek) seek(clock);
          else requestAnimationFrame(ready);
        };
        ready();
      };
      $("frame").src = project.url;
      $("scrub").max = params.duration;
      fit();
      say("");
    } catch (e) {
      if (rev === revision) say(e.message);
    }
  }
  function schedule() {
    if(asset?.component === "globe" || asset?.preset==="film") $("result").replaceChildren();
    stop();
    revision++;
    clearTimeout(timer);
    timer = setTimeout(refresh, 160);
  }
  function field(parent, key, input) {
    const label = element("label", key);
    label.append(input);
    parent.append(label);
    return label;
  }
  function select(values, current, fn) {
    const s = element("select");
    s.append(...values.map((x) => opt(x)));
    s.value = current;
    s.onchange = () => fn(s.value);
    return s;
  }
  const names = {
    targetX: "Pointer X (fraction)",
    targetY: "Pointer Y (fraction)",
    hold: "Hold (s)",
    duration: "Duration (s)",
    entry: "Entry (s)",
    exit: "Exit (s)",
    after: "After photograph",
    before: "Before photograph",
    measurements: "Readings · JSON",
    source: "Data source",
    style: "Motion direction",
  };
  function setParam(k, val) {
    if(asset.component === "globe" && ["latitude","longitude","title"].includes(k)){
      const search=$("params").elements.namedItem("placeSearch");
      search.value="";
      search.dispatchEvent(new Event("input"));
    }
    params[k] = val;
    if (["entry", "exit", "hold"].includes(k))
      params.duration = +(params.entry + params.hold + params.exit).toFixed(4);
    if (k === "duration")
      params.hold = +(val - params.entry - params.exit).toFixed(4);
    if (k === "style" && asset.preset !== "film") {
      const s = index.styles[val];
      const scale = Math.min(1, (params.duration * 0.75) / (s.enter + s.exit));
      params.entry = +(s.enter * scale).toFixed(4);
      params.exit = +(s.exit * scale).toFixed(4);
      params.hold = +(params.duration - params.entry - params.exit).toFixed(4);
    }
    if (k === "background" && val === "clear" && ["gif", "mp4"].includes(format))
      format = "mov";
    for (const key of ["entry", "exit", "hold", "duration"]) {
      const el = host.querySelector('[name="' + key + '"]');
      if (el && key !== k) el.value = params[key];
    }
    if (k === "background") deliveryForm();
    if (k === "sourceMode") form();
    schedule();
  }
  function form() {
    const parent = $("params");
    parent.replaceChildren();
    if (asset.component === "globe") {
      destinationPicker(parent, values => {
        Object.assign(params,values);
        for (const [name,value] of Object.entries(values)) parent.elements.namedItem(name).value=value;
        schedule();
      });
    }
    const colours = element("details");
    colours.className = "wide";
    colours.append(element("summary", "Customise colours"));
    const properties=asset.schema.properties;
    const keys=asset.component==="globe"
      ? ["title","latitude","longitude","zoom","duration","entry","hold","exit"]
      : asset.preset==="film" ? ["style","sourceMode",...(params.sourceMode==="Solid colour"?["solidColour"]:[])] : Object.keys(properties);
    for (const k of keys) {
      const s=properties[k];
      let control;
      if (s.enum) control = select(s.enum, params[k], (v) => setParam(k, v));
      else if (s.type === "array") {
        control = element("textarea");
        control.value = JSON.stringify(params[k], null, 2);
        control.onchange = () => {
          try {
            setParam(k, JSON.parse(control.value));
          } catch {
            say("Enter a valid JSON array of readings");
          }
        };
      } else {
        control = element("input");
        control.type = ["number", "integer"].includes(s.type) ? "number" : "text";
        control.value = params[k];
        if (s.minimum !== undefined) {
          control.min = s.minimum;
          control.max = s.maximum;
          control.step = s.type === "integer" ? 1 : "any";
        }
        if (s.maxLength) control.maxLength = s.maxLength;
        control.oninput = () =>
          setParam(
            k,
            control.type === "number" ? control.valueAsNumber : control.value
          );
      }
      control.name = k;
      const label = field(
        k.endsWith("Colour") && asset.preset!=="film" ? colours : parent,
        s.title || names[k] || k.charAt(0).toUpperCase() + k.slice(1),
        control
      );
      if (k === "treatment") parent.append(colours);
      if (k === "measurements") label.className = "wide";
      if (["before", "after", "track", "qrImage"].includes(k)) {
        const upload = element("input");
        upload.type = "file";
        upload.accept = k === "track" ? ".gpx,.geojson" : ".jpg,.jpeg,.png";
        upload.onchange = async () => {
          try {
            const file = upload.files[0];
            if (!file) return;
            if (file.size > 16e6) throw Error("Choose a file under 16 MB");
            const encoded = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result.split(",")[1]);
              reader.onerror = reject;
              reader.readAsDataURL(file);
            });
            const r = await api("import", {
              extension: file.name.split(".").pop(),
              data: encoded,
            });
            control.value = r.media;
            setParam(k, r.media);
            if (k === "track" && params.attribution.includes("Illustrative")) {
              params.attribution = "User-supplied track";
              form();
            }
          } catch (e) {
            say(e.message);
          }
        };
        label.append(upload);
      }
    }
  }
  function deliveryForm() {
    const parent = $("delivery");
    parent.replaceChildren();
    const sizes = select(Object.keys(index.delivery.sizes), size, value => {
      size = value;
      schedule();
    });
    const labels = {review:"Review · 16∶9", hd:"Full HD · 16∶9", uhd:"UHD 4K · 16∶9", vertical:"Vertical · 9∶16", square:"Square · 1∶1", portrait:"Portrait · 4∶5"};
    for (const option of sizes.options) option.textContent = labels[option.value] + " · " + index.delivery.sizes[option.value].join(" × ");
    field(parent, "Aspect ratio and resolution", sizes);
    field(
      parent,
      "Frame rate",
      select(index.delivery.fps, fps, (v) => {
        fps = +v;
        schedule();
      })
    );
    field(
      parent,
      "Format",
      select(
        index.delivery.formats.filter(
          (f) => params.background === "solid" || !["gif", "mp4"].includes(f)
        ),
        format,
        (v) => (format = v)
      )
    );
  }
  function current() {
    const m = asset;
    stop();
    clearTimeout(timer);
    revision++;

    $("categoryName").textContent = m.category + " · " + m.status;
    $("notes").textContent = m.description;
    $("controls").hidden = m.status === "planned";
    $("result").replaceChildren();
    if (m.status === "planned") return;
    params = structuredClone(m.defaults);
    size = m.recommendedSize;
    fps = index.delivery.defaultFps;
    format = params.background === "clear" ? "mov" : "mp4";
    clock = asset.component === "globe" || asset.preset==="film" ? 0 : params.duration * 0.5;
    $("manifest").textContent = JSON.stringify(m, null, 2);
    form();
    deliveryForm();
    $("variants").replaceChildren(
      ...m.schema.properties.style.enum.map((style, i) => {
        const block = element("article"),
          v = element("video");
        v.controls = true;
        v.preload = "none";
        const stem = "/" + m.variants[i].preview.slice(0, -4);
        v.poster = stem + ".jpg";
        v.src = stem + ".mp4";
        block.append(
          element("b", style),
          v,
          element(
            "p",
            m.preset==="film" ? "2.8 seconds · 25 fps" : m.component==="globe" ? "Full globe to a regional destination." : {
              "Waist Cut":
                "An off-centre curve of uniform thickness draws through the frame. Try a fine stroke for a quiet caption or a broader one for a title.",
              "Tidal Return":
                "A quiet rise and soft settle suit observational footage. Allow more time between cuts.",
              "Fixed Bearing":
                "A lateral lock gives technical graphics a clear beat. Keep its use selective in intimate scenes.",
            }[style]
          ),
          link("Download preview", stem + ".mp4")
        );
        return block;
      })
    );
    schedule();
  }
  function offered(r, parent) {
    parent.append(
      link("Download " + r.format, r.file),
      " · ",
      link("Render manifest", r.receipt)
    );
  }
  async function generate() {
    if (asset.component==="globe" && !$("params").reportValidity()) return;
    $("render").disabled = true;
    try {
      const job = await api("render", {
        id: asset.id,
        params,
        size,
        fps,
        format,
      });
      say("Rendering locally…");
      while (mounted) {
        await new Promise((done) => setTimeout(done, 700));
        if (!mounted) return;
        const j = await api("jobs/" + job.id);
        if (j.error) throw Error(j.error);
        if (j.status === "Complete") {
          say("Render complete");
          $("result").replaceChildren();
          offered(j, $("result"));
          break;
        }
      }
    } catch (e) {
      say(e.message);
    } finally {
      $("render").disabled = false;
    }
  }
  async function start() {
    index = await api("index");
    if (!mounted) return;
    const colors = index.palette;
    for (const [k, v] of Object.entries({
      paper: "Chalk",
      ink: "Carbon",
      petrol: "Petrol",
      slate: "Slate",
    }))
      host.style.setProperty("--" + k, colors[v]);
    $("scrub").oninput = (e) => {
      stop();
      seek(+e.target.value);
    };
    $("play").onclick = play;
    $("safe").onchange = (e) => ($("guide").hidden = !e.target.checked);
    $("footage").onchange = (e) => {
      $("plate").style.display = e.target.checked ? "block" : "none";
      seek(clock);
    };
    $("render").onclick = generate;
    $("close").onclick = () => $("past").close();
    $("history").onclick = async () => {
      try {
        const rows = await api("history");
        $("receipts").replaceChildren(
          ...rows.map((r) => {
            const d = element(
              "div",
              r.asset + " · " + r.size + " · " + r.fps + " fps · "
            );
            d.className = "receipt";
            offered(r, d);
            return d;
          })
        );
        $("past").showModal();
      } catch (e) {
        say(e.message);
      }
    };
    $("save").onclick = () => {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(params, null, 2)], { type: "application/json" })
      );
      const a = link("", url);
      a.download = "params.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    $("copy").onclick = async () => {
      const cmd =
        "./jb-motion render " +
        asset.id +
        " --params params.json --size " +
        size +
        " --fps " +
        fps +
        " --format " +
        format;
      try {
        await navigator.clipboard.writeText(cmd);
        say("Command copied. Save parameters as params.json.");
      } catch {
        say(cmd);
      }
    };
    if (globeBuilder) {
      host.classList.add("globe-builder");
      host.querySelector(".mast h1").textContent="Globe builder";
      $("globe-pane").hidden=false;
      $("params").previousElementSibling.hidden=true;
      $("globe-settings").append($("params"));
      $("variants").previousElementSibling.hidden=true;
      $("variants").hidden=true;
      $("render").textContent="Render video";
    }
    asset = index.assets.find(m => m.id === (requested==="jb.brand.mark.v1" ? "jb.brand.film-through-j.v1" : requested) && m.preset);
    if (!asset) throw Error("This asset has no motion editor.");
    if (!globeBuilder) host.querySelector(".mast h1").textContent=asset.name;
    const showPlate = !globeBuilder && asset.preset!=="film";
    $("footage").checked = showPlate;
    $("footage").closest("label").hidden = !showPlate;
    $("plate").style.display = showPlate ? "block" : "none";
    current();

    if (asset.preset==="film" && asset.schema.properties.style.enum.includes(direction)) {
      $("params").elements.namedItem("style").value=direction;
      setParam("style",direction);
    }

  }
  start().catch((e) => {
    if (mounted) host.replaceChildren(element("p",e.message));
  });

  return () => { mounted=false; playing=false; revision++; clearTimeout(timer); observer.disconnect(); };
}
