
const API_BASE = '/api';

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        }
    });

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error('Сервер вернул некорректный ответ');
    }

    if (!response.ok || result.success === false) {
        throw new Error(
            result.error?.message || 'Произошла ошибка запроса'
        );
    }

    return result;
}
