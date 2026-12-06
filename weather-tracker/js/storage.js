/* Small wrapper around localStorage. Everything is wrapped in try/catch so the
   app still works if storage is blocked (e.g. private mode). */
const Store = (() => {
  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  };

  const sameCity = (a, b) =>
    Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;

  return {
    getSettings() { return read("sw_settings", { unit: "c", darkText: false }); },
    saveSettings(s) { write("sw_settings", s); },

    getTracked() { return read("sw_tracked", []); },
    isTracked(city) { return this.getTracked().some(c => sameCity(c, city)); },
    addTracked(city) {
      const list = this.getTracked();
      if (!list.some(c => sameCity(c, city))) { list.push(city); write("sw_tracked", list); }
    },
    removeTracked(city) {
      write("sw_tracked", this.getTracked().filter(c => !sameCity(c, city)));
    },

    getRecent() { return read("sw_recent", []); },
    addRecent(city) {
      const list = this.getRecent().filter(c => !sameCity(c, city));
      list.unshift(city);
      write("sw_recent", list.slice(0, 5));
    },
    getLast() { return read("sw_last", null); },
    saveLast(city) { write("sw_last", city); },
  };
})();
