jest.mock('../../src/config/db', () => ({
  getConnection: jest.fn()
}));

const pool = require('../../src/config/db');
const { createBooking } = require('../../src/services/bookingService');

describe('bookingService.createBooking — бизнес-логика', () => {
  let connection;
  let executeResults;

  beforeEach(() => {
    executeResults = [];
    connection = {
      beginTransaction: jest.fn().mockResolvedValue(),
      execute: jest.fn().mockImplementation(async () => executeResults.shift()),
      commit: jest.fn().mockResolvedValue(),
      rollback: jest.fn().mockResolvedValue(),
      release: jest.fn()
    };
    pool.getConnection.mockResolvedValue(connection);
  });

  test('рассчитывает стоимость маршрута и дополнительных услуг', async () => {
    executeResults = [
      // 1. Результат поиска маршрута
     [[{ id: 10, region_id: 2, price_per_person: '1500.00' }]],
      // 2. Результат поиска зон
      [[{ id: 1 }, { id: 2 }]],
      // 3. Результат поиска дополнительных услуг
      [[
        { id: 3, price: '200.00', price_mode: 'per_person' },
        { id: 4, price: '500.00', price_mode: 'fixed' }
      ]],
      // 4. Создание бронирования
      [{ insertId: 77 }],
      // 5. Сохранение связей с зонами и услугами
      [{}],
      [{}],
      [{}],
      [{}]
    ];

    const result = await createBooking({
      routeId: 10, zoneIds: [1, 2], participantsCount: 3,
      dateFrom: '2099-06-10', dateTo: '2099-06-12',
      email: ' TEST@example.com ',
      services: [{ id: 3, quantity: 1 }, { id: 4, quantity: 1 }]
    });

    // Маршрут: 1500 × 3; услуга на человека: 200 × 3; фиксированная услуга: 500.
    expect(result.totalPrice).toBe(5600);
    expect(result.id).toBe(77);
    expect(connection.commit).toHaveBeenCalledTimes(1);
    expect(connection.rollback).not.toHaveBeenCalled();

    const insert = connection.execute.mock.calls.find(([sql]) => sql.includes('INSERT INTO bookings'));
    expect(insert[1]).toContain('test@example.com');
    expect(insert[1]).toContain(5600);
  });

  test('возвращает 404, если маршрут отсутствует, и откатывает транзакцию', async () => {
    executeResults = [[[]]];
    await expect(createBooking({
      routeId: 999999, zoneIds: [], participantsCount: 1,
      dateFrom: '2099-06-10', dateTo: '2099-06-11',
      email: 'test@example.com', services: []
    })).rejects.toMatchObject({ statusCode: 404, code: 'ROUTE_NOT_FOUND' });

    expect(connection.rollback).toHaveBeenCalledTimes(1);
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
  });

  test('откатывает транзакцию при выборе зоны другого маршрута', async () => {
    executeResults = [
      [[{ id: 10, region_id: 2, price_per_person: 1000 }]],
      [[{ id: 1 }]] // Запрошено две зоны, найдена только одна.
    ];
    await expect(createBooking({
      routeId: 10, zoneIds: [1, 2], participantsCount: 1,
      dateFrom: '2099-06-10', dateTo: '2099-06-11',
      email: 'test@example.com', services: []
    })).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_ZONES' });

    expect(connection.rollback).toHaveBeenCalledTimes(1);
  });


test('отклоняет повторяющиеся дополнительные услуги', async () => {
    executeResults = [
        [[{ id: 10, region_id: 2, price_per_person: 1000 }]]
    ];

    await expect(createBooking({
        routeId: 10,
        zoneIds: [],
        participantsCount: 2,
        dateFrom: '2099-06-10',
        dateTo: '2099-06-12',
        email: 'test@example.com',
        services: [
            { id: 3, quantity: 1 },
            { id: 3, quantity: 2 }
        ]
    })).rejects.toMatchObject({
        statusCode: 400,
        code: 'DUPLICATE_SERVICES'
    });

    expect(connection.rollback).toHaveBeenCalledTimes(1);
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
});

test('отклоняет несуществующую дополнительную услугу', async () => {
    executeResults = [
        [[{ id: 10, region_id: 2, price_per_person: 1000 }]],
        [[]]
    ];

    await expect(createBooking({
        routeId: 10,
        zoneIds: [],
        participantsCount: 2,
        dateFrom: '2099-06-10',
        dateTo: '2099-06-12',
        email: 'test@example.com',
        services: [{ id: 999, quantity: 1 }]
    })).rejects.toMatchObject({
        statusCode: 400,
        code: 'INVALID_SERVICES'
    });

    expect(connection.rollback).toHaveBeenCalledTimes(1);
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
});

});
