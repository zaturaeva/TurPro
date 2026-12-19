
'use strict';

// Настройки нагрузочного тестирования
const baseUrl = process.env.LOAD_TEST_URL ||
    'http://127.0.0.1:3000/api/health';

const method = (process.env.LOAD_TEST_METHOD || 'GET').toUpperCase();

const durationSeconds = Number(process.env.LOAD_TEST_DURATION || 30);
const concurrency = Number(process.env.LOAD_TEST_CONCURRENCY || 20);
const maxRequests = Number(process.env.LOAD_TEST_MAX_REQUESTS || 1000);

let requestBody = null;

if (process.env.LOAD_TEST_BODY) {
    requestBody = JSON.parse(process.env.LOAD_TEST_BODY);
}

if (!['GET', 'POST'].includes(method)) {
    throw new Error('Поддерживаются только GET и POST');
}

if (!Number.isFinite(durationSeconds) || durationSeconds <= 0 ||
    !Number.isInteger(concurrency) || concurrency < 1 || concurrency > 200 ||
    !Number.isInteger(maxRequests) || maxRequests < 1) {
    throw new Error('Проверьте параметры нагрузочного тестирования');
}

const latencies = [];

let completed = 0;
let failed = 0;
let started = 0;
let running = true;

const startedAt = performance.now();

async function worker() {
    while (running && started < maxRequests) {
        started++;

        const requestStarted = performance.now();

        try {
            const options = {
                method,
                signal: AbortSignal.timeout(10000),
                headers: {}
            };

            if (method === 'POST') {
                options.headers['Content-Type'] = 'application/json';
                options.body = JSON.stringify(requestBody || {});
            }

            const response = await fetch(baseUrl, options);
            await response.arrayBuffer();

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            latencies.push(performance.now() - requestStarted);
        } catch (error) {
            failed++;
        } finally {
            completed++;
        }
    }
}

function percentile(values, p) {
    if (!values.length) return 0;

    const sorted = [...values].sort((a, b) => a - b);

    return sorted[
        Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)
    ];
}

async function main() {
    console.log(`Target: ${baseUrl}`);
    console.log(`Method: ${method}`);
    console.log(`Duration: ${durationSeconds}s`);
    console.log(`Concurrency: ${concurrency}`);
    console.log(`Maximum requests: ${maxRequests}`);

    const workers = Array.from(
        { length: concurrency },
        () => worker()
    );

    await Promise.race([
        Promise.all(workers),
        new Promise(resolve =>
            setTimeout(resolve, durationSeconds * 1000)
        )
    ]);

    running = false;

    await Promise.all(workers);

    const elapsedSeconds = (performance.now() - startedAt) / 1000;

    const average = latencies.length
        ? latencies.reduce((sum, value) => sum + value, 0) /
          latencies.length
        : 0;

    console.log('\nLoad test results');
    console.log(`Completed: ${completed}`);
    console.log(`Successful: ${latencies.length}`);
    console.log(`Failed: ${failed}`);

    console.log(
        `Throughput: ${(completed / elapsedSeconds).toFixed(2)} req/s`
    );

    console.log(`Average latency: ${average.toFixed(2)} ms`);
    console.log(`p50: ${percentile(latencies, 0.50).toFixed(2)} ms`);
    console.log(`p95: ${percentile(latencies, 0.95).toFixed(2)} ms`);
    console.log(`p99: ${percentile(latencies, 0.99).toFixed(2)} ms`);

    if (failed > 0) {
        process.exitCode = 1;
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
