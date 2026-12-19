jest.mock('../../src/config/db', () => ({
    execute: jest.fn()
}));

const pool = require('../../src/config/db');
const { findBooking, findBookingsByEmail } = require('../../src/services/bookingService');

describe('bookingService: поиск бронирований', () => {
    beforeEach(() => jest.clearAllMocks());

    test('использует нормализованный email без LOWER(email)', async () => {
        pool.execute.mockResolvedValue([[{ id: 1, code: 'TP-1' }]]);
        await findBooking('TP-1', ' USER@Example.COM ');
        const [sql, params] = pool.execute.mock.calls[0];
        expect(sql).toContain('b.email = ?');
        expect(sql).not.toContain('LOWER(b.email)');
        expect(params).toEqual(['TP-1', 'user@example.com']);
    });

    test('ограничивает размер страницы и передает LIMIT/OFFSET в SQL', async () => {
        pool.execute.mockResolvedValue([[]]);
        await findBookingsByEmail('USER@example.com', { limit: 500, offset: 20 });
        const [sql, params] = pool.execute.mock.calls[0];
        expect(sql).toContain('LIMIT ? OFFSET ?');
        expect(params).toEqual(['user@example.com', 100, 20]);
    });

    test('использует безопасные значения пагинации по умолчанию', async () => {
        pool.execute.mockResolvedValue([[]]);
        await findBookingsByEmail('user@example.com');
        expect(pool.execute.mock.calls[0][1]).toEqual(['user@example.com', 50, 0]);
    });
});
