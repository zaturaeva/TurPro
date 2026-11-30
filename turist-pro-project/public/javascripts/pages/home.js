async function loadReviews() {
    const container = document.getElementById('reviews-list');

    try {
        const result = await apiRequest('/reviews');

        if (!result.data || result.data.length === 0) {
            container.textContent = 'Пока отзывов нет.';
            return;
        }

        container.innerHTML = result.data.map(review => `
            <article class="review-card">
                <h3>${escapeHTML(review.author)}</h3>
                <div class="review-rating">
                    ${'★'.repeat(Math.max(0, Math.min(5, Number(review.rating) || 0)))}
                </div>
                <p>${escapeHTML(review.text)}</p>
            </article>
        `).join('');
    } catch (error) {
        container.textContent = 'Не удалось загрузить отзывы.';
        console.error(error);
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

async function loadRegions() {
    const select = document.getElementById('region');

    try {
        const result = await apiRequest('/regions');

        result.data.forEach(region => {
            const option = document.createElement('option');
            option.value = region.id;
            option.textContent = region.name;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Ошибка загрузки регионов:', error);
    }
}

function initHomeSearch() {
    const form = document.getElementById('home-search-form');

    form.addEventListener('submit', event => {
        event.preventDefault();

        const formData = new FormData(form);
        const params = new URLSearchParams();

        for (const [key, value] of formData.entries()) {
            if (value.trim() !== '') {
                params.set(key, value);
            }
        }

        window.location.href = `search.html?${params.toString()}`;
    });
}

async function loadPromos() {
    const container = document.getElementById('promos-list');

    try {
        const result = await apiRequest('/promos');

        if (!result.data.length) {
            container.textContent = 'Сейчас активных акций нет.';
            return;
        }

        container.innerHTML = result.data.map(promo => `
            <article class="promo-card">
                <div class="promo-discount">
                    -${Number(promo.discount_percent)}%
                </div>
                <h3>${escapeHTML(promo.title)}</h3>
                <p>${escapeHTML(promo.short_description)}</p>
            </article>
        `).join('');
    } catch (error) {
        container.textContent = 'Не удалось загрузить акции.';
        console.error(error);
    }
}

function initSubscribeForm() {
    const form = document.getElementById('subscribe-form');
    const message = document.getElementById('subscribe-message');

    form.addEventListener('submit', async event => {
        event.preventDefault();

        const email = document.getElementById('subscribe-email').value.trim();

        try {
            const result = await apiRequest('/subscriptions', {
                method: 'POST',
                body: JSON.stringify({ email })
            });

            message.textContent =
                result.message || 'Вы успешно подписались!';
            form.reset();
        } catch (error) {
            message.textContent = error.message;
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadReviews();
    loadRegions();
    initHomeSearch();
    loadPromos();
    initSubscribeForm();
});