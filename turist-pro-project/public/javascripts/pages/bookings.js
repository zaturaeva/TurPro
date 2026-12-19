(() => {
    const list = document.getElementById('bookings-list');
    const errorElement = document.getElementById('bookings-error');
    const countElement = document.getElementById('bookings-count');
    const form = document.getElementById('bookings-search-form');
    const emailInput = document.getElementById('bookings-email');
    const loadMoreButton = document.getElementById('bookings-load-more');

    const PAGE_SIZE = 50;
    let currentEmail = '';
    let currentOffset = 0;
    let isLoading = false;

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
    function renderBookings(bookings, append = false) {
        if (!append) list.innerHTML = '';
        if (!bookings.length && !append) {
            list.innerHTML = '<div class="empty-state">Бронирований с такой электронной почтой не найдено.</div>';
            return;
        }

        const markup = bookings.map(booking => `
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
        list.insertAdjacentHTML('beforeend', markup);
    }

    async function loadBookings(reset = false) {
        if (isLoading) return;
        if (reset) currentOffset = 0;
        isLoading = true;
        loadMoreButton.disabled = true;
        errorElement.textContent = '';

        try {
            const query = new URLSearchParams({
                email: currentEmail,
                limit: String(PAGE_SIZE),
                offset: String(currentOffset)
            });
            const response = await apiRequest(`/bookings?${query}`);
            const bookings = Array.isArray(response.data) ? response.data : [];
            renderBookings(bookings, !reset);
            currentOffset += bookings.length;
            countElement.textContent = `Показано: ${currentOffset}`;
            loadMoreButton.hidden = !response.pagination?.hasMore;
        } catch (error) {
            errorElement.textContent = error.message || 'Не удалось загрузить бронирования.';
        } finally {
            isLoading = false;
            loadMoreButton.disabled = false;
        }
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        currentEmail = emailInput.value.trim();
        await loadBookings(true);
    });

    loadMoreButton.addEventListener('click', () => loadBookings(false));
})();
