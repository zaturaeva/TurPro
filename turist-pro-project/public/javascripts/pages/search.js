const filterForm = document.getElementById('route-filters');
const routesContainer = document.getElementById('routes-list');
const resultsCount = document.getElementById('results-count');
const searchError = document.getElementById('search-error');
const filterToggle = document.getElementById('toggle-filters');
const filterOptions = document.getElementById('filter-options');

// Загрузка регионов из API
async function loadSearchRegions() {
    const select = document.getElementById('region-filter');

    try {
        const result = await apiRequest('/regions');

        result.data.forEach(region => {
            const option = document.createElement('option');
            option.value = region.id;
            option.textContent = region.name;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Не удалось загрузить регионы:', error);
    }
}

// Заполнение фильтров из адресной строки
function fillFiltersFromURL() {
    const params = new URLSearchParams(window.location.search);

    for (const [key, value] of params.entries()) {
        const field = filterForm.elements.namedItem(key);

        if (field) {
            field.value = value;
        }
    }
}

// Экранирование HTML
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

// Предыдущий запрос отменяется, если пользователь отправил новые фильтры.
let routesRequestController = null;

// Загрузка маршрутов из API
async function loadRoutes() {
    routesRequestController?.abort();
    routesRequestController = new AbortController();
    const requestController = routesRequestController;
    routesContainer.innerHTML = '<p>Загрузка маршрутов...</p>';
    searchError.textContent = '';

    const params = new URLSearchParams();

    for (const [key, value] of new FormData(filterForm).entries()) {
        if (String(value).trim() !== '') {
            params.set(key, value);
        }
    }

    try {
        const query = params.toString();
        const endpoint = query ? `/routes?${query}` : '/routes';

        const result = await apiRequest(endpoint, { signal: requestController.signal });

        renderRoutes(result.data || []);

    } catch (error) {
        if (error.message === 'Запрос отменён') return;
        console.error('Ошибка загрузки маршрутов:', error);

        routesContainer.innerHTML = '';
        searchError.textContent =
            error.message || 'Не удалось загрузить маршруты. Попробуйте позже.';

        resultsCount.textContent = '';
    }
}

// Отображение маршрутов
function renderRoutes(routes) {
    resultsCount.textContent = `Найдено: ${routes.length}`;

    if (!routes.length) {
        routesContainer.innerHTML =
            '<p>По вашему запросу маршруты не найдены.</p>';
        return;
    }

    routesContainer.innerHTML = routes.map(route => {
        const image = route.cover_image || '/media/karelia.jpg';

        return `
            <article class="route-card">
                <img
                    src="${escapeHTML(image)}"
                    alt="${escapeHTML(route.title)}"
                >

                <div class="route-card-content">
                    <h3>${escapeHTML(route.title)}</h3>

                    <p>
                        Регион: ${escapeHTML(route.region_name)}
                    </p>

                    <p>
                        Сложность: ${escapeHTML(route.difficulty)}
                    </p>

                    <p>
                        Продолжительность:
                        ${Number(route.duration_days)} дн.
                    </p>

                    <div class="route-price">
                        ${Number(route.price_per_person).toLocaleString('ru-RU')} ₽ / чел.
                    </div>

                    <a
                        href="seat.html?routeId=${encodeURIComponent(route.id)}"
                        class="primary-button"
                    >
                        Выбрать маршрут
                    </a>
                </div>
            </article>
        `;
    }).join('');
}

// Открытие и закрытие дополнительных фильтров
filterToggle.addEventListener('click', () => {
    const isExpanded = filterToggle.getAttribute('aria-expanded') === 'true';
    filterToggle.setAttribute('aria-expanded', String(!isExpanded));
    filterOptions.hidden = isExpanded;
    filterToggle.setAttribute(
        'aria-label',
        isExpanded ? 'Открыть дополнительные фильтры' : 'Скрыть дополнительные фильтры'
    );
});

// Обработка отправки фильтров
filterForm.addEventListener('submit', event => {
    event.preventDefault();

    const params = new URLSearchParams(new FormData(filterForm));
    history.replaceState(
        null,
        '',
        params.toString() ? `?${params.toString()}` : window.location.pathname
    );

    loadRoutes();
});

// Обработка сброса фильтров
filterForm.addEventListener('reset', () => {
    setTimeout(() => {
        history.replaceState(null, '', window.location.pathname);
        loadRoutes();
    }, 0);
});

// Первоначальная загрузка страницы
async function initSearchPage() {
    await loadSearchRegions();

    fillFiltersFromURL();

    await loadRoutes();
}

initSearchPage();
