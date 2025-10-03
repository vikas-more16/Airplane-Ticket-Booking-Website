-- 2025-09-19: Add role to users and complete flights columns; add helpful indexes
USE ticket_app;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role ENUM('user','admin') NOT NULL DEFAULT 'user';

-- Ensure flights schema has these columns (skip if already there)
ALTER TABLE flights
  ADD COLUMN IF NOT EXISTS source VARCHAR(100) NOT NULL,
  ADD COLUMN IF NOT EXISTS destination VARCHAR(100) NOT NULL,
  ADD COLUMN IF NOT EXISTS departure_time DATETIME NOT NULL,
  ADD COLUMN IF NOT EXISTS arrival_time DATETIME NOT NULL,
  ADD COLUMN IF NOT EXISTS price DECIMAL(10,2) NOT NULL,
  ADD COLUMN IF NOT EXISTS seats_total INT NOT NULL,
  ADD COLUMN IF NOT EXISTS seats_available INT NOT NULL;

-- Helpful search indexes
CREATE INDEX IF NOT EXISTS idx_flights_route_time ON flights(source, destination, departure_time);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_flight ON bookings(flight_id);

-- Seed an admin account if none exists. Change the email/password after first login.
-- NOTE: password will be bcrypt-hashed by backend seed route if you use it instead.
INSERT INTO users (name, email, password, role)
SELECT 'Admin', 'admin@example.com', '$2b$10$9t2n3O6u5yQ0X4bKx4N8oO3bQG6b0a9q8mS6xqY7cC1b1b5mZr8nO', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE role='admin');
-- The above hash corresponds to password: Admin@123 (change it!)