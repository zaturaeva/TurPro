(() => {
    const $ = (id) => document.getElementById(id);
    const bookingError = $('booking-error');
    const bookingForm = $('booking-form');
    const submitButton = $('submit-booking');
    const routeSummary = $('route-summary');
    const servicesList = $('services-list');

    let route = null;
    let zones = [];
    let services = [];
    let selectedServices = new Set();

    let saved = {};
    try {
        saved = JSON.parse(sessionStorage.getItem('bookingData') || '{}');
    } catch {
        saved = {};
    }

    const routeId = Number(saved.routeId);
    const zoneIds = Array.isArray(saved.zoneIds)
        ? [...new Set(saved.zoneIds.map(Number).filter(Number.isInteger))]
        : [];

    function escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
        })[char]);
    }

    function money(value) {
        return new Intl.NumberFormat('ru-RU').format(Number(value) || 0) + ' ₽';
    }

    function showError(message) {
        bookingError.textContent = message;
    }

    function clearError() {
        bookingError.textContent = '';
    }

    function renderRoute() {
        routeSummary.innerHTML = `
            <h3>${escapeHTML(route.title)}</h3>
            <p class="route-region">${escapeHTML(route.region_name || '')}</p>
        `;
        $('zones-summary').innerHTML = zoneIds.length
            ? `<strong>Выбранные зоны:</strong><div>${zones.map(z => `<span class="zone-chip">${escapeHTML(z.name)}</span>`).join('')}</div>`
            : '<strong>Зоны не выбраны</strong>';
    }

    function renderServices() {
        if (!services.length) {
            servicesList.innerHTML = '<p class="muted">Дополнительные услуги пока не добавлены.</p>';
            return;
        }

        servicesList.innerHTML = services.map(service => {
            const id = Number(service.id);
            const checked = selectedServices.has(id);
            const mode = service.price_mode === 'per_person' ? 'за человека' : 'за услугу';
            return `
                <div class="service-option ${checked ? 'selected' : ''}" data-service-id="${id}">
                    <label class="service-choice">
                        <input type="checkbox" class="service-checkbox" value="${id}" ${checked ? 'checked' : ''}>
                        <span>${escapeHTML(service.title)}</span>
                    </label>
                    <span class="service-price">${money(service.price)} <small>${mode}</small></span>
                </div>
            `;
        }).join('');
    }

    function calculatePrice() {
        const participants = Math.max(1, Number($('participants-count').value) || 1);
        const routeTotal = Number(route?.price_per_person || 0) * participants;
        const serviceTotal = services
            .filter(service => selectedServices.has(Number(service.id)))
            .reduce((sum, service) => sum + Number(service.price) *
                (service.price_mode === 'per_person' ? participants : 1), 0);

        $('route-price').textContent = money(routeTotal);
        $('services-price').textContent = money(serviceTotal);
        $('total-price').textContent = money(routeTotal + serviceTotal);
    }

    async function loadBookingData() {
        if (!Number.isInteger(routeId) || routeId <= 0) {
            throw new Error('Не найдены данные выбранного маршрута. Вернитесь на страницу выбора зон.');
        }

        const [routeResponse, zonesResponse, servicesResponse] = await Promise.all([
            apiRequest(`/routes/${routeId}`),
            apiRequest(`/routes/${routeId}/zones`),
            apiRequest('/services')
        ]);

        route = routeResponse.data;
        if (!route) throw new Error('Выбранный маршрут не найден.');

        const allZones = Array.isArray(zonesResponse.data) ? zonesResponse.data : [];
        zones = allZones.filter(zone => zoneIds.includes(Number(zone.id)));

        if (zones.length !== zoneIds.length) {
            throw new Error('Некоторые выбранные зоны больше недоступны. Вернитесь и выберите зоны заново.');
        }

        services = Array.isArray(servicesResponse.data) ? servicesResponse.data : [];
        renderRoute();
        renderServices();
        calculatePrice();
    }

    servicesList.addEventListener('change', event => {
        if (!event.target.matches('.service-checkbox')) return;
        const id = Number(event.target.value);
        if (event.target.checked) selectedServices.add(id);
        else selectedServices.delete(id);
        event.target.closest('.service-option')?.classList.toggle('selected', event.target.checked);
        calculatePrice();
    });

    $('participants-count').addEventListener('input', calculatePrice);

    bookingForm.addEventListener('submit', async event => {
        event.preventDefault();
        clearError();

        const participantsCount = Number($('participants-count').value);
        const dateFrom = $('date-from').value;
        const dateTo = $('date-to').value;
        const email = $('booking-email').value.trim();
        const comment = $('booking-comment').value.trim();

        if (!dateFrom || !dateTo) return showError('Укажите даты поездки.');
        if (dateTo < dateFrom) return showError('Дата окончания не может быть раньше даты начала.');
        if (!Number.isInteger(participantsCount) || participantsCount < 1 || participantsCount > 100) {
            return showError('Количество участников должно быть от 1 до 100.');
        }

        const payload = {
            routeId,
            zoneIds,
            dateFrom,
            dateTo,
            participantsCount,
            comment,
            email,
            services: services
                .filter(service => selectedServices.has(Number(service.id)))
                .map(service => ({ id: Number(service.id), quantity: 1 }))
        };

        submitButton.disabled = true;
        submitButton.textContent = 'Оформляем бронирование...';

        try {
            const response = await apiRequest('/bookings', {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            const booking = response.data;
            $('booking-success').hidden = false;
            $('booking-success').innerHTML = `
                <h2>Бронирование успешно оформлено!</h2>
                <p>Ваш номер заказа:</p>
                <p><strong>${escapeHTML(booking.code)}</strong></p>
                <p>Итоговая стоимость: <strong>${money(booking.totalPrice)}</strong></p>
                <p>Сохраните номер бронирования — он понадобится для уточнения заказа.</p>
                <p><a href="bookings.html">Посмотреть мои бронирования</a></p>
                <p><a href="index.html">Вернуться на главную</a></p>
            `;
            $('booking-content').hidden = true;
            $('price-card').hidden = true;
            sessionStorage.removeItem('bookingData');
        } catch (error) {
            showError(error.message || 'Не удалось оформить бронирование.');
            submitButton.disabled = false;
            submitButton.textContent = 'Подтвердить бронирование';
        }
    });

    document.addEventListener('DOMContentLoaded', async () => {
        try {
            const today = new Date();
            const localToday = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, '0'),
                String(today.getDate()).padStart(2, '0')
            ].join('-');
            $('date-from').min = localToday;
            $('date-to').min = localToday;
            $('date-from').addEventListener('change', () => {
                $('date-to').min = $('date-from').value || localToday;
                if ($('date-to').value && $('date-to').value < $('date-from').value) {
                    $('date-to').value = $('date-from').value;
                }
            });
            await loadBookingData();
        } catch (error) {
            showError(error.message || 'Не удалось загрузить данные для бронирования.');
            routeSummary.textContent = 'Информация о маршруте недоступна.';
            servicesList.textContent = '';
            submitButton.disabled = true;
        }
    });
})();
