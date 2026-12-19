jest.mock('../../src/config/db', () => ({
    execute: jest.fn()
}));

const db = require('../../src/config/db');

const {
    getAllRoutes,
    getRouteById,
    getRouteZones
} = require('../../src/services/routeService');

describe('routeService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('возвращает список маршрутов', async () => {
        const routes = [
            { id: 1, title: 'Карельский маршрут' },
            { id: 2, title: 'Горный маршрут' }
        ];

        db.execute.mockResolvedValue([routes]);

        const result = await getAllRoutes();

        expect(result).toEqual(routes);
        expect(db.execute).toHaveBeenCalledTimes(1);
    });

    test('применяет фильтры маршрутов', async () => {
        db.execute.mockResolvedValue([[]]);

        await getAllRoutes({
            regionId: 2,
            difficulty: 'Средний',
            minPrice: 1000,
            maxPrice: 5000,
            durationDays: 3,
            search: 'Карелия'
        });

        const [sql, params] = db.execute.mock.calls[0];

        expect(sql).toContain('routes.region_id = ?');
        expect(sql).toContain('routes.difficulty = ?');
        expect(sql).toContain('routes.price_per_person >= ?');
        expect(sql).toContain('routes.price_per_person <= ?');
        expect(sql).toContain('routes.duration_days = ?');
        expect(sql).toContain('routes.title LIKE ?');

        expect(params).toEqual([
            2,
            'Средний',
            1000,
            5000,
            3,
            '%Карелия%'
        ]);
    });

    test('возвращает маршрут по идентификатору', async () => {
        const route = {
            id: 10,
            title: 'Карельский маршрут'
        };

        db.execute.mockResolvedValue([[route]]);

        const result = await getRouteById(10);

        expect(result).toEqual(route);
        expect(db.execute.mock.calls[0][1]).toEqual([10]);
    });

    test('возвращает null, если маршрут не найден', async () => {
        db.execute.mockResolvedValue([[]]);

        const result = await getRouteById(999);

        expect(result).toBeNull();
    });

    test('возвращает зоны выбранного маршрута', async () => {
        const zones = [
            { id: 1, name: 'Рускеала' },
            { id: 2, name: 'Ладога' }
        ];

        db.execute.mockResolvedValue([zones]);

        const result = await getRouteZones(10);

        expect(result).toEqual(zones);
        expect(db.execute.mock.calls[0][1]).toEqual([10]);
    });
});

