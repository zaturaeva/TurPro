jest.mock('../../src/services/bookingService', () => ({
  createBooking: jest.fn(),
  findBookingsByEmail: jest.fn(),
  findBooking: jest.fn()
}));
jest.mock('../../src/services/routeService', () => ({
  getAllRoutes: jest.fn(),
  getRouteById: jest.fn(),
  getRouteZones: jest.fn()
}));

const request = require('supertest');
const app = require('../../src/app');
const bookingService = require('../../src/services/bookingService');
const routeService = require('../../src/services/routeService');

const futureDate = (days = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')].join('-');
};

const validBooking = () => ({
  routeId: 10,
  zoneIds: [1],
  dateFrom: futureDate(10),
  dateTo: futureDate(12),
  participantsCount: 2,
  email: 'guest@example.com',
  comment: 'Тестовый заказ',
  services: []
});

describe('API: клиент — сервер — бронирование', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    routeService.getAllRoutes.mockResolvedValue([
      { id: 10, title: 'Карельский маршрут', price_per_person: 1500 }
    ]);
    routeService.getRouteById.mockResolvedValue({
      id: 10, title: 'Карельский маршрут', price_per_person: 1500
    });
    routeService.getRouteZones.mockResolvedValue([{ id: 1, name: 'Рускеала' }]);
    bookingService.createBooking.mockResolvedValue({
      id: 55, code: 'TP-TEST-55', totalPrice: 3000
    });
  });

  test('полный сценарий: поиск маршрута, просмотр, зоны, бронирование', async () => {
    const search = await request(app).get('/api/routes').expect(200);
    expect(search.body.success).toBe(true);
    expect(search.body.data[0].id).toBe(10);

    const route = await request(app).get('/api/routes/10').expect(200);
    expect(route.body.data.title).toBe('Карельский маршрут');

    const zones = await request(app).get('/api/routes/10/zones').expect(200);
    expect(zones.body.data).toEqual([{ id: 1, name: 'Рускеала' }]);

    const booking = await request(app)
      .post('/api/bookings')
      .send(validBooking())
      .expect(201);

    expect(booking.body).toMatchObject({
      success: true,
      data: { id: 55, code: 'TP-TEST-55', totalPrice: 3000 }
    });
    expect(bookingService.createBooking).toHaveBeenCalledWith(
      expect.objectContaining({ routeId: 10, zoneIds: [1], participantsCount: 2 })
    );
  });

  test('проверяет доступность health endpoint', async () => {
    const response = await request(app).get('/api/health').expect(200);
    expect(response.body.success).toBe(true);
  });

  test.each([
    ['некорректный email', { email: 'not-an-email' }],
    ['прошедшая дата начала', { dateFrom: '2000-01-01', dateTo: '2000-01-02' }],
    ['нулевое количество участников', { participantsCount: 0 }]
  ])('отклоняет запрос: %s', async (_title, override) => {
    const response = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), ...override })
      .expect(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(bookingService.createBooking).not.toHaveBeenCalled();
  });

  test('возвращает 404 для несуществующего маршрута при создании бронирования', async () => {
    bookingService.createBooking.mockRejectedValue(
      Object.assign(new Error('Маршрут не найден'), {
        statusCode: 404, code: 'ROUTE_NOT_FOUND'
      })
    );

    const response = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), routeId: 999999 })
      .expect(404);

    expect(response.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  test('отклоняет запрос с датой окончания раньше начала', async () => {
    const start = futureDate(15);
    const end = futureDate(12);
    const response = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking(), dateFrom: start, dateTo: end })
      .expect(400);
    expect(response.body.success).toBe(false);
  });

  test('возвращает список бронирований по email', async () => {
    bookingService.findBookingsByEmail.mockResolvedValue([
      { code: 'TP-TEST-55', total_price: '3000.00' }
    ]);
    const response = await request(app)
      .get('/api/bookings')
      .query({ email: 'guest@example.com' })
      .expect(200);
    expect(response.body.data).toHaveLength(1);
  });


test('возвращает бронирование по коду и email', async () => {
    bookingService.findBooking.mockResolvedValue({
        id: 55,
        code: 'TP-TEST-55',
        total_price: '3000.00'
    });

    const response = await request(app)
        .get('/api/bookings/search')
        .query({
            code: 'TP-TEST-55',
            email: 'guest@example.com'
        })
        .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.code).toBe('TP-TEST-55');

    expect(bookingService.findBooking).toHaveBeenCalledWith(
        'TP-TEST-55',
        'guest@example.com'
    );
});

test('возвращает 404, если бронирование не найдено', async () => {
    bookingService.findBooking.mockResolvedValue(null);

    const response = await request(app)
        .get('/api/bookings/search')
        .query({
            code: 'TP-UNKNOWN',
            email: 'guest@example.com'
        })
        .expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('BOOKING_NOT_FOUND');
});

test('возвращает 404 для неизвестного API-адреса', async () => {
    const response = await request(app)
        .get('/api/unknown-endpoint')
        .expect(404);

    expect(response.body.success).toBe(false);
});


test('отклоняет некорректный фильтр маршрутов', async () => {
    const response = await request(app)
        .get('/api/routes')
        .query({ regionId: 'abc' })
        .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');

    expect(routeService.getAllRoutes).not.toHaveBeenCalled();
});

});
