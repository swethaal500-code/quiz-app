# Skywatch – Weather Tracking Tool

A beginner-to-intermediate web app built with plain **HTML, CSS and JavaScript**.
It uses the free [Open-Meteo](https://open-meteo.com/) API, so **no API key or sign-up is needed**.

## Features
- Search any city (with live suggestions) or use your current location
- Current conditions: temperature, feels-like, humidity, wind, pressure, UV, sunrise/sunset
- Next 24 hours and 7-day forecast
- Track multiple cities and see all their current temperatures at once
- °C / °F switch, remembered between visits
- Page colours change with the weather and time of day
- Recent searches and last-viewed city saved in `localStorage`
- Friendly error messages (no internet, city not found, location blocked)

## Run it
**Option A (quickest):** double-click `index.html`.

**Option B (recommended):** serve it locally, which also makes the location button work reliably.
```bash
cd weather-tracker
python3 -m http.server 8000
# open http://localhost:8000
```

## Project structure
```
weather-tracker/
├── index.html        Page structure
├── css/style.css     Styles, weather-based sky colours, responsive layout
└── js/
    ├── storage.js    localStorage helpers (settings, tracked cities, recents)
    ├── api.js        Open-Meteo calls + weather-code → text/emoji/theme
    ├── ui.js         All DOM rendering
    └── app.js        Event handling; connects everything together
```

## How it works
1. `app.js` listens for search, location and button events.
2. `api.js` geocodes a city name to coordinates, then fetches the forecast.
3. `ui.js` draws the results; `storage.js` saves your choices.

## Ideas to extend it
- Add a temperature chart for the 7 days (Chart.js)
- Add air-quality data (Open-Meteo has a free air-quality endpoint)
- Add a small Java (Spring Boot) backend that stores tracked cities in a database
- Turn it into an installable PWA
