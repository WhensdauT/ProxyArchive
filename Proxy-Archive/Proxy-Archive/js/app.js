

// ==========================================
// PROXY ARCHIVE — MAIN APPLICATION
// ==========================================

const DATA_PATH = 'data/characters.json';
const UPCOMING_PATH = 'data/upcoming.json';

let characters = [];
let upcomingBanners = [];

let currentSearch = '';
let currentFilter = 'all';
let currentSort = 'newest';


// ==========================================
// DOM ELEMENTS
// ==========================================

const elements = {
    characterContainer: document.getElementById('banner-container'),
    upcomingContainer: document.getElementById('upcoming-container'),
    searchInput: document.getElementById('search-input'),
    filterSelect: document.getElementById('filter-select'),
    sortSelect: document.getElementById('sort-select'),
    agentCount: document.getElementById('agent-count'),
    bannerCount: document.getElementById('banner-count'),
    emptyMessage: document.getElementById('empty-message')
};


// ==========================================
// DATE HELPERS
// ==========================================

function parseDate(dateString) {
    if (!dateString) return null;

    const date = new Date(`${dateString}T00:00:00`);

    return Number.isNaN(date.getTime()) ? null : date;
}

function getLatestBanner(character) {
    if (!Array.isArray(character.banners) || !character.banners.length) {
        return null;
    }

    return [...character.banners].sort((a, b) => {
        return new Date(b.date) - new Date(a.date);
    })[0];
}

function getDaysSince(dateString) {
    const date = parseDate(dateString);

    if (!date) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Math.max(
        0,
        Math.floor((today - date) / 86400000)
    );
}

function formatDate(dateString) {
    const date = parseDate(dateString);

    if (!date) return 'Дата неизвестна';

    return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}


// ==========================================
// STATISTICS
// ==========================================

function updateStatistics() {
    if (elements.agentCount) {
        elements.agentCount.textContent = characters.length;
    }

    if (elements.bannerCount) {
        const total = characters.reduce((sum, character) => {
            return sum + (
                Array.isArray(character.banners)
                    ? character.banners.length
                    : 0
            );
        }, 0);

        elements.bannerCount.textContent = total;
    }
}


// ==========================================
// CHARACTER FILTERING
// ==========================================

function getFilteredCharacters() {
    let result = [...characters];

    // Поиск
    if (currentSearch) {
        const query = currentSearch.toLowerCase();

        result = result.filter(character => {
            return [
                character.name,
                character.faction,
                character.attribute,
                character.specialty
            ].some(value =>
                String(value || '').toLowerCase().includes(query)
            );
        });
    }

    // Фильтр по истории баннеров
    if (currentFilter !== 'all') {
        result = result.filter(character => {
            const banners = character.banners || [];

            if (currentFilter === 'debut') {
                return banners.length === 1;
            }

            if (currentFilter === 'rerun') {
                return banners.length > 1;
            }

            return true;
        });
    }

    // Сортировка
    if (currentSort === 'name') {
        result.sort((a, b) =>
            a.name.localeCompare(b.name, 'ru')
        );
    }

    else if (currentSort === 'days') {
        result.sort((a, b) => {
            const dateA = getLatestBanner(a)?.date;
            const dateB = getLatestBanner(b)?.date;

            return (
                (getDaysSince(dateB) ?? -1) -
                (getDaysSince(dateA) ?? -1)
            );
        });
    }

    else if (currentSort === 'newest') {
        result.sort((a, b) => {
            const dateA = parseDate(getLatestBanner(a)?.date)?.getTime() ?? 0;
            const dateB = parseDate(getLatestBanner(b)?.date)?.getTime() ?? 0;

            return dateB - dateA;
        });
    }

    return result;
}


// ==========================================
// CHARACTER CARDS
// ==========================================

function createCharacterCard(character) {
    const latestBanner = getLatestBanner(character);

    const card = document.createElement('article');
    card.className = 'character-card';

    const image = document.createElement('img');
    image.className = 'character-image';
    image.src = character.image || '';
    image.alt = character.name || 'Агент';
    image.loading = 'lazy';

    image.onerror = () => {
        image.style.visibility = 'hidden';
        image.style.height = '0';
    };

    const content = document.createElement('div');
    content.className = 'character-content';

    const name = document.createElement('h3');
    name.className = 'character-name';
    name.textContent = character.name || 'Неизвестный агент';

    const meta = document.createElement('div');
    meta.className = 'character-meta';

    const rank = document.createElement('span');
    rank.textContent = character.rank
        ? `${character.rank}-ранг`
        : 'Ранг неизвестен';

    const type = document.createElement('span');
    type.className = 'character-badge';

    if (latestBanner) {
        type.textContent = latestBanner.type === 'debut'
            ? 'ДЕБЮТ'
            : 'РЕРАН';
    } else {
        type.textContent = 'НЕТ ДАННЫХ';
    }

    meta.append(rank, type);

    const days = document.createElement('div');
    days.className = 'character-days';

    const daysCount = latestBanner
        ? getDaysSince(latestBanner.date)
        : null;

    days.textContent = daysCount !== null
        ? `${daysCount} дней с последнего баннера`
        : 'Дата последнего баннера неизвестна';

    const details = document.createElement('div');
    details.className = 'character-meta';

    details.textContent = [
        character.attribute,
        character.specialty
    ].filter(Boolean).join(' • ');

    content.append(name, meta, details, days);
    card.append(image, content);

    return card;
}


// ==========================================
// RENDER ARCHIVE
// ==========================================

function renderCharacters() {
    const container = elements.characterContainer;

    if (!container) return;

    container.innerHTML = '';

    const filtered = getFilteredCharacters();

    if (elements.emptyMessage) {
        elements.emptyMessage.hidden = filtered.length !== 0;
    }

    if (filtered.length === 0) {
        const message = document.createElement('div');
        message.className = 'loading-message';

        message.textContent = characters.length === 0
            ? 'Архив пока пуст. Скоро здесь появятся агенты.'
            : 'По вашему запросу ничего не найдено.';

        container.appendChild(message);
        return;
    }

    filtered.forEach(character => {
        container.appendChild(createCharacterCard(character));
    });
}


// ==========================================
// UPCOMING BANNERS
// ==========================================

function renderUpcoming() {
    const container = elements.upcomingContainer;

    if (!container) return;

    container.innerHTML = '';

    if (upcomingBanners.length === 0) {
        const message = document.createElement('div');
        message.className = 'loading-message';
        message.textContent = 'Информация о будущих баннерах пока отсутствует.';

        container.appendChild(message);
        return;
    }

    upcomingBanners.forEach(banner => {
        const card = document.createElement('article');
        card.className = 'character-card';

        const image = document.createElement('img');
        image.className = 'character-image';
        image.src = banner.image || '';
        image.alt = banner.name || 'Предстоящий баннер';
        image.loading = 'lazy';

        image.onerror = () => {
            image.style.visibility = 'hidden';
            image.style.height = '0';
        };

        const content = document.createElement('div');
        content.className = 'character-content';

        const name = document.createElement('h3');
        name.className = 'character-name';
        name.textContent = banner.name || 'Неизвестный агент';

        const meta = document.createElement('div');
        meta.className = 'character-meta';
        meta.textContent = `Версия: ${banner.version || '—'}`;

        const date = document.createElement('div');
        date.className = 'character-days';
        date.textContent = banner.date
            ? `Дата: ${formatDate(banner.date)}`
            : 'Дата пока неизвестна';

        content.append(name, meta, date);
        card.append(image, content);

        container.appendChild(card);
    });
}


// ==========================================
// EVENT LISTENERS
// ==========================================

if (elements.searchInput) {
    elements.searchInput.addEventListener('input', event => {
        currentSearch = event.target.value.trim();
        renderCharacters();
    });
}

if (elements.filterSelect) {
    elements.filterSelect.addEventListener('change', event => {
        currentFilter = event.target.value;
        renderCharacters();
    });
}

if (elements.sortSelect) {
    elements.sortSelect.addEventListener('change', event => {
        currentSort = event.target.value;
        renderCharacters();
    });
}


// ==========================================
// LOAD DATA
// ==========================================

async function loadData() {
    try {
        const [charactersResponse, upcomingResponse] = await Promise.all([
            fetch(DATA_PATH),
            fetch(UPCOMING_PATH)
        ]);

        if (!charactersResponse.ok) {
            throw new Error(
                `characters.json: HTTP ${charactersResponse.status}`
            );
        }

        if (!upcomingResponse.ok) {
            throw new Error(
                `upcoming.json: HTTP ${upcomingResponse.status}`
            );
        }

        const charactersData = await charactersResponse.json();
        const upcomingData = await upcomingResponse.json();

        if (!Array.isArray(charactersData)) {
            throw new Error('characters.json должен содержать массив');
        }

        if (!Array.isArray(upcomingData)) {
            throw new Error('upcoming.json должен содержать массив');
        }

        characters = charactersData;
        upcomingBanners = upcomingData;

        updateStatistics();
        renderCharacters();
        renderUpcoming();

        console.log('Proxy Archive: данные успешно загружены.');
        console.log(`Агентов: ${characters.length}`);
        console.log(`Предстоящих баннеров: ${upcomingBanners.length}`);

    } catch (error) {
        console.error('Proxy Archive:', error);

        if (elements.characterContainer) {
            elements.characterContainer.innerHTML = '';

            const message = document.createElement('div');
            message.className = 'loading-message';
            message.textContent = `Ошибка загрузки данных: ${error.message}`;

            elements.characterContainer.appendChild(message);
        }

        if (elements.upcomingContainer) {
            elements.upcomingContainer.innerHTML =
                '<div class="loading-message">Не удалось загрузить данные.</div>';
        }
    }
}


// ==========================================
// START APPLICATION
// ==========================================

loadData();
