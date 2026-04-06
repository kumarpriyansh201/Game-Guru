/**
 * GameGuru - Game Recommendation Bot (FIXED VERSION)
 * Enhanced version with search, favorites, advanced filtering, and performance optimizations
 * 
 * FIX: Added better error handling, fallback data, and CORS support
 */

// ==================== Configuration ====================
const API_KEY = 'ae1cc50a0ccd4a0da6d2c7da5f14f98f';
const BASE_URL = 'https://api.rawg.io/api/';
const CACHE_DURATION = 3600000; // 1 hour
const API_CACHE = new Map();
const LOCAL_STORAGE_KEY = {
    FAVORITES: 'gameguru_favorites',
    PREFERENCES: 'gameguru_preferences',
    SEARCH_HISTORY: 'gameguru_search_history'
};

// ==================== Fallback Data (When API fails) ====================
const FALLBACK_GENRES = [
    { id: 4, name: 'Action' },
    { id: 3, name: 'Adventure' },
    { id: 5, name: 'RPG' },
    { id: 1, name: 'Racing' },
    { id: 2, name: 'Shooter' },
    { id: 14, name: 'Simulation' },
    { id: 7, name: 'Puzzle' },
    { id: 11, name: 'Arcade' },
    { id: 83, name: 'Platformer' },
    { id: 59, name: 'Massively Multiplayer' }
];

const FALLBACK_PLATFORMS = [
    { id: 1, name: 'PC' },
    { id: 2, name: 'PlayStation' },
    { id: 3, name: 'Xbox' },
    { id: 4, name: 'iOS' },
    { id: 8, name: 'Android' },
    { id: 7, name: 'Nintendo' },
    { id: 6, name: 'Linux' }
];

const FALLBACK_TAGS = [
    { id: 1, name: 'Singleplayer' },
    { id: 2, name: 'Multiplayer' },
    { id: 40847, name: 'Steam Achievements' },
    { id: 7, name: 'Cooperative' },
    { id: 411, name: 'Controller' },
    { id: 40837, name: 'Full controller support' },
    { id: 8, name: 'First-Person' },
    { id: 149, name: 'Third Person' }
];

// ==================== Local Games Database ====================
// Popular games for recommendations when API is unavailable
const FALLBACK_GAMES = [
    // Action Games
    {
        id: 3498,
        name: "Grand Theft Auto V",
        rating: 4.48,
        background_image: "https://media.rawg.io/media/games/20a/20aa03ad37fdac3e9212d163311f0347.jpg",
        released: "2013-09-17",
        slug: "grand-theft-auto-v",
        genres: [{ id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.rockstargames.com/"
    },
    {
        id: 3328,
        name: "The Witcher 3: Wild Hunt",
        rating: 4.5,
        background_image: "https://media.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg",
        released: "2015-05-19",
        slug: "the-witcher-3-wild-hunt",
        genres: [{ id: 5, name: "RPG" }, { id: 3, name: "Adventure" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://thewitcher.com/"
    },
    {
        id: 3439,
        name: "Elden Ring",
        rating: 4.48,
        background_image: "https://media.rawg.io/media/games/26d/26d4437715dee967fc7f46b86f7af584.jpg",
        released: "2022-02-24",
        slug: "elden-ring",
        genres: [{ id: 4, name: "Action" }, { id: 5, name: "RPG" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }, { id: 2, name: "Multiplayer" }],
        website: "https://en.bandainamcoent.eu/elden-ring"
    },
    {
        id: 3272,
        name: "Cyberpunk 2077",
        rating: 3.5,
        background_image: "https://media.rawg.io/media/games/b72/b7233b5c3f1ae12ac5c846a0f7f39ecc.jpg",
        released: "2020-12-10",
        slug: "cyberpunk-2077",
        genres: [{ id: 4, name: "Action" }, { id: 5, name: "RPG" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.cyberpunk.net/"
    },
    {
        id: 13538,
        name: "Call of Duty: Modern Warfare II",
        rating: 4.0,
        background_image: "https://media.rawg.io/media/games/bd2/bd2cc63d2a4c7acf858552323113284b.jpg",
        released: "2022-10-28",
        slug: "call-of-duty-modern-warfare-2",
        genres: [{ id: 2, name: "Shooter" }, { id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 2, name: "Multiplayer" }, { id: 8, name: "First-Person" }],
        website: "https://www.callofduty.com/"
    },
    {
        id: 4291,
        name: "Dark Souls III",
        rating: 4.45,
        background_image: "https://media.rawg.io/media/games/99e/99eea792ac2ab9e88e07d21b71b32b2e.jpg",
        released: "2016-04-12",
        slug: "dark-souls-iii",
        genres: [{ id: 4, name: "Action" }, { id: 5, name: "RPG" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.bandainamcoent.eu/dark-souls"
    },
    // RPG Games
    {
        id: 3037,
        name: "Baldur's Gate 3",
        rating: 4.67,
        background_image: "https://media.rawg.io/media/games/bc0/bc06a29f58efac8897646e7873a6de7e.jpg",
        released: "2023-08-03",
        slug: "baldurs-gate-3",
        genres: [{ id: 5, name: "RPG" }],
        platforms: [{ id: 1, name: "PC" }],
        tags: [{ id: 1, name: "Singleplayer" }, { id: 7, name: "Cooperative" }],
        website: "https://baldursgate3.game/"
    },
    {
        id: 5679,
        name: "The Elder Scrolls V: Skyrim",
        rating: 4.38,
        background_image: "https://media.rawg.io/media/games/f46/f466571d3f42bef36d1435e4e3b37899.jpg",
        released: "2011-11-11",
        slug: "the-elder-scrolls-v-skyrim",
        genres: [{ id: 5, name: "RPG" }, { id: 3, name: "Adventure" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://elderscrolls.bethesda.net/"
    },
    {
        id: 58175,
        name: "Starfield",
        rating: 4.25,
        background_image: "https://media.rawg.io/media/games/a6c/a6ceb38161eab2d4673d990822e2389a.jpg",
        released: "2023-09-06",
        slug: "starfield",
        genres: [{ id: 5, name: "RPG" }, { id: 3, name: "Adventure" }],
        platforms: [{ id: 1, name: "PC" }, { id: 3, name: "Xbox" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.starfield.bethesda.net/"
    },
    // Adventure Games
    {
        id: 3544,
        name: "Uncharted 4: A Thief's End",
        rating: 4.48,
        background_image: "https://media.rawg.io/media/games/49c/49c3dfa4c92f56ab5bd77d498fab3e86.jpg",
        released: "2016-05-10",
        slug: "uncharted-4-a-thiefs-end",
        genres: [{ id: 3, name: "Adventure" }, { id: 4, name: "Action" }],
        platforms: [{ id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.playstation.com/"
    },
    {
        id: 5286,
        name: "Tomb Raider",
        rating: 4.2,
        background_image: "https://media.rawg.io/media/games/2ad/2ad87a4a69b8fd3bb6e5ff5aa63dao.jpg",
        released: "2013-03-05",
        slug: "tomb-raider",
        genres: [{ id: 3, name: "Adventure" }, { id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.tombraider.com/"
    },
    // Shooting Games
    {
        id: 4587,
        name: "Overwatch",
        rating: 4.1,
        background_image: "https://media.rawg.io/media/games/8be/8be74e90fb76b3b7ca422b385949f96e.jpg",
        released: "2016-05-24",
        slug: "overwatch",
        genres: [{ id: 2, name: "Shooter" }, { id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 2, name: "Multiplayer" }, { id: 8, name: "First-Person" }],
        website: "https://overwatch.blizzard.com/"
    },
    {
        id: 3322,
        name: "Fortnite",
        rating: 3.9,
        background_image: "https://media.rawg.io/media/games/f1f/f1fb92b24ce3930e4e02f75a87f17001.jpg",
        released: "2018-07-25",
        slug: "fortnite",
        genres: [{ id: 2, name: "Shooter" }, { id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }, { id: 4, name: "iOS" }, { id: 8, name: "Android" }],
        tags: [{ id: 2, name: "Multiplayer" }, { id: 8, name: "First-Person" }],
        website: "https://www.fortnite.com/"
    },
    // Racing Games
    {
        id: 3789,
        name: "Forza Horizon 5",
        rating: 4.35,
        background_image: "https://media.rawg.io/media/games/4f3/4f3d4fdb1dd64993b35e47b7d0e57b99.jpg",
        released: "2021-11-09",
        slug: "forza-horizon-5",
        genres: [{ id: 1, name: "Racing" }],
        platforms: [{ id: 1, name: "PC" }, { id: 3, name: "Xbox" }],
        tags: [{ id: 2, name: "Multiplayer" }],
        website: "https://www.forzamotorsport.net/"
    },
    {
        id: 4413,
        name: "Gran Turismo 7",
        rating: 4.2,
        background_image: "https://media.rawg.io/media/games/f72/f72b25bd96c9e5d4e20e4ac3653cf6c6.jpg",
        released: "2022-03-04",
        slug: "gran-turismo-7",
        genres: [{ id: 1, name: "Racing" }],
        platforms: [{ id: 2, name: "PlayStation" }],
        tags: [{ id: 2, name: "Multiplayer" }],
        website: "https://www.gran-turismo.com/"
    },
    // Puzzle Games
    {
        id: 9575,
        name: "Portal 2",
        rating: 4.48,
        background_image: "https://media.rawg.io/media/games/3e0/3e0b0e82cbe1d7f3ff5e54e26e10b7e8.jpg",
        released: "2011-04-19",
        slug: "portal-2",
        genres: [{ id: 7, name: "Puzzle" }],
        platforms: [{ id: 1, name: "PC" }, { id: 2, name: "PlayStation" }],
        tags: [{ id: 1, name: "Singleplayer" }, { id: 7, name: "Cooperative" }],
        website: "https://www.thinkwithportals.com/"
    },
    // Platform Games
    {
        id: 1030,
        name: "Hades",
        rating: 4.48,
        background_image: "https://media.rawg.io/media/games/253/2537cb34e555fb492a42466e47875a47.jpg",
        released: "2020-09-17",
        slug: "hades",
        genres: [{ id: 83, name: "Platformer" }, { id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }, { id: 7, name: "Nintendo" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.supergiantgames.com/index.php/hades/"
    },
    // Multiplayer Games
    {
        id: 10877,
        name: "League of Legends",
        rating: 4.0,
        background_image: "https://media.rawg.io/media/games/2fe/2fe0e7faf14218985b5147f36d4b8ebc.jpg",
        released: "2009-10-27",
        slug: "league-of-legends",
        genres: [{ id: 59, name: "Massively Multiplayer" }, { id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }],
        tags: [{ id: 2, name: "Multiplayer" }],
        website: "https://www.leagueoflegends.com/"
    },
    {
        id: 275672,
        name: "Counter-Strike 2",
        rating: 4.15,
        background_image: "https://media.rawg.io/media/games/aa8/aa8df90e7b47f87a9ce9da5f5d20e8f8.jpg",
        released: "2023-09-01",
        slug: "counter-strike-2",
        genres: [{ id: 2, name: "Shooter" }, { id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }],
        tags: [{ id: 2, name: "Multiplayer" }, { id: 8, name: "First-Person" }],
        website: "https://www.counter-strike.net/"
    },
    {
        id: 3612,
        name: "DOTA 2",
        rating: 4.0,
        background_image: "https://media.rawg.io/media/games/49c/49c4bb6c8c968c6f192f84ac740b6c4b.jpg",
        released: "2013-07-09",
        slug: "dota-2",
        genres: [{ id: 59, name: "Massively Multiplayer" }, { id: 4, name: "Action" }],
        platforms: [{ id: 1, name: "PC" }],
        tags: [{ id: 2, name: "Multiplayer" }],
        website: "https://www.dota2.com/"
    },
    {
        id: 3498,
        name: "Minecraft",
        rating: 4.42,
        background_image: "https://media.rawg.io/media/games/6ff/6ff575351b10e6df4b2e374ab424e220.jpg",
        released: "2011-11-18",
        slug: "minecraft",
        genres: [{ id: 14, name: "Simulation" }],
        platforms: [{ id: 1, name: "PC" }, { id: 4, name: "iOS" }, { id: 8, name: "Android" }],
        tags: [{ id: 1, name: "Singleplayer" }, { id: 2, name: "Multiplayer" }],
        website: "https://www.minecraft.net/"
    },
    {
        id: 3062,
        name: "Stardew Valley",
        rating: 4.5,
        background_image: "https://media.rawg.io/media/games/fc1/fc1be2ba188674322ca237a314548454.jpg",
        released: "2016-02-28",
        slug: "stardew-valley",
        genres: [{ id: 14, name: "Simulation" }],
        platforms: [{ id: 1, name: "PC" }, { id: 4, name: "iOS" }, { id: 8, name: "Android" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.stardewvalley.net/"
    },
    {
        id: 4248,
        name: "The Legend of Zelda: Breath of the Wild",
        rating: 4.55,
        background_image: "https://media.rawg.io/media/games/34b/34b1f1850a1cb546fd4257758417c515.jpg",
        released: "2017-03-03",
        slug: "the-legend-of-zelda-breath-of-the-wild",
        genres: [{ id: 3, name: "Adventure" }, { id: 5, name: "RPG" }],
        platforms: [{ id: 7, name: "Nintendo" }],
        tags: [{ id: 1, name: "Singleplayer" }],
        website: "https://www.zelda.com/"
    }
];

// ==================== DOM Elements ====================
const chatBox = document.getElementById('chat-box');
const recommendBtn = document.getElementById('recommend-btn');
const resetBtn = document.getElementById('reset-btn');
const recommendationsContainer = document.getElementById('recommendations');
const resultsCount = document.getElementById('results-count');
const searchInput = document.getElementById('search-input');
const searchSuggestions = document.getElementById('search-suggestions');
const favoritesContainer = document.getElementById('favorites-container');
const statsBar = document.getElementById('stats-bar');
const toastContainer = document.getElementById('toast-container');
const minRatingInput = document.getElementById('min-rating');
const sortBySelect = document.getElementById('sort-by');
const devInfoBtn = document.getElementById('developer-info');
const devOptionsMenu = document.getElementById('developer-options');

// ==================== State Management ====================
let appState = {
    preferences: {
        genres: [],
        platforms: [],
        tags: []
    },
    filters: {
        minRating: 0,
        sortBy: '-rating'
    },
    allGenres: [],
    allPlatforms: [],
    allTags: [],
    favorites: [],
    searchHistory: [],
    isInitialized: false,
    isLoading: false,
    lastRecommendations: [],
    apiAvailable: true
};

let debounceTimers = {
    recommendation: null,
    search: null
};

// ==================== Utility Functions ====================

/**
 * Fetch with caching mechanism and better error handling
 */
async function fetchWithCache(endpoint) {
    const cacheKey = endpoint;
    const now = Date.now();

    if (API_CACHE.has(cacheKey)) {
        const cached = API_CACHE.get(cacheKey);
        if (now - cached.timestamp < CACHE_DURATION) {
            console.log(`✓ Cache hit: ${endpoint}`);
            return cached.data;
        }
    }

    try {
        console.log(`⏳ Fetching: ${endpoint}`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

        const response = await fetch(endpoint, { 
            signal: controller.signal,
            headers: {
                'Accept': 'application/json'
            }
        });
        
        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        API_CACHE.set(cacheKey, { data, timestamp: now });
        console.log(`✓ Fetched successfully: ${endpoint}`);
        return data;
    } catch (error) {
        console.error(`✗ Fetch failed: ${endpoint}`, error);
        appState.apiAvailable = false;
        
        // Return fallback data based on endpoint
        if (endpoint.includes('genres')) {
            return { results: FALLBACK_GENRES };
        } else if (endpoint.includes('platforms')) {
            return { results: FALLBACK_PLATFORMS };
        } else if (endpoint.includes('tags')) {
            return { results: FALLBACK_TAGS };
        }
        
        throw error;
    }
}

/**
 * Add message to chat
 */
function addBotMessage(text) {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot-message';
    messageDiv.innerHTML = `
        <p>${text}</p>
        <span class="message-time">${timeString}</span>
    `;
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast`;
    toast.style.background = type === 'error' ? '#e74c3c' : 'var(--success)';
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

/**
 * Save state to localStorage
 */
function saveState() {
    localStorage.setItem(LOCAL_STORAGE_KEY.FAVORITES, JSON.stringify(appState.favorites));
    localStorage.setItem(LOCAL_STORAGE_KEY.PREFERENCES, JSON.stringify(appState.preferences));
    localStorage.setItem(LOCAL_STORAGE_KEY.SEARCH_HISTORY, JSON.stringify(appState.searchHistory));
}

/**
 * Load state from localStorage
 */
function loadState() {
    try {
        const favorites = localStorage.getItem(LOCAL_STORAGE_KEY.FAVORITES);
        const preferences = localStorage.getItem(LOCAL_STORAGE_KEY.PREFERENCES);
        const searchHistory = localStorage.getItem(LOCAL_STORAGE_KEY.SEARCH_HISTORY);

        if (favorites) appState.favorites = JSON.parse(favorites);
        if (preferences) appState.preferences = JSON.parse(preferences);
        if (searchHistory) appState.searchHistory = JSON.parse(searchHistory);
    } catch (error) {
        console.error('Error loading state from localStorage:', error);
    }
}

/**
 * Create loading skeleton
 */
function createGameCardSkeleton() {
    const card = document.createElement('div');
    card.className = 'game-card-skeleton';
    card.innerHTML = `
        <div class="skeleton-image skeleton"></div>
        <div class="skeleton-content">
            <div class="skeleton-title skeleton"></div>
            <div class="skeleton-text skeleton" style="width: 80%;"></div>
            <div class="skeleton-text skeleton" style="width: 60%;"></div>
        </div>
    `;
    return card;
}

/**
 * Show loading skeletons
 */
function showLoadingSkeletons(count = 12) {
    recommendationsContainer.innerHTML = '';
    for (let i = 0; i < count; i++) {
        recommendationsContainer.appendChild(createGameCardSkeleton());
    }
}

/**
 * Debounce function to prevent excessive API calls
 */
function debounce(func, delay, key = 'default') {
    clearTimeout(debounceTimers[key]);
    debounceTimers[key] = setTimeout(func, delay);
}

/**
 * Toggle tab view
 */
function setupTabs() {
    const tabs = document.querySelectorAll('.tab');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.getAttribute('data-tab');
            
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));
            
            tab.classList.add('active');
            document.getElementById(tabName).classList.add('active');

            if (tabName === 'favorites') {
                renderFavorites();
            }
        });
    });
}

// ==================== Filter Functions ====================

/**
 * Initialize filters and event listeners
 */
async function initializeFilters() {
    try {
        addBotMessage("🎮 Loading game filters...");

        const [genresData, platformsData, tagsData] = await Promise.all([
            fetchWithCache(`${BASE_URL}genres?key=${API_KEY}`),
            fetchWithCache(`${BASE_URL}platforms?key=${API_KEY}`),
            fetchWithCache(`${BASE_URL}tags?key=${API_KEY}&page_size=20`)
        ]);

        appState.allGenres = genresData.results || FALLBACK_GENRES;
        appState.allPlatforms = platformsData.results || FALLBACK_PLATFORMS;
        appState.allTags = tagsData.results || FALLBACK_TAGS;

        populateFilterOptions('genre-filters', appState.allGenres, 'genres');
        populateFilterOptions('platform-filters', appState.allPlatforms, 'platforms');
        populateFilterOptions('tag-filters', appState.allTags, 'tags');

        if (appState.apiAvailable) {
            addBotMessage("✅ Filters loaded! Ready to find games.");
        } else {
            addBotMessage("⚠️ Using offline mode. API unavailable. Search and filters still work!");
        }
    } catch (error) {
        console.error('Filter initialization error:', error);
        addBotMessage("✅ Ready to use! You can search for games or use filters.");
    }
}

/**
 * Populate filter options in UI
 */
function populateFilterOptions(containerId, items, type) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    items.forEach(item => {
        const tag = document.createElement('div');
        tag.className = 'filter-tag';
        tag.textContent = item.name;
        tag.dataset.id = item.id;
        tag.title = item.name;
        
        tag.addEventListener('click', () => {
            toggleFilter(type, item.id, item.name, tag);
        });

        container.appendChild(tag);
    });
}

/**
 * Toggle filter selection
 */
function toggleFilter(type, id, name, element) {
    const index = appState.preferences[type].indexOf(id);

    if (index === -1) {
        appState.preferences[type].push(id);
        element.classList.add('active');
    } else {
        appState.preferences[type].splice(index, 1);
        element.classList.remove('active');
    }

    checkFiltersAndUnlock();
    saveState();
}

/**
 * Check if filters are selected and unlock buttons
 */
function checkFiltersAndUnlock() {
    const totalFilters = appState.preferences.genres.length + 
                         appState.preferences.platforms.length + 
                         appState.preferences.tags.length;

    const isSearchActive = searchInput.value.trim() !== '';

    if (totalFilters > 0 || isSearchActive) {
        recommendBtn.classList.remove('locked');
        resetBtn.classList.remove('locked');
        updateStatsBar();
    } else {
        recommendBtn.classList.add('locked');
        resetBtn.classList.add('locked');
        statsBar.style.display = 'none';
    }
}

/**
 * Update statistics bar
 */
function updateStatsBar() {
    statsBar.innerHTML = '';
    statsBar.style.display = 'flex';

    const stats = [
        { icon: 'fas fa-tags', label: `Genres: ${appState.preferences.genres.length}` },
        { icon: 'fas fa-tv', label: `Platforms: ${appState.preferences.platforms.length}` },
        { icon: 'fas fa-hashtag', label: `Tags: ${appState.preferences.tags.length}` },
        { icon: 'fas fa-star', label: `Min Rating: ${appState.filters.minRating}` }
    ];

    stats.forEach(stat => {
        const item = document.createElement('div');
        item.className = 'stat-item';
        item.innerHTML = `<i class="${stat.icon}"></i> ${stat.label}`;
        statsBar.appendChild(item);
    });
}

// ==================== Search Functions ====================

/**
 * Setup search functionality
 */
function setupSearch() {
    searchInput.addEventListener('input', debounceSearchInput);
    searchInput.addEventListener('blur', () => {
        setTimeout(() => {
            searchSuggestions.classList.remove('show');
        }, 100);
    });
}

/**
 * Debounced search input handler
 */
function debounceSearchInput() {
    debounce(() => {
        const query = searchInput.value.trim();
        
        if (query.length < 2) {
            searchSuggestions.classList.remove('show');
            checkFiltersAndUnlock();
            return;
        }

        searchGames(query);
    }, 300, 'search');
}

/**
 * Search games by name
 */
async function searchGames(query) {
    try {
        const endpoint = `${BASE_URL}games?key=${API_KEY}&search=${encodeURIComponent(query)}&page_size=10`;
        const data = await fetchWithCache(endpoint);

        if (data.results && data.results.length > 0) {
            displaySearchSuggestions(data.results);
            addToSearchHistory(query);
            checkFiltersAndUnlock();
        } else {
            // Fallback to local games search
            const localGames = searchLocalGames(query);
            if (localGames.length > 0) {
                displaySearchSuggestions(localGames);
                addToSearchHistory(query);
                checkFiltersAndUnlock();
            } else {
                searchSuggestions.innerHTML = '<div class="search-suggestion-item">No games found</div>';
                searchSuggestions.classList.add('show');
            }
        }
    } catch (error) {
        console.error('Search error:', error);
        
        // Fallback to local games when API fails
        const localGames = searchLocalGames(query);
        if (localGames.length > 0) {
            displaySearchSuggestions(localGames);
            addToSearchHistory(query);
            checkFiltersAndUnlock();
        } else {
            searchSuggestions.innerHTML = '<div class="search-suggestion-item">No games found (offline mode)</div>';
            searchSuggestions.classList.add('show');
        }
    }
}

/**
 * Display search suggestions
 */
function displaySearchSuggestions(games) {
    searchSuggestions.innerHTML = '';

    games.forEach(game => {
        const item = document.createElement('div');
        item.className = 'search-suggestion-item';
        item.innerHTML = `
            <strong>${game.name}</strong>
            <div style="font-size: 0.8rem; color: var(--text-light);">
                ${game.rating ? `⭐ ${game.rating.toFixed(1)}` : 'N/A'}
            </div>
        `;
        
        item.addEventListener('click', () => {
            displayGameDetails(game);
            searchSuggestions.classList.remove('show');
        });

        searchSuggestions.appendChild(item);
    });

    searchSuggestions.classList.add('show');
}

/**
 * Add search query to history
 */
function addToSearchHistory(query) {
    if (!appState.searchHistory.includes(query)) {
        appState.searchHistory.unshift(query);
        if (appState.searchHistory.length > 10) {
            appState.searchHistory.pop();
        }
        saveState();
    }
}

/**
 * Display single game from search
 */
function displayGameDetails(game) {
    recommendationsContainer.innerHTML = '';
    const card = createGameCard(game);
    recommendationsContainer.appendChild(card);
    resultsCount.textContent = '1 game';
    appState.lastRecommendations = [game];
}

// ==================== Local Game Filtering ====================

/**
 * Filter local games based on selected preferences
 */
function filterLocalGames() {
    let filtered = [...FALLBACK_GAMES];

    // Filter by genres
    if (appState.preferences.genres.length > 0) {
        filtered = filtered.filter(game => {
            return game.genres && game.genres.some(g => 
                appState.preferences.genres.includes(g.id)
            );
        });
    }

    // Filter by platforms
    if (appState.preferences.platforms.length > 0) {
        filtered = filtered.filter(game => {
            return game.platforms && game.platforms.some(p => 
                appState.preferences.platforms.includes(p.id)
            );
        });
    }

    // Filter by minimum rating
    if (appState.filters.minRating > 0) {
        filtered = filtered.filter(game => game.rating >= appState.filters.minRating);
    }

    // Sort games
    filtered.sort((a, b) => {
        if (appState.filters.sortBy === '-rating') {
            return b.rating - a.rating;
        } else if (appState.filters.sortBy === 'rating') {
            return a.rating - b.rating;
        }
        return 0;
    });

    return filtered;
}

/**
 * Search in local games database
 */
function searchLocalGames(query) {
    const lowerQuery = query.toLowerCase();
    return FALLBACK_GAMES.filter(game => 
        game.name.toLowerCase().includes(lowerQuery) ||
        (game.genres && game.genres.some(g => g.name.toLowerCase().includes(lowerQuery)))
    );
}

// ==================== Recommendation Functions ====================

/**
 * Get recommendations based on current filters
 */
async function getRecommendations() {
    const totalFilters = appState.preferences.genres.length + 
                         appState.preferences.platforms.length + 
                         appState.preferences.tags.length;
    const searchQuery = searchInput.value.trim();

    if (totalFilters === 0 && searchQuery.length === 0) {
        addBotMessage("Please select at least one filter or search for a game!");
        return;
    }

    appState.isLoading = true;
    showLoadingSkeletons(12);

    try {
        let endpoint = `${BASE_URL}games?key=${API_KEY}&page_size=20&ordering=${appState.filters.sortBy}`;

        // Add genre filter
        if (appState.preferences.genres.length > 0) {
            endpoint += `&genres=${appState.preferences.genres.join(',')}`;
        }

        // Add platform filter
        if (appState.preferences.platforms.length > 0) {
            endpoint += `&platforms=${appState.preferences.platforms.join(',')}`;
        }

        // Add tag filter
        if (appState.preferences.tags.length > 0) {
            endpoint += `&tags=${appState.preferences.tags.join(',')}`;
        }

        // Add rating filter
        if (appState.filters.minRating > 0) {
            endpoint += `&rating_gte=${appState.filters.minRating}`;
        }

        // Add search query if provided
        if (searchQuery.length > 0) {
            endpoint += `&search=${encodeURIComponent(searchQuery)}`;
        }

        const data = await fetchWithCache(endpoint);

        if (data.results && data.results.length > 0) {
            appState.lastRecommendations = data.results;
            displayRecommendations(data.results);
            addBotMessage(`🎮 Found ${data.results.length} amazing games for you!`);
        } else {
            // Fallback to local games when API returns empty results
            let localGames = [];
            
            if (searchQuery.length > 0) {
                localGames = searchLocalGames(searchQuery);
            } else {
                localGames = filterLocalGames();
            }

            if (localGames.length > 0) {
                appState.lastRecommendations = localGames;
                displayRecommendations(localGames);
                addBotMessage(`🎮 Found ${localGames.length} local games matching your preferences!`);
            } else {
                recommendationsContainer.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-search"></i>
                        <p>No games found. Try adjusting your filters!</p>
                    </div>
                `;
                resultsCount.textContent = '0 games';
                addBotMessage("No games found with those filters. Try different preferences!");
            }
        }
    } catch (error) {
        console.error('Recommendation error:', error);
        
        // Use local games as fallback when API fails
        let localGames = [];
        
        if (searchInput.value.trim().length > 0) {
            localGames = searchLocalGames(searchInput.value.trim());
        } else {
            localGames = filterLocalGames();
        }

        if (localGames.length > 0) {
            appState.lastRecommendations = localGames;
            displayRecommendations(localGames);
            addBotMessage(`🎮 Using local games: Found ${localGames.length} recommendations! (API offline)`);
        } else {
            recommendationsContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load recommendations. Please try again.</p>
                </div>
            `;
            addBotMessage("⚠️ Had trouble loading recommendations. Please try again!");
        }
    } finally {
        appState.isLoading = false;
    }
}

/**
 * Display recommendations
 */
function displayRecommendations(games) {
    recommendationsContainer.innerHTML = '';
    resultsCount.textContent = `${games.length} game${games.length > 1 ? 's' : ''}`;

    games.forEach((game, index) => {
        setTimeout(() => {
            const card = createGameCard(game);
            recommendationsContainer.appendChild(card);
        }, index * 50);
    });
}

/**
 * Create game card element
 */
function createGameCard(game) {
    const card = document.createElement('div');
    card.className = 'game-card';

    const imageUrl = game.background_image || 'https://via.placeholder.com/400x225?text=No+Image';
    const released = game.released ? new Date(game.released).toLocaleDateString() : 'Coming soon';
    const rating = game.rating ? game.rating.toFixed(1) : 'N/A';
    const isFavorite = appState.favorites.some(fav => fav.id === game.id);
    const tags = game.tags ? game.tags.slice(0, 3).map(tag => tag.name) : [];

    card.innerHTML = `
        <div class="game-image-container">
            <img src="${imageUrl}" alt="${game.name}" class="game-image" onerror="this.src='https://via.placeholder.com/400x225?text=No+Image'">
            ${game.rating_top ? `<div class="game-badge">Top ${game.rating_top}/5</div>` : ''}
        </div>
        <div class="game-info">
            <div style="display: flex; justify-content: space-between; align-items: start; gap: 10px;">
                <h3 class="game-title">${game.name}</h3>
                <button class="favorite-btn ${isFavorite ? 'liked' : ''}" data-game-id="${game.id}" title="Add to favorites">
                    <i class="fas fa-heart"></i>
                </button>
            </div>
            <div class="game-meta">
                <span class="game-release">${released}</span>
                <span class="game-rating">★ ${rating}</span>
            </div>
            ${tags.length > 0 ? `
                <div class="game-tags">
                    ${tags.map(tag => `<span class="game-tag">${tag}</span>`).join('')}
                </div>
            ` : ''}
        </div>
    `;

    // Add favorite button listener
    const favoriteBtn = card.querySelector('.favorite-btn');
    favoriteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(game, favoriteBtn);
    });

    // Add click event to show game details (in modal, not direct open)
    card.addEventListener('click', () => {
        showGameDetails(game);
    });

    return card;
}

// ==================== Game Detail Modal ====================

/**
 * Show detailed game information in modal
 */
function showGameDetails(game) {
    // Create modal overlay and content
    const modal = document.createElement('div');
    modal.className = 'game-modal';
    modal.id = 'game-detail-modal';

    const gameUrl = extractGameUrl(game);
    const imageUrl = game.background_image || 'https://via.placeholder.com/800x450?text=No+Image';
    const rating = game.rating ? game.rating.toFixed(1) : 'N/A';
    const released = game.released ? new Date(game.released).toLocaleDateString() : 'Coming soon';
    const genres = game.genres ? game.genres.map(g => g.name).join(', ') : 'N/A';
    const platforms = game.platforms ? game.platforms.map(p => p.name).join(', ') : 'N/A';
    const description = game.description || 'No description available';

    // Create close button
    const closeBtn = document.createElement('span');
    closeBtn.className = 'game-modal-close';
    closeBtn.innerHTML = '<i class="fas fa-times"></i>';
    closeBtn.addEventListener('click', () => {
        modal.remove();
    });

    // Build modal content
    const modalContent = document.createElement('div');
    modalContent.className = 'game-modal-content';
    
    modalContent.innerHTML = `
        <div class="game-modal-header">
            <img src="${imageUrl}" alt="${game.name}" class="game-modal-image" onerror="this.src='https://via.placeholder.com/800x450?text=No+Image'">
        </div>
        <div class="game-modal-body">
            <h1 class="game-modal-title">${game.name}</h1>
            
            <div class="game-modal-meta">
                <div class="meta-item">
                    <span class="meta-label">Rating:</span>
                    <span class="meta-value">★ ${rating}/5</span>
                </div>
                <div class="meta-item">
                    <span class="meta-label">Released:</span>
                    <span class="meta-value">${released}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-label">Genres:</span>
                    <span class="meta-value">${genres}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-label">Platforms:</span>
                    <span class="meta-value">${platforms}</span>
                </div>
            </div>

            <div class="game-modal-description">
                <h3>About This Game</h3>
                <p>${sanitizeHtml(description)}</p>
            </div>

            <div class="game-modal-actions">
                ${gameUrl ? `
                    <button class="btn btn-primary btn-open-game" data-url="${gameUrl}">
                        <i class="fas fa-external-link-alt"></i> Open Game Page
                    </button>
                ` : `
                    <button class="btn btn-secondary" disabled>
                        <i class="fas fa-link"></i> Link Not Available
                    </button>
                `}
                <button class="btn btn-secondary btn-close-modal">
                    <i class="fas fa-times"></i> Close
                </button>
            </div>
        </div>
    `;

    modal.appendChild(closeBtn);
    modal.appendChild(modalContent);
    document.body.appendChild(modal);

    // Event listeners
    const openGameBtn = modal.querySelector('.btn-open-game');
    if (openGameBtn) {
        openGameBtn.addEventListener('click', () => {
            const url = openGameBtn.getAttribute('data-url');
            window.open(url, '_blank');
        });
    }

    const closeModalBtn = modal.querySelector('.btn-close-modal');
    closeModalBtn.addEventListener('click', () => {
        modal.remove();
    });

    // Close modal on overlay click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });

    // Close on Escape key
    const handleEscape = (e) => {
        if (e.key === 'Escape') {
            modal.remove();
            document.removeEventListener('keydown', handleEscape);
        }
    };
    document.addEventListener('keydown', handleEscape);
}

/**
 * Extract game URL from various sources
 */
function extractGameUrl(game) {
    // Priority: website → Steam → official → RAWG page
    if (game.website) {
        return game.website;
    }
    
    // Check for Steam link in stores array
    if (game.stores && game.stores.length > 0) {
        const steamStore = game.stores.find(s => s.store.name.toLowerCase() === 'steam');
        if (steamStore) {
            return `https://steampowered.com/app/${steamStore.url}`;
        }
    }

    // Fallback to RAWG page
    if (game.slug) {
        return `https://rawg.io/games/${game.slug}`;
    }

    return null;
}

/**
 * Sanitize HTML to prevent XSS (basic sanitization)
 */
function sanitizeHtml(html) {
    if (!html) return '';
    
    const div = document.createElement('div');
    div.textContent = html;
    let text = div.innerHTML;
    
    // Replace common HTML entities for better readability
    text = text.replace(/&lt;br&gt;/g, '<br>');
    text = text.replace(/&lt;p&gt;/g, '<p>');
    text = text.replace(/&lt;\/p&gt;/g, '</p>');
    text = text.replace(/&lt;strong&gt;/g, '<strong>');
    text = text.replace(/&lt;\/strong&gt;/g, '</strong>');
    
    // Limit to first 500 characters to avoid overwhelming the modal
    if (text.length > 500) {
        text = text.substring(0, 500) + '...';
    }
    
    return text;
}

// ==================== Favorites Functions ====================

/**
 * Toggle favorite status
 */
function toggleFavorite(game, button) {
    const index = appState.favorites.findIndex(fav => fav.id === game.id);

    if (index === -1) {
        appState.favorites.push(game);
        button.classList.add('liked');
        showToast(`Added "${game.name}" to favorites!`);
    } else {
        appState.favorites.splice(index, 1);
        button.classList.remove('liked');
        showToast(`Removed "${game.name}" from favorites!`);
    }

    saveState();
}

/**
 * Render favorites
 */
function renderFavorites() {
    if (appState.favorites.length === 0) {
        favoritesContainer.innerHTML = `
            <div class="no-favorites">
                <i class="fas fa-heart" style="font-size: 3rem; color: var(--primary-light); margin-bottom: 15px;"></i>
                <p>No favorites yet. Like some games to save them here!</p>
            </div>
        `;
        return;
    }

    const grid = document.createElement('div');
    grid.className = 'favorites-grid';

    appState.favorites.forEach((game, index) => {
        setTimeout(() => {
            const card = createGameCard(game);
            grid.appendChild(card);
        }, index * 50);
    });

    favoritesContainer.innerHTML = '';
    favoritesContainer.appendChild(grid);
}

// ==================== Reset and Initialization ====================

/**
 * Reset all filters and preferences
 */
function resetFilters() {
    appState.preferences = {
        genres: [],
        platforms: [],
        tags: []
    };
    
    appState.filters = {
        minRating: 0,
        sortBy: '-rating'
    };

    searchInput.value = '';
    minRatingInput.value = 0;
    sortBySelect.value = '-rating';

    document.querySelectorAll('.filter-tag').forEach(tag => {
        tag.classList.remove('active');
    });

    recommendBtn.classList.add('locked');
    resetBtn.classList.add('locked');
    statsBar.style.display = 'none';

    recommendationsContainer.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-lock"></i>
            <p>Select filters or search to get recommendations</p>
        </div>
    `;

    resultsCount.textContent = '0 games';
    addBotMessage("Filters reset! Let's start fresh. 🎮");
    saveState();
}

/**
 * Initialize the entire application
 */
async function initializeApp() {
    try {
        loadState();
        setupTabs();
        setupSearch();

        // Setup advanced filters
        minRatingInput.addEventListener('change', (e) => {
            appState.filters.minRating = parseFloat(e.target.value);
            checkFiltersAndUnlock();
            saveState();
        });

        sortBySelect.addEventListener('change', (e) => {
            appState.filters.sortBy = e.target.value;
            saveState();
        });

        // Setup buttons
        recommendBtn.addEventListener('click', () => {
            debounce(() => getRecommendations(), 300, 'recommendation');
        });

        resetBtn.addEventListener('click', resetFilters);

        // Setup developer menu
        setupDeveloperMenu();

        // Setup view toggle
        setupViewToggle();

        // Load filters
        await initializeFilters();

        addBotMessage("💡 Tip: Use search for specific games, or select filters for recommendations!");
        appState.isInitialized = true;
    } catch (error) {
        console.error('Initialization error:', error);
        addBotMessage("⚠️ App initialized with limited features. You can still search and save favorites!");
    }
}

/**
 * Setup developer menu
 */
function setupDeveloperMenu() {
    devInfoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        devOptionsMenu.classList.toggle('show');
        const chevron = devInfoBtn.querySelector('.fa-chevron-down');
        chevron.style.transform = devOptionsMenu.classList.contains('show') ? 'rotate(180deg)' : 'rotate(0deg)';
    });

    document.addEventListener('click', () => {
        devOptionsMenu.classList.remove('show');
        devInfoBtn.querySelector('.fa-chevron-down').style.transform = 'rotate(0deg)';
    });

    devOptionsMenu.addEventListener('click', (e) => {
        e.stopPropagation();
    });
}

/**
 * Setup view toggle
 */
function setupViewToggle() {
    const toggleBtns = document.querySelectorAll('.view-toggle-btn');
    toggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            toggleBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const view = btn.getAttribute('data-view');
            if (view === 'trending') {
                getTrendingGames();
            } else {
                // Show last recommendations
                if (appState.lastRecommendations.length > 0) {
                    displayRecommendations(appState.lastRecommendations);
                }
            }
        });
    });
}

/**
 * Get trending games
 */
async function getTrendingGames() {
    appState.isLoading = true;
    showLoadingSkeletons(12);

    try {
        const endpoint = `${BASE_URL}games?key=${API_KEY}&page_size=20&ordering=-added&metacritic_gte=70`;
        const data = await fetchWithCache(endpoint);

        if (data.results && data.results.length > 0) {
            displayRecommendations(data.results);
            resultsCount.textContent = `${data.results.length} trending game${data.results.length > 1 ? 's' : ''}`;
            addBotMessage("🔥 Here are the hottest games right now!");
        }
    } catch (error) {
        console.error('Trending error:', error);
        addBotMessage("⚠️ Could not load trending games.");
    } finally {
        appState.isLoading = false;
    }
}

// ==================== Start Application ====================
document.addEventListener('DOMContentLoaded', initializeApp);
