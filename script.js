const form = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const locationButton = document.getElementById('location-btn');

const cityNameEl = document.getElementById('city-name');
const temperatureEl = document.getElementById('temperature');
const conditionEl = document.getElementById('condition');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const precipitationEl = document.getElementById('precipitation');
const lastUpdatedEl = document.getElementById('last-updated');
const weatherIconEl = document.getElementById('weather-icon');
const forecastListEl = document.getElementById('forecast-list');

function setLoading() {
  cityNameEl.textContent = 'Loading...';
  temperatureEl.textContent = '--';
  conditionEl.textContent = 'Fetching weather data';
  feelsLikeEl.textContent = '--';
  humidityEl.textContent = '--';
  windEl.textContent = '--';
  precipitationEl.textContent = '--';
  lastUpdatedEl.textContent = 'Loading...';
  weatherIconEl.textContent = '🌦️';
  forecastListEl.innerHTML = '<p class="muted">Loading forecast...</p>';
}

function getWeatherDescription(code) {
  const descriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    80: 'Rain showers',
    81: 'Heavy showers',
    82: 'Violent showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    99: 'Thunderstorm with hail'
  };

  return descriptions[code] || 'Weather update';
}

function getWeatherIcon(code, isDay) {
  const iconMap = {
    0: isDay ? '☀️' : '🌙',
    1: isDay ? '🌤️' : '🌙',
    2: '⛅',
    3: '☁️',
    45: '🌫️',
    48: '🌫️',
    51: '🌦️',
    53: '🌦️',
    55: '🌧️',
    61: '🌧️',
    63: '🌧️',
    65: '🌧️',
    71: '❄️',
    73: '❄️',
    75: '❄️',
    80: '🌦️',
    81: '🌧️',
    82: '🌧️',
    95: '⛈️',
    96: '⛈️',
    99: '⛈️'
  };

  return iconMap[code] || '🌤️';
}

async function fetchWeather(city) {
  setLoading();

  try {
    const locationResponse = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );

    if (!locationResponse.ok) {
      throw new Error('Unable to find that city');
    }

    const locationData = await locationResponse.json();
    if (!locationData.results?.length) {
      throw new Error('City not found');
    }

    const place = locationData.results[0];
    await fetchForecast(place.latitude, place.longitude, {
      name: place.name,
      country: place.country
    });
  } catch (error) {
    cityNameEl.textContent = 'Unable to fetch weather';
    conditionEl.textContent = error.message || 'Please try again';
    lastUpdatedEl.textContent = 'Last update: unavailable';
    weatherIconEl.textContent = '⚠️';
    forecastListEl.innerHTML = '<p class="muted">No forecast available.</p>';
  }
}

async function fetchForecast(lat, lon, place) {
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`
  );

  if (!response.ok) {
    throw new Error('Forecast unavailable');
  }

  const data = await response.json();
  renderWeather(place, data.current, data.daily);
}

function renderWeather(place, current, daily) {
  cityNameEl.textContent = `${place.name}, ${place.country}`;
  temperatureEl.textContent = Math.round(current.temperature_2m);
  conditionEl.textContent = getWeatherDescription(current.weather_code);
  feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windEl.textContent = `${current.wind_speed_10m.toFixed(1)} m/s`;
  precipitationEl.textContent = `${current.precipitation.toFixed(1)} mm`;
  lastUpdatedEl.textContent = `Last update: ${new Date().toLocaleTimeString()}`;
  weatherIconEl.textContent = getWeatherIcon(current.weather_code, current.is_day);
  renderForecast(daily);
}

function renderForecast(daily) {
  const days = daily.time.slice(0, 7).map((time, index) => ({
    time,
    code: daily.weather_code[index],
    max: daily.temperature_2m_max[index],
    min: daily.temperature_2m_min[index]
  }));

  forecastListEl.innerHTML = days
    .map((day) => {
      const date = new Date(day.time);
      const dayName = date.toLocaleDateString('en', { weekday: 'short' });
      return `
        <div class="forecast-item">
          <span>${dayName}</span>
          <span>${getWeatherIcon(day.code, true)}</span>
          <strong>${Math.round(day.max)}° / ${Math.round(day.min)}°</strong>
        </div>
      `;
    })
    .join('');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city) {
    fetchWeather(city);
  }
});

locationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by this browser.');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      try {
        await fetchForecast(latitude, longitude, {
          name: 'Your location',
          country: ''
        });
      } catch (error) {
        cityNameEl.textContent = 'Unable to fetch weather';
        conditionEl.textContent = error.message || 'Please try again';
      }
    },
    () => {
      alert('Please allow location access to use this feature.');
    }
  );
});

setLoading();
fetchWeather('London');
