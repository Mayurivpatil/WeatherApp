// Weather App Interactive Logic
document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('simple-search');
    const locationBtn = document.getElementById('location-btn');
    const unitToggleBtn = document.getElementById('unit-toggle');
    const loadingState = document.getElementById('loading-state');
    const weatherContent = document.getElementById('weather-content');
    const errorMessage = document.getElementById('error-message');

    // Weather Display Elements
    const tempElement = document.getElementById('temp-display');
    const conditionElement = document.getElementById('condition-display');
    const locationElement = document.getElementById('location-display');
    const weatherIcon = document.getElementById('weather-main-icon');
    const feelsLikeElement = document.getElementById('feels-like-display');
    const rainElement = document.getElementById('rain-display');
    const humidityElement = document.getElementById('humidity-display');
    const windElement = document.getElementById('wind-display');
    const quickCityPills = document.querySelectorAll('.quick-city');
    const dateElement = document.getElementById('date-display');

    let currentUnit = 'C'; // 'C' or 'F'
    let currentData = null;

    function updateDate() {
        if (!dateElement) return;
        dateElement.textContent = new Intl.DateTimeFormat('en', {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
        }).format(new Date());
    }

    updateDate();
    setInterval(updateDate, 60 * 1000);

    // Fallback Data for popular cities
    const fallbackCities = {
        'pune': { name: 'Pune, IN', tempC: 23, condition: 'Rainy Day', icon: 'rain.png', feelsC: 24, rainMm: 12, humidity: 82, windKm: 18 },
        'mumbai': { name: 'Mumbai, IN', tempC: 29, condition: 'Humid & Sunny', icon: 'sun.png', feelsC: 32, rainMm: 2, humidity: 78, windKm: 14 },
        'delhi': { name: 'Delhi, IN', tempC: 34, condition: 'Clear Sky', icon: 'sun.png', feelsC: 37, rainMm: 0, humidity: 45, windKm: 12 },
        'london': { name: 'London, UK', tempC: 18, condition: 'Light Drizzle', icon: 'rain.png', feelsC: 17, rainMm: 5, humidity: 70, windKm: 22 },
        'new york': { name: 'New York, US', tempC: 26, condition: 'Partly Cloudy', icon: 'sun.png', feelsC: 27, rainMm: 0, humidity: 55, windKm: 15 },
        'tokyo': { name: 'Tokyo, JP', tempC: 24, condition: 'Windy', icon: 'wind.png', feelsC: 23, rainMm: 1, humidity: 60, windKm: 28 }
    };

    // Weather Code mapping for Open-Meteo
    function parseWeatherCode(code) {
        if (code === 0) return { text: 'Clear Sky', icon: 'sun.png' };
        if (code >= 1 && code <= 3) return { text: 'Partly Cloudy', icon: 'sun.png' };
        if (code >= 45 && code <= 48) return { text: 'Foggy', icon: 'street_view.png' };
        if (code >= 51 && code <= 67) return { text: 'Rainy Day', icon: 'rain.png' };
        if (code >= 71 && code <= 77) return { text: 'Snowfall', icon: 'temperature.png' };
        if (code >= 80 && code <= 82) return { text: 'Showers', icon: 'rain.png' };
        if (code >= 95) return { text: 'Thunderstorm', icon: 'rain.png' };
        return { text: 'Cloudy', icon: 'sun.png' };
    }

    // Convert Temp based on Unit (Fahrenheit or Celsius)
    function formatTemp(tempC) {
        if (currentUnit === 'F') {
            return `${Math.round((tempC * 9) / 5 + 32)}°F`;
        }
        return `${Math.round(tempC)}°C`;
    }

    // Update UI with weather data object
    function renderWeather(data) {
        currentData = data;
        hideLoading();
        hideError();

        tempElement.textContent = formatTemp(data.tempC);
        conditionElement.textContent = data.condition;
        locationElement.textContent = data.name;
        weatherIcon.src = `images/${data.icon}`;
        weatherIcon.alt = data.condition;

        feelsLikeElement.textContent = formatTemp(data.feelsC);
        rainElement.textContent = `${data.rainMm} mm`;
        humidityElement.textContent = `${data.humidity} %`;
        windElement.textContent = `${data.windKm} km/h`;
    }

    function showLoading() {
        if (loadingState) loadingState.classList.remove('hidden');
        if (weatherContent) weatherContent.classList.add('opacity-40');
    }

    function hideLoading() {
        if (loadingState) loadingState.classList.add('hidden');
        if (weatherContent) weatherContent.classList.remove('opacity-40');
    }

    function showError(msg) {
        hideLoading();
        if (errorMessage) {
            errorMessage.textContent = msg;
            errorMessage.classList.remove('hidden');
        }
    }

    function hideError() {
        if (errorMessage) errorMessage.classList.add('hidden');
    }

    // Fetch Weather using Open-Meteo free API
    async function fetchWeatherByCity(cityName) {
        showLoading();
        const trimmed = cityName.trim().toLowerCase();

        try {
            // Geocoding request (Convert City into Latitude and Longitude means exact area for weather)
            const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`);
            const geoData = await geoRes.json();

            if (geoData.results && geoData.results.length > 0) {
                const city = geoData.results[0];
                const lat = city.latitude;
                const lon = city.longitude;
                const displayName = `${city.name}${city.country_code ? ', ' + city.country_code.toUpperCase() : ''}`;

                // Weather request (After getting lat/lon, fetch weather data)
                const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m`);
                const weatherData = await weatherRes.json();

                if (weatherData.current) {
                    const curr = weatherData.current;
                    const weatherInfo = parseWeatherCode(curr.weather_code);

                    renderWeather({
                        name: displayName,
                        tempC: curr.temperature_2m,
                        condition: weatherInfo.text,
                        icon: weatherInfo.icon,
                        feelsC: curr.apparent_temperature,
                        rainMm: curr.precipitation || 0,
                        humidity: curr.relative_humidity_2m,
                        windKm: Math.round(curr.wind_speed_10m)
                    });
                    return;
                }
            }

            // Fallback check if API city not found or fails
            if (fallbackCities[trimmed]) {
                renderWeather(fallbackCities[trimmed]);
                return;
            }

            showError(`City "${cityName}" not found. Showing Mumbai weather.`);
            renderWeather(fallbackCities['mumbai']);
        } catch (err) {
            console.warn('API error, falling back to cached city:', err);
            if (fallbackCities[trimmed]) {
                renderWeather(fallbackCities[trimmed]);
            } else {
                renderWeather(fallbackCities['mumbai']);
            }
        }
    }

    // Fetch Weather by Geolocation Lat/Lon (Current Location)
    async function fetchWeatherByCoords(lat, lon) {
        showLoading();
        try {
            const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m`);
            const weatherData = await weatherRes.json();

            if (weatherData.current) {
                const curr = weatherData.current;
                const weatherInfo = parseWeatherCode(curr.weather_code);

                renderWeather({
                    name: `Lat ${lat.toFixed(2)}, Lon ${lon.toFixed(2)}`,
                    tempC: curr.temperature_2m,
                    condition: weatherInfo.text,
                    icon: weatherInfo.icon,
                    feelsC: curr.apparent_temperature,
                    rainMm: curr.precipitation || 0,
                    humidity: curr.relative_humidity_2m,
                    windKm: Math.round(curr.wind_speed_10m)
                });
            }
        } catch (err) {
            showError('Could not fetch location weather.');
            renderWeather(fallbackCities['mumbai']);
        }
    }

    // Event Listeners
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const query = searchInput.value;
            if (query) {
                fetchWeatherByCity(query);
            }
        });
    }

    if (locationBtn) {
        locationBtn.addEventListener('click', () => {
            if (navigator.geolocation) {
                showLoading();
                navigator.geolocation.getCurrentPosition(
                    (pos) => {
                        fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
                    },
                    (err) => {
                        showError('Location access denied or unavailable.');
                        renderWeather(fallbackCities['mumbai']);
                    }
                );
            } else {
                showError('Geolocation is not supported by your browser.');
            }
        });
    }

    // convert temperature between Celsius and Fahrenheit
    if (unitToggleBtn) {
        unitToggleBtn.addEventListener('click', () => {
            currentUnit = currentUnit === 'C' ? 'F' : 'C';
            const unitLabel = unitToggleBtn.querySelector('span:first-child');
            if (unitLabel) unitLabel.textContent = `°${currentUnit}`;
            unitToggleBtn.classList.toggle('fahrenheit', currentUnit === 'F');
            if (currentData) {
                renderWeather(currentData);
            }
        });
    }

    // city pills click event to fetch weather for that city
    quickCityPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const city = pill.getAttribute('data-city');
            if (city) {
                searchInput.value = city;
                quickCityPills.forEach(item => item.classList.toggle('active', item === pill));
                fetchWeatherByCity(city);
            }
        });
    });

    // Initial Load - Mumbai Weather
    fetchWeatherByCity('Mumbai');
});
