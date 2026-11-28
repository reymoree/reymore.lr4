/**
 * Лабораторная работа 4. Асинхронный JS
 * Погода через Open-Meteo (fetch + async/await)
 */

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL  = 'https://api.open-meteo.com/v1/forecast';

const cityInput  = document.getElementById('cityInput');
const searchBtn  = document.getElementById('searchBtn');
const statusEl   = document.getElementById('status');
const weatherEl  = document.getElementById('weather');

// Описание погодных кодов WMO (Open-Meteo)
const WEATHER_CODES = {
  0:  { desc: 'Ясно',                    icon: '☀️' },
  1:  { desc: 'Преимущественно ясно',    icon: '🌤️' },
  2:  { desc: 'Переменная облачность',   icon: '⛅' },
  3:  { desc: 'Пасмурно',                icon: '☁️' },
  45: { desc: 'Туман',                   icon: '🌫️' },
  48: { desc: 'Изморозь',                icon: '🌫️' },
  51: { desc: 'Морось',                  icon: '🌦️' },
  53: { desc: 'Морось',                  icon: '🌦️' },
  55: { desc: 'Сильная морось',          icon: '🌧️' },
  56: { desc: 'Ледяная морось',          icon: '🌧️' },
  57: { desc: 'Сильная ледяная морось',  icon: '🌧️' },
  61: { desc: 'Небольшой дождь',         icon: '🌧️' },
  63: { desc: 'Дождь',                   icon: '🌧️' },
  65: { desc: 'Сильный дождь',           icon: '🌧️' },
  66: { desc: 'Ледяной дождь',           icon: '🌧️' },
  67: { desc: 'Сильный ледяной дождь',   icon: '🌧️' },
  71: { desc: 'Небольшой снег',          icon: '🌨️' },
  73: { desc: 'Снег',                    icon: '❄️' },
  75: { desc: 'Сильный снег',            icon: '❄️' },
  77: { desc: 'Снежные зёрна',           icon: '❄️' },
  80: { desc: 'Небольшой ливень',        icon: '🌦️' },
  81: { desc: 'Ливень',                  icon: '🌧️' },
  82: { desc: 'Сильный ливень',          icon: '⛈️' },
  85: { desc: 'Снежный ливень',          icon: '🌨️' },
  86: { desc: 'Сильный снежный ливень',  icon: '❄️' },
  95: { desc: 'Гроза',                   icon: '⛈️' },
  96: { desc: 'Гроза с градом',          icon: '⛈️' },
  99: { desc: 'Гроза с сильным градом',  icon: '⛈️' },
};

function getWeatherInfo(code) {
  return WEATHER_CODES[code] || { desc: 'Неизвестно', icon: '🌡️' };
}

function setStatus(message, type = '') {
  statusEl.className = 'status ' + type;
  statusEl.innerHTML = message;
}

function formatDay(dateStr) {
  const date = new Date(dateStr);
  const days = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const months = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]}`;
}

/**
 * 1. Получаем координаты города через Geocoding API
 */
async function getCoordinates(city) {
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(city)}&count=1&language=ru&format=json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Ошибка геокодинга: ${response.status}`);
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error(`Город «${city}» не найден`);
  }

  const place = data.results[0];
  return {
    name: place.name,
    country: place.country || '',
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

/**
 * 2. Получаем прогноз погоды по координатам
 */
async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: 5,
  });

  const response = await fetch(`${FORECAST_URL}?${params}`);

  if (!response.ok) {
    throw new Error(`Ошибка прогноза: ${response.status}`);
  }

  return await response.json();
}

/**
 * Рендер текущей погоды + прогноза
 */
function renderWeather(place, data) {
  const current = data.current;
  const daily = data.daily;
  const info = getWeatherInfo(current.weather_code);

  let html = `
    <div class="current-card">
      <div class="city-name">${place.name}</div>
      <div class="country">${place.country}</div>
      <div class="temp">${Math.round(current.temperature_2m)}°</div>
      <div class="desc">${info.icon} ${info.desc}</div>
      <div class="current-details">
        <div class="detail">
          <span class="label">Ощущается</span>
          <span class="value">${Math.round(current.apparent_temperature)}°</span>
        </div>
        <div class="detail">
          <span class="label">Влажность</span>
          <span class="value">${current.relative_humidity_2m}%</span>
        </div>
        <div class="detail">
          <span class="label">Ветер</span>
          <span class="value">${Math.round(current.wind_speed_10m)} км/ч</span>
        </div>
      </div>
    </div>

    <div>
      <div class="forecast-title">Прогноз на 5 дней</div>
      <div class="forecast-grid">
  `;

  for (let i = 0; i < daily.time.length; i++) {
    const dayInfo = getWeatherInfo(daily.weather_code[i]);
    html += `
      <div class="day-card">
        <div class="day-name">${formatDay(daily.time[i])}</div>
        <div class="day-icon">${dayInfo.icon}</div>
        <div class="temps">
          <span class="max">${Math.round(daily.temperature_2m_max[i])}°</span>
          <span class="min"> / ${Math.round(daily.temperature_2m_min[i])}°</span>
        </div>
      </div>
    `;
  }

  html += `
      </div>
    </div>
  `;

  weatherEl.innerHTML = html;
}

/**
 * Главная функция: поиск → геокодинг → погода → отрисовка
 */
async function loadWeather(city) {
  if (!city.trim()) {
    setStatus('Введите название города', 'error');
    return;
  }

  searchBtn.disabled = true;
  weatherEl.innerHTML = '';
  setStatus('<span class="spinner"></span> Загрузка...', 'loading');

  try {
    // 1. Координаты
    const place = await getCoordinates(city.trim());

    // 2. Погода
    const weatherData = await getWeather(place.latitude, place.longitude);

    // 3. Отрисовка
    renderWeather(place, weatherData);
    setStatus('', 'success');

  } catch (error) {
    console.error(error);
    setStatus(error.message, 'error');
  } finally {
    searchBtn.disabled = false;
  }
}

// Обработчики
searchBtn.addEventListener('click', () => loadWeather(cityInput.value));

cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    loadWeather(cityInput.value);
  }
});

// Быстрые кнопки городов
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const city = chip.dataset.city;
    cityInput.value = city;
    loadWeather(city);
  });
});

// Автозагрузка Москвы при открытии страницы
loadWeather('Москва');
