/* Everything that touches the DOM lives here. No network or storage calls. */
const UI = (() => {
  const $ = id => document.getElementById(id);

  const fmtHour = iso => {
    // iso looks like "2026-12-04T15:00" (already in the city's local time)
    const h = parseInt(iso.slice(11, 13), 10);
    const suffix = h >= 12 ? "pm" : "am";
    return `${h % 12 || 12} ${suffix}`;
  };
  const fmtTime = iso => {
    const h = parseInt(iso.slice(11, 13), 10);
    const m = iso.slice(14, 16);
    return `${h % 12 || 12}:${m} ${h >= 12 ? "pm" : "am"}`;
  };
  const dayName = (iso, index) => {
    if (index === 0) return "Today";
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en", { weekday: "long" });
  };
  const deg = n => `${Math.round(n)}°`;

  function setStatus(message, isError = false) {
    const el = $("status");
    el.textContent = message;
    el.classList.toggle("error", isError);
  }

  function showWeather(visible) {
    $("weather").hidden = !visible;
    $("welcome").hidden = visible;
  }

  function renderCurrent(city, data, unit) {
    const c = data.current;
    const info = WeatherAPI.describe(c.weather_code, c.is_day);
    const windUnit = unit === "f" ? "mph" : "km/h";

    document.body.dataset.sky = info.sky;
    $("place-name").textContent = city.name;
    $("place-meta").textContent = [city.admin, city.country].filter(Boolean).join(", ");
    $("now-temp").innerHTML = `${Math.round(c.temperature_2m)}<sup>°${unit.toUpperCase()}</sup>`;
    $("now-icon").textContent = info.icon;
    $("now-text").textContent = info.text;
    $("now-feels").textContent = `Feels like ${deg(c.apparent_temperature)}`;

    $("f-humidity").textContent = `${c.relative_humidity_2m}%`;
    $("f-wind").textContent = `${Math.round(c.wind_speed_10m)} ${windUnit}`;
    $("f-pressure").textContent = `${Math.round(c.pressure_msl)} hPa`;
    $("f-uv").textContent = data.daily.uv_index_max[0] != null ? Math.round(data.daily.uv_index_max[0]) : "--";
    $("f-sunrise").textContent = fmtTime(data.daily.sunrise[0]);
    $("f-sunset").textContent = fmtTime(data.daily.sunset[0]);
  }

  function renderHourly(data) {
    const times = data.hourly.time;
    // Start from the current hour (string compare works on ISO timestamps).
    let start = times.findIndex(t => t >= data.current.time.slice(0, 13) + ":00");
    if (start < 0) start = 0;

    const box = $("hourly");
    box.innerHTML = "";
    for (let i = start; i < start + 24 && i < times.length; i++) {
      const hour = parseInt(times[i].slice(11, 13), 10);
      const isDay = hour >= 6 && hour < 19 ? 1 : 0;
      const info = WeatherAPI.describe(data.hourly.weather_code[i], isDay);
      const rain = data.hourly.precipitation_probability[i];
      const el = document.createElement("div");
      el.className = "hour";
      el.innerHTML = `
        <div class="t">${i === start ? "Now" : fmtHour(times[i])}</div>
        <div class="i" title="${info.text}">${info.icon}</div>
        <div class="d">${deg(data.hourly.temperature_2m[i])}</div>
        <div class="p">${rain >= 20 ? rain + "%" : ""}</div>`;
      box.appendChild(el);
    }
  }

  function renderDaily(data) {
    const d = data.daily;
    const list = $("daily");
    list.innerHTML = "";
    d.time.forEach((date, i) => {
      const info = WeatherAPI.describe(d.weather_code[i], 1);
      const rain = d.precipitation_probability_max[i];
      const li = document.createElement("li");
      li.className = "day";
      li.innerHTML = `
        <span>${dayName(date, i)}</span>
        <span class="i" title="${info.text}">${info.icon}</span>
        <span class="txt">${info.text}${rain >= 20 ? ` · ${rain}% rain` : ""}</span>
        <span class="range"><span class="lo">${deg(d.temperature_2m_min[i])}</span>${deg(d.temperature_2m_max[i])}</span>`;
      list.appendChild(li);
    });
  }

  function renderSuggestions(results, onPick) {
    const ul = $("suggestions");
    ul.innerHTML = "";
    if (!results.length) { ul.hidden = true; return; }
    results.forEach(city => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.innerHTML = `${city.name} <small>${[city.admin, city.country].filter(Boolean).join(", ")}</small>`;
      btn.addEventListener("click", () => onPick(city));
      li.appendChild(btn);
      ul.appendChild(li);
    });
    ul.hidden = false;
  }
  const hideSuggestions = () => { $("suggestions").hidden = true; };

  function renderRecent(cities, onPick) {
    const box = $("recent");
    box.innerHTML = "";
    cities.forEach(city => {
      const b = document.createElement("button");
      b.className = "btn";
      b.textContent = city.name;
      b.addEventListener("click", () => onPick(city));
      box.appendChild(b);
    });
  }

  function setTrackButton(isTracked) {
    const b = $("track-btn");
    b.setAttribute("aria-pressed", String(isTracked));
    b.textContent = isTracked ? "Tracking" : "Track this city";
  }

  /** Draws tracked city tiles, then fills in temperatures as they arrive. */
  function renderTracked(cities, unit, { onOpen, onRemove, fetchCurrent }) {
    const ul = $("tracked");
    ul.innerHTML = "";
    $("tracked-empty").hidden = cities.length > 0;

    cities.forEach(city => {
      const li = document.createElement("li");
      li.innerHTML = `
        <button class="open">
          <span class="nm"></span>
          <span class="sub">Loading…</span>
          <span class="big">--</span>
        </button>
        <button class="rm" aria-label="Stop tracking ${city.name}" title="Stop tracking">×</button>`;
      li.querySelector(".nm").textContent = city.name;
      li.querySelector(".open").addEventListener("click", () => onOpen(city));
      li.querySelector(".rm").addEventListener("click", () => onRemove(city));
      ul.appendChild(li);

      fetchCurrent(city).then(data => {
        const info = WeatherAPI.describe(data.current.weather_code, data.current.is_day);
        li.querySelector(".sub").textContent = `${info.icon} ${info.text}`;
        li.querySelector(".big").textContent = `${Math.round(data.current.temperature_2m)}°${unit.toUpperCase()}`;
      }).catch(() => {
        li.querySelector(".sub").textContent = "Couldn't load";
      });
    });
  }

  return {
    $, setStatus, showWeather, renderCurrent, renderHourly, renderDaily,
    renderSuggestions, hideSuggestions, renderRecent, setTrackButton, renderTracked,
  };
})();
