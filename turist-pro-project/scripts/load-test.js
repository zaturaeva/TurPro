#!/usr/bin/env node
'use strict';

// Небольшой smoke/load-test без внешних зависимостей.
// По умолчанию проверяет health endpoint; сервер должен быть запущен отдельно.
const baseUrl = process.env.LOAD_TEST_URL || 'http://127.0.0.1:3000/api/health';
const durationSeconds = Number(process.env.LOAD_TEST_DURATION || 15);
const concurrency = Number(process.env.LOAD_TEST_CONCURRENCY || 10);

if (!Number.isFinite(durationSeconds) || durationSeconds <= 0 ||
    !Number.isInteger(concurrency) || concurrency < 1 || concurrency > 200) {
    throw new Error('Проверьте LOAD_TEST_DURATION (>0) и LOAD_TEST_CONCURRENCY (1..200)');
}

const results = [];
let completed = 0;
let failed = 0;
let running = true;
const startedAt = performance.now();

async function worker() {
    while (running) {
        const start = performance.now();
        try {
            const response = await fetch(baseUrl, { signal: AbortSignal.timeout(5000) });
            await response.arrayBuffer();
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            results.push(performance.now() - start);
        } catch {
            failed += 1;
        } finally {
            completed += 1;
        }
    }
}

function percentile(values, p) {
    if (!values.length) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
}

(async () => {
    console.log(`Target: ${baseUrl}`);
    console.log(`Duration: ${durationSeconds}s; concurrency: ${concurrency}`);
    const workers = Array.from({ length: concurrency }, () => worker());
    await new Promise(resolve => setTimeout(resolve, durationSeconds * 1000));
    running = false;
    await Promise.all(workers);

    const elapsedSeconds = (performance.now() - startedAt) / 1000;
    const average = results.length
        ? results.reduce((sum, value) => sum + value, 0) / results.length
        : 0;

    console.log('\nLoad test results');
    console.log(`Completed: ${completed}`);
    console.log(`Successful: ${results.length}`);
    console.log(`Failed: ${failed}`);
    console.log(`Throughput: ${(completed / elapsedSeconds).toFixed(2)} req/s`);
    console.log(`Average latency: ${average.toFixed(2)} ms`);
    console.log(`p50: ${percentile(results, 0.50).toFixed(2)} ms`);
    console.log(`p95: ${percentile(results, 0.95).toFixed(2)} ms`);
    console.log(`p99: ${percentile(results, 0.99).toFixed(2)} ms`);
    if (failed > 0) process.exitCode = 1;
})();
