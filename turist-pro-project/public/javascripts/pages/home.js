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

document.addEventListener('DOMContentLoaded', () => {
    loadReviews();
    loadRegions();
    initHomeSearch();
});