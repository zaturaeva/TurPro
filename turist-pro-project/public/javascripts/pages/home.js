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

document.addEventListener('DOMContentLoaded', loadReviews);