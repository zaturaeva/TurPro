-- Выполнять после создания таблиц routes, regions, zones и services.
-- Если таблицы bookings / booking_zones / booking_services уже существуют,
-- сравните их структуру и примените только недостающие изменения.

CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(64) NOT NULL,
    route_id INT NOT NULL,
    region_id INT NOT NULL,
    date_from DATE NOT NULL,
    date_to DATE NOT NULL,
    participants_count INT UNSIGNED NOT NULL,
    participants_level VARCHAR(50) NULL,
    comment VARCHAR(1000) NULL,
    email VARCHAR(254) NOT NULL,
    total_price DECIMAL(12,2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bookings_code (code),
    KEY idx_bookings_email (email),
    KEY idx_bookings_route (route_id),
    CONSTRAINT fk_bookings_route FOREIGN KEY (route_id) REFERENCES routes(id),
    CONSTRAINT fk_bookings_region FOREIGN KEY (region_id) REFERENCES regions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS booking_zones (
    booking_id BIGINT UNSIGNED NOT NULL,
    zone_id INT NOT NULL,
    PRIMARY KEY (booking_id, zone_id),
    CONSTRAINT fk_booking_zones_booking FOREIGN KEY (booking_id)
        REFERENCES bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_booking_zones_zone FOREIGN KEY (zone_id)
        REFERENCES zones(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS booking_services (
    booking_id BIGINT UNSIGNED NOT NULL,
    service_id INT NOT NULL,
    quantity INT UNSIGNED NOT NULL DEFAULT 1,
    PRIMARY KEY (booking_id, service_id),
    CONSTRAINT fk_booking_services_booking FOREIGN KEY (booking_id)
        REFERENCES bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_booking_services_service FOREIGN KEY (service_id)
        REFERENCES services(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
