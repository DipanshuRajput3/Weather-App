
// DOM Elements
const userInfoContainer = document.querySelector('.user-info-container');
const grantAccessContainer = document.querySelector('.grant-location-container');
const loadingContainer = document.querySelector('.loading-container');
const formContainer = document.querySelector('.form-container');
const searchInput = document.querySelector('#search-input');
const searchBtn = document.querySelector('#search-btn');
const grantAccessBtn = document.querySelector('#grant-access-btn');
const tabs = document.querySelectorAll('.tab');
const weatherIcon = document.querySelector('.weather-icon');
const weatherDesc = document.querySelector('.weather-desc');

// API Key and Variables
const API_KEY = 'b1e7d08f7b139741c9f11f93951b94d8'; // Your API key inserted here
let currentTab = 'current';
let currentLocation = null;

// Initialize the app
init();

function init() {
    // Set up tab switching
    tabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    // Set up search button
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });

    // Set up grant access button
    grantAccessBtn.addEventListener('click', requestLocationAccess);

    // Check for saved coordinates or get current location
    const savedCoords = localStorage.getItem('user-coordinates');
    if (savedCoords) {
        currentLocation = JSON.parse(savedCoords);
        switchTab('current');
    } else {
        switchTab('search');
    }
}

function switchTab(clickedTab) {
    // Update current tab
    currentTab = clickedTab;
    
    // Update tab UI
    tabs.forEach(tab => {
        if (tab.dataset.tab === clickedTab) {
            tab.classList.add('current-tab');
        } else {
            tab.classList.remove('current-tab');
        }
    });

    // Show appropriate container based on tab
    if (clickedTab === 'search') {
        grantAccessContainer.classList.remove('active');
        userInfoContainer.classList.remove('active');
        formContainer.classList.add('active');
    } else {
        formContainer.classList.remove('active');
        
        if (currentLocation) {
            fetchWeatherInfo(currentLocation);
        } else {
            grantAccessContainer.classList.add('active');
            userInfoContainer.classList.remove('active');
        }
    }
}

async function fetchWeatherInfo(coordinates) {
    const { lat, lon } = coordinates;
    
    // Show loading screen
    grantAccessContainer.classList.remove('active');
    userInfoContainer.classList.remove('active');
    loadingContainer.classList.add('active');

    try {
        // Fetch weather data from API
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
        );
        
        if (!response.ok) {
            throw new Error('Weather data not available');
        }
        
        const data = await response.json();
        
        // Hide loading screen
        loadingContainer.classList.remove('active');
        
        // Update UI with weather data
        renderWeatherInfo(data);
        
    } catch (err) {
        loadingContainer.classList.remove('active');
        alert('Failed to fetch weather data. Please try again.');
        console.error(err);
    }
}

function renderWeatherInfo(weatherInfo) {
    // Extract required data
    const cityName = weatherInfo.name;
    const country = weatherInfo.sys.country;
    const { description, icon } = weatherInfo.weather[0];
    const { temp, humidity } = weatherInfo.main;
    const { speed: windSpeed } = weatherInfo.wind;
    const clouds = weatherInfo.clouds.all;

    // Update DOM elements
    document.querySelector('.name p').textContent = `${cityName}, ${country}`;
    weatherDesc.textContent = description;
    document.querySelector('[data-temp]').textContent = `${Math.round(temp)}°C`;
    document.querySelector('[data-wind]').textContent = `${windSpeed.toFixed(1)} km/h`;
    document.querySelector('[data-humidity]').textContent = `${humidity}%`;
    document.querySelector('[data-clouds]').textContent = `${clouds}%`;
    
    // Set weather icon
    weatherIcon.src = `https://openweathermap.org/img/wn/${icon}.png`;
    weatherIcon.alt = description;

    // Show user info container
    userInfoContainer.classList.add('active');
}

async function handleSearch() {
    const cityName = searchInput.value.trim();
    
    if (!cityName) return;

    try {
        loadingContainer.classList.add('active');
        userInfoContainer.classList.remove('active');
        
        // Fetch coordinates for the city - FIXED THIS URL
        const geoResponse = await fetch(
            `https://api.openweathermap.org/geo/1.0/direct?q=${cityName}&limit=1&appid=${API_KEY}`
        );
        
        if (!geoResponse.ok) {
            throw new Error('City not found');
        }
        
        const geoData = await geoResponse.json();
        
        if (geoData.length === 0) {
            throw new Error('No such city found');
        }
        
        const { lat, lon, name, country } = geoData[0];
        currentLocation = { lat, lon };
        
        // Save coordinates to localStorage
        localStorage.setItem('user-coordinates', JSON.stringify(currentLocation));
        
        // Fetch weather data
        await fetchWeatherInfo(currentLocation);
        
        // Clear search input
        searchInput.value = '';
        
    } catch (err) {
        loadingContainer.classList.remove('active');
        alert('Failed to find city. Please try again.');
        console.error(err);
    }
}

function requestLocationAccess() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userCoordinates = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude
                };
                
                currentLocation = userCoordinates;
                localStorage.setItem('user-coordinates', JSON.stringify(userCoordinates));
                fetchWeatherInfo(userCoordinates);
            },
            (err) => {
                alert('Location access denied. Please enable location services or search for a city manually.');
                console.error(err);
            }
        );
    } else {
        alert('Geolocation is not supported by your browser. Please search for a city manually.');
    }
}