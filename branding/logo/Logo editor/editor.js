(() => {
  const colours = {Black: "#000000", White: "#ffffff", ...jbLogoData.palette};
  const cards = document.querySelectorAll("#logos .gallery article");
  const svgURL = artwork => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(artwork);
  async function makePNG(url) {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext("2d").drawImage(image, 0, 0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Empty PNG");
    return blob;
  }
  for (const card of cards) {
    const heading = card.querySelector("h3");
    const img = card.querySelector("img");
    const sourceName = img.getAttribute("src").split("/").pop();
    const asset = jbLogoData.logos[sourceName];
    if (!asset) continue;

    const figure = img.parentElement;
    const controls = document.createElement("div");
    controls.className = "logo-controls";
    controls.innerHTML = `<label>Artwork colour <select></select></label>
      <label hidden>Custom colour <input type="color" value="#000000"></label>
      <output></output>`;
    const select = controls.querySelector("select");
    const picker = controls.querySelector("input");
    const hex = controls.querySelector("output");
    for (const [name, colour] of Object.entries(colours))
      select.add(new Option(name, colour));
    select.add(new Option("Custom…", "custom"));
    select.setAttribute("aria-label", heading.textContent + " artwork colour");
    picker.setAttribute("aria-label", heading.textContent + " custom colour");

    const links = card.querySelector("p");
    const [vector, raster] = links.querySelectorAll("a");
    links.firstChild.remove(); // The colour is now displayed in the controls.
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    let generation = 0;
    let pngURL;
    function makeSVG(colour, name) {
      const svg = new DOMParser().parseFromString(asset.svg, "image/svg+xml").documentElement;
      for (const node of [svg, ...svg.querySelectorAll("[fill]")]) {
        if (node.getAttribute("fill") !== "none") node.setAttribute("fill", colour);
      }
      svg.querySelector("title").textContent = "Juliett Bravo · " + heading.textContent + " · " + name;
      svg.setAttribute("width", asset.width);
      svg.setAttribute("height", asset.height);
      return new XMLSerializer().serializeToString(svg);
    }

    const bundles = document.createElement("div");
    bundles.className = "logo-bundles";
    const bundleStatus = document.createElement("span");
    bundleStatus.setAttribute("role", "status");
    for (const format of ["svg", "png"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "All colours · " + format.toUpperCase() + " ZIP";
      button.setAttribute("aria-label", heading.textContent + " — " + button.textContent);
      bundles.append(button);
      button.addEventListener("click", async () => {
        const buttons = bundles.querySelectorAll("button");
        buttons.forEach(b => b.disabled = true);
        bundleStatus.textContent = "Preparing ZIP…";
        try {
          const files = [];
          for (const [name, colour] of Object.entries(colours)) {
            const artwork = makeSVG(colour, name);
            const blob = format === "svg"
              ? new Blob([artwork], {type: "image/svg+xml"})
              : await makePNG(svgURL(artwork));
            files.push({name: sourceName.replace("Black.svg", name.replaceAll(" ", "-") + "." + format), blob});
          }
          const link = document.createElement("a");
          link.href = URL.createObjectURL(await buildLogoZip(files));
          link.download = sourceName.replace("Black.svg", "All-Colours-" + format.toUpperCase() + ".zip");
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 60000);
          bundleStatus.textContent = "";
        } catch {
          bundleStatus.textContent = "Could not prepare the ZIP. Please try again.";
        } finally {
          buttons.forEach(b => b.disabled = false);
        }
      });
    }
    async function update() {
      const current = ++generation;
      const custom = select.value === "custom";
      picker.parentElement.hidden = !custom;
      const colour = custom ? picker.value : select.value;
      hex.value = colour.toUpperCase();
      const name = custom ? colour.slice(1) : select.selectedOptions[0].text;
      const stem = sourceName.replace(/Black\.svg$/, name.replaceAll(" ", "-"));
      const artwork = makeSVG(colour, name);
      vector.href = svgURL(artwork);
      vector.download = stem + ".svg";
      img.src = vector.href;
      img.alt = heading.textContent + " in " + name;
      const [r,g,b] = colour.slice(1).match(/../g).map(v => parseInt(v,16));
      figure.classList.toggle("dark", .299*r + .587*g + .114*b > 145);
      raster.removeAttribute("href");
      raster.download = stem + ".png";
      if (pngURL) URL.revokeObjectURL(pngURL);
      status.textContent = "";
      try {
        const blob = await makePNG(vector.href);
        if (current !== generation) return;
        pngURL = URL.createObjectURL(blob);
        raster.href = pngURL;
      } catch {
        if (current === generation) status.textContent = "PNG export failed. Select the colour again to retry.";
      }
    }
    card.replaceChildren(heading, figure, controls, links, status, bundles, bundleStatus);
    select.addEventListener("change", update);
    picker.addEventListener("input", update);
    update();
  }
})();
