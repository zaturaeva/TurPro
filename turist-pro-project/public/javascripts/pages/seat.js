
const routeInfo = document.getElementById('route-info');
const routeTitle = document.getElementById('route-title');
const routeDescription = document.getElementById('route-description');
const routeImage = document.getElementById('route-image');
const routeDuration = document.getElementById('route-duration');
const routeDifficulty = document.getElementById('route-difficulty');
const routePrice = document.getElementById('route-price');

const zonesGrid = document.getElementById('zones-grid');
const selectedCount = document.getElementById('selected-count');
const continueButton = document.getElementById('continue-button');
const seatError = document.getElementById('seat-error');

const params = new URLSearchParams(window.location.search);
const routeId = Number(params.get('routeId'));

const selectedZones = new Set();

let currentRoute = null;
let availableZones = [];

// Экранирование HTML
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => {
        const entities = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };

        return entities[char];
    });
}

// Показ ошибки
function showError(message) {
    if (seatError) {
        seatError.textContent = message;
        seatError.hidden = false;
    }
}

// Скрытие ошибки
function hideError() {
    if (seatError) {
        seatError.textContent = '';
        seatError.hidden = true;
    }
}

// Форматирование цены
function formatPrice(price) {
    return new Intl.NumberFormat('ru-RU').format(Number(price) || 0) + ' ₽';
}

// Загрузка информации о маршруте
async function loadRoute() {
    try {
        const response = await apiRequest(`/routes/${routeId}`);
        currentRoute = response.data;

        if (!currentRoute) {
            throw new Error('Маршрут не найден');
        }

        renderRoute();
    } catch (error) {
        console.error('Ошибка загрузки маршрута:', error);
        showError('Не удалось загрузить информацию о маршруте.');
    }
}

// Отображение информации о маршруте
function renderRoute() {
    if (!currentRoute) return;

    if (routeTitle) {
        routeTitle.textContent = currentRoute.title || 'Маршрут';
    }

    if (routeDescription) {
        routeDescription.textContent =
            currentRoute.description || currentRoute.short_description || '';
    }

    if (routeImage) {
        if (currentRoute.cover_image) {
            routeImage.src = currentRoute.cover_image;
            routeImage.alt = currentRoute.title || 'Изображение маршрута';
            routeImage.hidden = false;
        } else {
            routeImage.hidden = true;
        }
    }

    if (routeDuration) {
        routeDuration.textContent =
            currentRoute.duration_days
                ? `${currentRoute.duration_days} дн.`
                : 'Не указано';
    }

    if (routeDifficulty) {
        routeDifficulty.textContent =
            currentRoute.difficulty || 'Не указана';
    }

    if (routePrice) {
        routePrice.textContent = formatPrice(currentRoute.price_per_person);
    }

    if (routeInfo) {
        routeInfo.hidden = false;
    }
}

// Загрузка зон маршрута
async function loadZones() {
    try {
        const response = await apiRequest(`/routes/${routeId}/zones`);

        availableZones = Array.isArray(response.data)
            ? response.data
            : [];

        renderZones();
    } catch (error) {
        console.error('Ошибка загрузки зон:', error);
        showError('Не удалось загрузить зоны маршрута.');
    }
}

// Отображение карточек зон
function renderZones() {
    if (!zonesGrid) return;

    if (availableZones.length === 0) {
        zonesGrid.innerHTML = '<p>Для этого маршрута пока нет доступных зон.</p>';
        updateSelectedCount();
        return;
    }

    zonesGrid.innerHTML = availableZones.map((zone) => {
        const zoneId = Number(zone.id);
        const isSelected = selectedZones.has(zoneId);

        return `
            <article class="zone-card ${isSelected ? 'selected' : ''}"
                     data-zone-id="${zoneId}">

                ${zone.photo ? `
                    <img
                        class="zone-card-image"
                        src="${escapeHTML(zone.photo)}"
                        alt="${escapeHTML(zone.name)}"
                        loading="lazy"
                    >
                ` : ''}

                <div class="zone-card-content">
                    <h3>${escapeHTML(zone.name)}</h3>

                    <p>
                        ${escapeHTML(zone.description || 'Описание отсутствует')}
                    </p>

                    ${zone.visit_hours ? `
                        <p class="zone-hours">
                            Время посещения: ${escapeHTML(zone.visit_hours)}
                        </p>
                    ` : ''}

                    <label class="zone-select-label">
                        <input
                            type="checkbox"
                            class="zone-checkbox"
                            value="${zoneId}"
                            ${isSelected ? 'checked' : ''}
                        >
                        Выбрать зону
                    </label>
                </div>
            </article>
        `;
    }).join('');

    updateSelectedCount();
}

// Обработка выбора зон
function handleZoneSelection(event) {
    const checkbox = event.target.closest('.zone-checkbox');

    if (!checkbox) return;

    const zoneId = Number(checkbox.value);

    if (checkbox.checked) {
        selectedZones.add(zoneId);
    } else {
        selectedZones.delete(zoneId);
    }

    const card = checkbox.closest('.zone-card');

    if (card) {
        card.classList.toggle('selected', checkbox.checked);
    }

    updateSelectedCount();
}

// Обновление количества выбранных зон
function updateSelectedCount() {
    if (selectedCount) {
        selectedCount.textContent = selectedZones.size;
    }

    if (continueButton) {
        continueButton.disabled = selectedZones.size === 0;
    }
}

// Переход к оформлению бронирования
function goToBooking() {
    hideError();

    if (!currentRoute) {
        showError('Сначала дождитесь загрузки маршрута.');
        return;
    }

    if (selectedZones.size === 0) {
        showError('Выберите хотя бы одну зону для посещения.');
        return;
    }

    const bookingData = {
        routeId: Number(routeId),
        zoneIds: [...selectedZones]
    };

    sessionStorage.setItem('bookingData', JSON.stringify(bookingData));

    window.location.href = '/booking.html';
}

// Инициализация страницы
async function initSeatPage() {
    if (!Number.isInteger(routeId) || routeId <= 0) {
        showError('Некорректный идентификатор маршрута.');
        return;
    }

    if (zonesGrid) {
        zonesGrid.addEventListener('change', handleZoneSelection);
    }

    if (continueButton) {
        continueButton.addEventListener('click', goToBooking);
    }

    await loadRoute();
    await loadZones();
}

document.addEventListener('DOMContentLoaded', initSeatPage);
