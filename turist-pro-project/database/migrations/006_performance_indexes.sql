-- Индексы для наиболее частых фильтров и выборок.
-- Перед применением на рабочей БД проверьте существующие индексы через SHOW INDEX.
-- Если эквивалентные индексы уже есть, повторно создавать их не нужно.

ALTER TABLE bookings
    ADD INDEX idx_bookings_email_created (email, created_at, id);

ALTER TABLE zones
    ADD INDEX idx_zones_route_id (route_id);

ALTER TABLE routes
    ADD INDEX idx_routes_region_id (region_id),
    ADD INDEX idx_routes_difficulty (difficulty),
    ADD INDEX idx_routes_duration_days (duration_days);
