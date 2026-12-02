(() => {
    const list = document.getElementById('bookings-list');
    const errorElement = document.getElementById('bookings-error');
    const countElement = document.getElementById('bookings-count');
    const form = document.getElementById('bookings-search-form');
    const emailInput = document.getElementById('bookings-email');

    function escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
        })[char]);
    }
    function money(value) {
        return new Intl.NumberFormat('ru-RU').format(Number(value) || 0) + ' ₽';
    }
    function formatDate(value) {
        if (!value) return '—';
        const raw = String(value).slice(0, 10);
        const parts = raw.split('-');
        return parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : raw;
    }
    function renderBookings(bookings) {
        countElement.textContent = `Найдено: ${bookings.length}`;
        if (!bookings.length) {
            list.innerHTML = '<div class="empty-state">Бронирований с такой электронной почтой не найдено.</div>';
            return;
        }
        list.innerHTML = bookings.map(booking => `
            <article class="booking-item">
                <div class="booking-item-header">
                    <div><h3>${escapeHTML(booking.route_title)}</h3><p class="muted">${escapeHTML(booking.region_name || '')}</p></div>
                    <span class="booking-code">${escapeHTML(booking.code)}</span>
                </div>
                <div class="booking-meta">
                    <div class="booking-meta-item">Начало поездки<strong>${formatDate(booking.date_from)}</strong></div>
                    <div class="booking-meta-item">Участники<strong>${escapeHTML(booking.participants_count)}</strong></div>
                    <div class="booking-meta-item">Окончание поездки<strong>${formatDate(booking.date_to)}</strong></div>
                    <div class="booking-meta-item">Дата оформления<strong>${formatDate(booking.created_at)}</strong></div>
                </div>
                ${booking.zones ? `<p class="booking-zones"><strong>Выбранные зоны:</strong> ${escapeHTML(booking.zones)}</p>` : ''}
                <div class="booking-total">${money(booking.total_price)}</div>
            </article>
        `).join('');
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        errorElement.textContent = '';
        list.innerHTML = '<div class="empty-state">Ищем бронирования...</div>';
        try {
            const email = emailInput.value.trim();
            const response = await apiRequest(`/bookings?email=${encodeURIComponent(email)}`);
            renderBookings(Array.isArray(response.data) ? response.data : []);
        } catch (error) {
            list.innerHTML = '';
            errorElement.textContent = error.message || 'Не удалось загрузить бронирования.';
        }
    });
})();
