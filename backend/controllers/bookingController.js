import pool from "../db.js";

// ✅ Book a flight
export const bookFlight = async (req, res) => {
  try {
    const { user_id, flight_id, seats } = req.body;
    await pool.query(
      "INSERT INTO bookings (user_id, flight_id, seats, status) VALUES (?, ?, ?, 'Booked')",
      [user_id, flight_id, seats]
    );
    res.status(201).json({ message: "Flight booked successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Cancel booking
export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("UPDATE bookings SET status='Cancelled' WHERE id=?", [id]);
    res.json({ message: "Booking cancelled" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ View user bookings
export const getUserBookings = async (req, res) => {
  try {
    const { user_id } = req.params;
    const [bookings] = await pool.query(
      "SELECT b.id, f.flight_number, f.airline, f.origin, f.destination, f.departure_time, f.arrival_time, b.seats, b.status FROM bookings b JOIN flights f ON b.flight_id=f.id WHERE b.user_id=?",
      [user_id]
    );
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
