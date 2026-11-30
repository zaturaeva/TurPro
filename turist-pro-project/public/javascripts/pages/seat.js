
const routeInformation = document.getElementById('route-information');
const zonesList = document.getElementById('zones-list');
const selectedCount = document.getElementById('selected-count');
const continueButton = document.getElementById('continue-booking');
const zonesError = document.getElementById('zones-error');

const params = new URLSearchParams(window.location.search);
const routeId = Number(params.get('routeId'));

let currentRoute = null;
let availableZones = [];

const selectedZones = new Set();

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

// Показ ошибки
function showError(message) {
    zonesError.textContent = message;
}

// Очистка ошибки
function clearError() {
    zonesError.textContent = '';
}

// Форматирование цены
function formatPrice(price) {
    return new Intl.NumberFormat('ru-RU').format(Number(price) || 0) + ' ₽';
}

// Загрузка маршрута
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
        routeInformation.textContent = 'Не удалось загрузить информацию о маршруте.';
        throw error;
    }
}

// Отображение информации о маршруте
function renderRoute() {
    routeInformation.innerHTML = `
        <div class="route-info-card">
            ${currentRoute.cover_image ? `
                <img
                    src="${escapeHTML(currentRoute.cover_image)}"
                    alt="${escapeHTML(currentRoute.title)}"
                    class="route-info-image"
                >
            ` : ''}

            <div class="route-info-content">
                <h2>${escapeHTML(currentRoute.title)}</h2>

                <p>
                    ${escapeHTML(
                        currentRoute.description ||
                        currentRoute.short_description ||
                        'Описание маршрута отсутствует'
                    )}
                </p>

                <p>
                    <strong>Продолжительность:</strong>
                    ${escapeHTML(currentRoute.duration_days || 'Не указана')}
                    ${currentRoute.duration_days ? 'дн.' : ''}
                </p>

                <p>
                    <strong>Сложность:</strong>
                    ${escapeHTML(currentRoute.difficulty || 'Не указана')}
                </p>

                <p>
                    <strong>Стоимость:</strong>
                    ${formatPrice(currentRoute.price_per_person)}
                    за человека
                </p>
            </div>
        </div>
    `;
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
        zonesList.innerHTML = '<p>Не удалось загрузить зоны маршрута.</p>';
        throw error;
    }
}

// Отображение зон
function renderZones() {
    if (availableZones.length === 0) {
        zonesList.innerHTML = '<p>Для этого маршрута пока нет доступных зон.</p>';
        updateSelectedCount();
        return;
    }

    zonesList.innerHTML = availableZones.map(zone => {
        const zoneId = Number(zone.id);
        const isSelected = selectedZones.has(zoneId);

        return `
            <article class="zone-card ${isSelected ? 'selected' : ''}"
                     data-zone-id="${zoneId}">

                ${zone.photo ? `
                    <img
                        src="${escapeHTML(zone.photo)}"
                        alt="${escapeHTML(zone.name)}"
                        class="zone-card-image"
                        loading="lazy"
                    >
                ` : ''}

                <div class="zone-card-content">
                    <h3>${escapeHTML(zone.name)}</h3>

                    <p>
                        ${escapeHTML(
                            zone.description || 'Описание отсутствует'
                        )}
                    </p>

                    ${zone.visit_hours ? `
                        <p class="zone-hours">
                            <strong>Время посещения:</strong>
                            ${escapeHTML(zone.visit_hours)}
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

// Обработка выбора зоны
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

    clearError();
    updateSelectedCount();
}

// Обновление количества выбранных зон
function updateSelectedCount() {
    selectedCount.textContent = selectedZones.size;

    continueButton.disabled = selectedZones.size === 0;
}

// Переход к бронированию
function goToBooking() {
    clearError();

    if (selectedZones.size === 0) {
        showError('Выберите хотя бы одну зону для посещения.');
        return;
    }

    const bookingData = {
        routeId: routeId,
        zoneIds: [...selectedZones]
    };

    sessionStorage.setItem(
        'bookingData',
        JSON.stringify(bookingData)
    );

    window.location.href = '/booking.html';
}

// Инициализация страницы
async function initSeatPage() {
    if (!Number.isInteger(routeId) || routeId <= 0) {
        showError('Некорректный ID маршрута. Вернитесь к списку маршрутов.');
        return;
    }

    zonesList.addEventListener('change', handleZoneSelection);
    continueButton.addEventListener('click', goToBooking);

    try {
        await loadRoute();
        await loadZones();
    } catch (error) {
        showError(error.message || 'Не удалось загрузить данные маршрута.');
    }
}

document.addEventListener('DOMContentLoaded', initSeatPage);
