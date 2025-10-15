CREATE DATABASE IF NOT EXISTS ticket_app;
USE ticket_app;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user','admin') DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_password_length CHECK (CHAR_LENGTH(password) >= 5),
    CONSTRAINT chk_password_alnum CHECK (password REGEXP '^(?=.*[A-Za-z])(?=.*[0-9]).{5,}$'),
    CONSTRAINT chk_email_format CHECK (email REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$'),
    INDEX idx_users_email (email)
);

INSERT INTO users (name, email, password, role)
VALUES ('Admin', 'admin@gmail.com', 'admin@123', 'admin');

-- Flights table
CREATE TABLE IF NOT EXISTS flights (
    id INT AUTO_INCREMENT PRIMARY KEY,
    flight_number VARCHAR(20) NOT NULL,
    airline VARCHAR(100) NOT NULL,
    origin VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    departure_time DATETIME NOT NULL,
    arrival_time DATETIME NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    seats_available INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_seats CHECK (seats_available >= 0),
    CONSTRAINT chk_price CHECK (price >= 0),
    INDEX idx_flights_route_time (origin, destination, departure_time),
    INDEX idx_flights_number (flight_number)
);


INSERT INTO flights (flight_number, airline, origin, destination, departure_time, arrival_time, price, seats_available)
VALUES 
('AI101', 'Air India', 'Mumbai', 'Delhi', '2025-09-20 08:00:00', '2025-09-20 10:15:00', 4500, 111),
('6E202', 'IndiGo', 'Delhi', 'Bangalore', '2025-09-21 14:30:00', '2025-09-21 17:45:00', 5200, 134),
('UK303', 'Vistara', 'Bangalore', 'Chennai', '2025-09-22 09:00:00', '2025-09-22 10:15:00', 3200, 80),
('SG404', 'SpiceJet', 'Chennai', 'Hyderabad', '2025-09-23 18:30:00', '2025-09-23 19:45:00', 2800, 90),
('G805', 'GoAir', 'Hyderabad', 'Kolkata', '2025-09-24 06:00:00', '2025-09-24 08:30:00', 6100, 110);



CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    flight_id INT NOT NULL,
    seat_number VARCHAR(10),
    booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('booked','cancelled') DEFAULT 'booked',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (flight_id) REFERENCES flights(id) ON DELETE CASCADE,
    INDEX idx_bookings_user (user_id),
    INDEX idx_bookings_flight (flight_id)
);
