(() => {
  const colours = {Black: "#000000", White: "#ffffff", ...jbLogoData.palette};
  for (const card of document.querySelectorAll("#logos .gallery article")) {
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
    async function update() {
      const current = ++generation;
      const custom = select.value === "custom";
      picker.parentElement.hidden = !custom;
      const colour = custom ? picker.value : select.value;
      hex.value = colour.toUpperCase();
      const name = custom ? colour.slice(1) : select.selectedOptions[0].text.replaceAll(" ", "-");
      const stem = sourceName.replace(/Black\.svg$/, name);
      const svg = new DOMParser().parseFromString(asset.svg, "image/svg+xml").documentElement;
      for (const node of [svg, ...svg.querySelectorAll("[fill]")]) {
        if (node.getAttribute("fill") !== "none") node.setAttribute("fill", colour);
      }
      svg.querySelector("title").textContent = "Juliett Bravo · " + heading.textContent + " · " + name;
      svg.setAttribute("width", asset.width);
      svg.setAttribute("height", asset.height);
      vector.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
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
        const image = new Image();
        image.src = vector.href;
        await image.decode();
        if (current !== generation) return;
        const canvas = document.createElement("canvas");
        canvas.width = asset.width;
        canvas.height = asset.height;
        canvas.getContext("2d").drawImage(image, 0, 0);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        if (current !== generation) return;
        if (!blob) throw new Error("Empty PNG");
        pngURL = URL.createObjectURL(blob);
        raster.href = pngURL;
      } catch {
        if (current === generation) status.textContent = "PNG export failed. Select the colour again to retry.";
      }
    }
    card.replaceChildren(heading, figure, controls, links, status);
    select.addEventListener("change", update);
    picker.addEventListener("input", update);
    update();
  }
})();
