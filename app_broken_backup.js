/**
 * GameGuru - Game Recommendation Bot
 * Enhanced version with search, favorites, advanced filtering, and performance optimizations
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
    lastRecommendations: []
};

let debounceTimers = {
    recommendation: null,
    search: null
};

// ==================== Utility Functions ====================

/**
 * Fetch with caching mechanism to reduce API calls
 */
async function fetchWithCache(endpoint) {
    const cacheKey = endpoint;
    const now = Date.now();

    if (API_CACHE.has(cacheKey)) {
        const cached = API_CACHE.get(cacheKey);
        if (now - cached.timestamp < CACHE_DURATION) {
            console.log(`Cache hit: ${endpoint}`);
            return cached.data;
        }
    }

    try {
        const response = await fetch(endpoint);
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        const data = await response.json();
        API_CACHE.set(cacheKey, { data, timestamp: now });
        return data;
    } catch (error) {
        console.error(`Fetch error: ${endpoint}`, error);
        showToast(`Failed to fetch data: ${error.message}`, 'error');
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
        addBotMessage("🎮 Loading filters...");

        const [genresData, platformsData, tagsData] = await Promise.all([
            fetchWithCache(`${BASE_URL}genres?key=${API_KEY}`),
            fetchWithCache(`${BASE_URL}platforms?key=${API_KEY}`),
            fetchWithCache(`${BASE_URL}tags?key=${API_KEY}&page_size=20`)
        ]);

        appState.allGenres = genresData.results || [];
        appState.allPlatforms = platformsData.results || [];
        appState.allTags = tagsData.results || [];

        populateFilterOptions('genre-filters', appState.allGenres, 'genres');
        populateFilterOptions('platform-filters', appState.allPlatforms, 'platforms');
        populateFilterOptions('tag-filters', appState.allTags, 'tags');

        addBotMessage("✅ Ready to find games! Use filters, search, or get recommendations.");
    } catch (error) {
        console.error('Filter initialization error:', error);
        addBotMessage("⚠️ Some filters may not be available. You can still search for games.");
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
            searchSuggestions.innerHTML = '<div class="search-suggestion-item">No games found</div>';
            searchSuggestions.classList.add('show');
        }
    } catch (error) {
        console.error('Search error:', error);
        searchSuggestions.innerHTML = '<div class="search-suggestion-item">Search failed</div>';
        searchSuggestions.classList.add('show');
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
            recommendationsContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <p>No games found. Try adjusting your filters!</p>
                </div>
            `;
            resultsCount.textContent = '0 games';
            addBotMessage("No games found with those filters. Try different preferences!");
        }
    } catch (error) {
        console.error('Recommendation error:', error);
        recommendationsContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Failed to load recommendations. Please try again.</p>
            </div>
        `;
        addBotMessage("⚠️ Had trouble loading recommendations. Please try again!");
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

    // Add click event to open game details
    card.addEventListener('click', () => {
        window.open(game.website || `https://rawg.io/games/${game.slug}`, '_blank');
    });

    return card;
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
        addBotMessage("⚠️ Error initializing. Please refresh the page.");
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
