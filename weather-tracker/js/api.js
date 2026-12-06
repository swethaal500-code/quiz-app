/* All network calls live here. Uses Open-Meteo (free, no API key). */
const WeatherAPI = (() => {
  const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
  const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

  async function getJSON(url) {
    let res;
    try { res = await fetch(url); }
    catch { throw new Error("Can't reach the weather service. Check your internet connection."); }
    if (!res.ok) throw new Error("The weather service returned an error. Try again in a moment.");
    return res.json();
  }

  /** Search places by name. Returns [{name, country, admin, lat, lon}] */
  async function searchCities(query) {
    const url = `${GEO_URL}?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
    const data = await getJSON(url);
    return (data.results || []).map(r => ({
      name: r.name,
      country: r.country || "",
      admin: r.admin1 || "",
      lat: r.latitude,
      lon: r.longitude,
    }));
  }

  /** Full forecast for one place. unit is "c" or "f". */
  async function getForecast(lat, lon, unit) {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,pressure_msl",
      hourly: "temperature_2m,weather_code,precipitation_probability",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
      timezone: "auto",
      forecast_days: 7,
      temperature_unit: unit === "f" ? "fahrenheit" : "celsius",
      wind_speed_unit: unit === "f" ? "mph" : "kmh",
    });
    return getJSON(`${FORECAST_URL}?${params}`);
  }

  /** Just the current numbers, used for the tracked-city tiles. */
  async function getCurrent(lat, lon, unit) {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: "temperature_2m,weather_code,is_day",
      timezone: "auto",
      temperature_unit: unit === "f" ? "fahrenheit" : "celsius",
    });
    return getJSON(`${FORECAST_URL}?${params}`);
  }

  /** Turn an Open-Meteo weather code into text, an emoji and a sky theme. */
  function describe(code, isDay = 1) {
    const day = !!isDay;
    const table = {
      0:  ["Clear sky", day ? "☀️" : "🌙", day ? "clear-day" : "clear-night"],
      1:  ["Mostly clear", day ? "🌤️" : "🌙", day ? "clear-day" : "clear-night"],
      2:  ["Partly cloudy", day ? "⛅" : "☁️", day ? "cloud-day" : "cloud-night"],
      3:  ["Overcast", "☁️", day ? "cloud-day" : "cloud-night"],
      45: ["Fog", "🌫️", "fog"],
      48: ["Freezing fog", "🌫️", "fog"],
      51: ["Light drizzle", "🌦️", "rain"],
      53: ["Drizzle", "🌦️", "rain"],
      55: ["Heavy drizzle", "🌧️", "rain"],
      56: ["Freezing drizzle", "🌧️", "rain"],
      57: ["Freezing drizzle", "🌧️", "rain"],
      61: ["Light rain", "🌦️", "rain"],
      63: ["Rain", "🌧️", "rain"],
      65: ["Heavy rain", "🌧️", "rain"],
      66: ["Freezing rain", "🌧️", "rain"],
      67: ["Freezing rain", "🌧️", "rain"],
      71: ["Light snow", "🌨️", "snow"],
      73: ["Snow", "🌨️", "snow"],
      75: ["Heavy snow", "❄️", "snow"],
      77: ["Snow grains", "❄️", "snow"],
      80: ["Rain showers", "🌦️", "rain"],
      81: ["Rain showers", "🌧️", "rain"],
      82: ["Violent showers", "⛈️", "rain"],
      85: ["Snow showers", "🌨️", "snow"],
      86: ["Heavy snow showers", "❄️", "snow"],
      95: ["Thunderstorm", "⛈️", "storm"],
      96: ["Thunderstorm with hail", "⛈️", "storm"],
      99: ["Severe thunderstorm", "⛈️", "storm"],
    };
    const [text, icon, sky] = table[code] || ["Unknown", "❔", day ? "clear-day" : "clear-night"];
    return { text, icon, sky };
  }

  return { searchCities, getForecast, getCurrent, describe };
})();
