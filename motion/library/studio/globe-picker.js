const normalise = value => value.normalize("NFD").replace(/\p{M}/gu, "")
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

let places;
function loadPlaces() {
  places ??= fetch("/library/api/globe-places").then(async response => {
    if (!response.ok) throw Error("Place list unavailable");
    return (await response.json()).map(([name, region, country, latitude, longitude]) => ({
      name, latitude, longitude,
      label: [...new Set([name, region, country].filter(Boolean))].join(", "),
      city: normalise(name), searchable: normalise([name, region, country].join(" ")),
    }));
  }).catch(error => { places = undefined; throw error; });
  return places;
}

export function destinationPicker(parent, apply) {
  const wrapper = document.createElement("div");
  wrapper.className = "place-picker wide";
  wrapper.innerHTML = `<label>Find a place<input type="search" name="placeSearch" placeholder="City or town"
    autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="place-options" aria-expanded="false"></label>
    <div class="place-popup" hidden><div role="listbox" aria-label="Matching places" id="place-options"></div>
    <small role="status"></small></div>`;
  parent.append(wrapper);
  const input = wrapper.querySelector("input");
  const popup = wrapper.querySelector(".place-popup");
  const list = wrapper.querySelector("[role=listbox]");
  const status = wrapper.querySelector("[role=status]");
  let active = -1;
  let matches = [];
  let revision = 0;
  let selectedLabel = "";

  function close() {
    revision++;
    popup.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function choose(place) {
    input.value = selectedLabel = place.label;
    input.setCustomValidity("");
    close();
    apply({title: place.name, latitude: place.latitude, longitude: place.longitude});
  }

  async function suggest() {
    close();
    matches = [];
    list.replaceChildren();
    const query = normalise(input.value);
    if (!input.value) selectedLabel = "";
    const pending = !!input.value.trim() && input.value !== selectedLabel;
    input.setCustomValidity(pending ? "Choose a place or clear the search to enter coordinates." : "");
    if (!pending || !query || document.activeElement !== input) return;
    const request = revision;
    popup.hidden = false;
    input.setAttribute("aria-expanded", "true");
    status.textContent = "Searching places…";
    try {
      const rows = await loadPlaces();
      if (request !== revision) return;
      const words = query.split(" ");
      const rank = place => place.city === query ? 0 : place.city.startsWith(query) ? 1 :
        place.city.startsWith(words[0]) ? 2 : place.city.includes(words[0]) ? 3 : 4;
      matches = rows.filter(place => words.every(word => place.searchable.includes(word)))
        .sort((a, b) => rank(a) - rank(b)).slice(0, 8);
      status.textContent = matches.length ? "" : "No local match. Enter a title and coordinates below.";
      for (const [index, place] of matches.entries()) {
        const option = document.createElement("button");
        option.type = "button";
        option.tabIndex = -1;
        option.id = "place-option-" + index;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.textContent = place.label;
        option.onmousedown = event => event.preventDefault();
        option.onclick = () => choose(place);
        list.append(option);
      }
    } catch {
      if (request === revision) status.textContent = "Place list unavailable. Enter coordinates below.";
    }
  }

  input.addEventListener("input", suggest);
  input.addEventListener("focus", suggest);
  wrapper.addEventListener("focusout", event => {
    if (!wrapper.contains(event.relatedTarget)) close();
  });
  input.addEventListener("keydown", event => {
    if (popup.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (matches.length && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      active = active < 0 ? (delta > 0 ? 0 : matches.length - 1) :
        (active + delta + matches.length) % matches.length;
      [...list.children].forEach((option, i) => option.setAttribute("aria-selected", String(i === active)));
      input.setAttribute("aria-activedescendant", list.children[active].id);
      list.children[active].scrollIntoView({block: "nearest"});
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (matches.length) choose(matches[Math.max(active, 0)]);
    }
  });
}
