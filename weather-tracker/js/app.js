/* App controller: connects the UI, the API and storage. */
(() => {
  const settings = Store.getSettings();
  let currentCity = null;

  /* ---------- Core actions ---------- */
  async function loadCity(city) {
    currentCity = city;
    UI.hideSuggestions();
    UI.$("search-input").value = "";
    UI.setStatus(`Loading weather for ${city.name}…`);

    try {
      const data = await WeatherAPI.getForecast(city.lat, city.lon, settings.unit);
      UI.renderCurrent(city, data, settings.unit);
      UI.renderHourly(data);
      UI.renderDaily(data);
      UI.setTrackButton(Store.isTracked(city));
      UI.showWeather(true);
      UI.setStatus("");

      Store.addRecent(city);
      Store.saveLast(city);
      refreshTracked();
    } catch (err) {
      UI.setStatus(err.message, true);
    }
  }

  function refreshTracked() {
    UI.renderTracked(Store.getTracked(), settings.unit, {
      onOpen: loadCity,
      onRemove: city => {
        Store.removeTracked(city);
        if (currentCity) UI.setTrackButton(Store.isTracked(currentCity));
        refreshTracked();
      },
      fetchCurrent: city => WeatherAPI.getCurrent(city.lat, city.lon, settings.unit),
    });
  }

  async function searchAndLoadFirst(query) {
    UI.setStatus(`Searching for “${query}”…`);
    try {
      const results = await WeatherAPI.searchCities(query);
      if (!results.length) {
        UI.setStatus(`No city found for “${query}”. Check the spelling or try a nearby city.`, true);
        return;
      }
      loadCity(results[0]);
    } catch (err) {
      UI.setStatus(err.message, true);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      UI.setStatus("Your browser doesn't support location. Search for a city instead.", true);
      return;
    }
    UI.setStatus("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      pos => loadCity({
        name: "My location", admin: "", country: "",
        lat: +pos.coords.latitude.toFixed(3), lon: +pos.coords.longitude.toFixed(3),
      }),
      () => UI.setStatus("Location access was blocked. Allow it in your browser, or search for a city.", true),
      { timeout: 10000 }
    );
  }

  /* ---------- Events ---------- */
  UI.$("search-form").addEventListener("submit", e => {
    e.preventDefault();
    const q = UI.$("search-input").value.trim();
    if (q) searchAndLoadFirst(q);
  });

  // Live suggestions while typing (debounced so we don't spam the API)
  let timer;
  UI.$("search-input").addEventListener("input", e => {
    clearTimeout(timer);
    const q = e.target.value.trim();
    if (q.length < 2) { UI.hideSuggestions(); return; }
    timer = setTimeout(async () => {
      try { UI.renderSuggestions(await WeatherAPI.searchCities(q), loadCity); }
      catch { UI.hideSuggestions(); }
    }, 300);
  });
  document.addEventListener("click", e => {
    if (!e.target.closest(".search")) UI.hideSuggestions();
  });

  UI.$("geo-btn").addEventListener("click", useMyLocation);

  UI.$("unit-btn").addEventListener("click", () => {
    settings.unit = settings.unit === "c" ? "f" : "c";
    Store.saveSettings(settings);
    UI.$("unit-btn").textContent = `°${settings.unit.toUpperCase()}`;
    if (currentCity) loadCity(currentCity); else refreshTracked();
  });

  UI.$("theme-btn").addEventListener("click", () => {
    settings.darkText = !settings.darkText;
    Store.saveSettings(settings);
    document.body.classList.toggle("dark-text", settings.darkText);
  });

  UI.$("track-btn").addEventListener("click", () => {
    if (!currentCity) return;
    if (Store.isTracked(currentCity)) Store.removeTracked(currentCity);
    else Store.addTracked(currentCity);
    UI.setTrackButton(Store.isTracked(currentCity));
    refreshTracked();
  });

  /* ---------- Start-up ---------- */
  UI.$("unit-btn").textContent = `°${settings.unit.toUpperCase()}`;
  document.body.classList.toggle("dark-text", settings.darkText);
  UI.renderRecent(Store.getRecent(), loadCity);
  refreshTracked();

  const last = Store.getLast();
  if (last) loadCity(last);
})();
