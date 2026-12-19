const API_BASE = '/api';
const API_TIMEOUT_MS = 15000;

async function apiRequest(endpoint, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    const externalSignal = options.signal;
    const abortFromCaller = () => controller.abort();

    if (externalSignal) {
        if (externalSignal.aborted) controller.abort();
        else externalSignal.addEventListener('abort', abortFromCaller, { once: true });
    }

    try {
        const headers = { ...options.headers };
        if (options.body && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }

        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers,
            signal: controller.signal
        });

        let result;
        try {
            result = await response.json();
        } catch {
            throw new Error('Сервер вернул некорректный ответ');
        }

        if (!response.ok || result.success === false) {
            throw new Error(result.error?.message || 'Произошла ошибка запроса');
        }

        return result;
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error(externalSignal?.aborted
                ? 'Запрос отменён'
                : 'Время ожидания ответа сервера истекло');
        }
        throw error;
    } finally {
        clearTimeout(timeoutId);
        externalSignal?.removeEventListener('abort', abortFromCaller);
    }
}
