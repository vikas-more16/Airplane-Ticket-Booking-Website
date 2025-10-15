import express from "express";
import pool from "../db.js";

const router = express.Router();

// Book a flight
router.post("/", async (req, res) => {
  try {
    const { user_id, flight_id } = req.body;
    if (!user_id || !flight_id)
      return res.status(400).json({ error: "Missing fields" });

    // Check flight exists and seats
    const [flights] = await pool.query("SELECT * FROM flights WHERE id = ?", [flight_id]);
    if (flights.length === 0)
      return res.status(404).json({ error: "Flight not found" });
    const flight = flights[0];
    if (flight.seats_available <= 0)
      return res.status(400).json({ error: "No seats available" });

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [updated] = await conn.query(
        "UPDATE flights SET seats_available = seats_available - 1 WHERE id = ? AND seats_available > 0",
        [flight_id]
      );
      if (updated.affectedRows === 0) {
        await conn.rollback();
        conn.release();
        return res.status(400).json({ error: "No seats available" });
      }

      await conn.query(
        "INSERT INTO bookings (user_id, flight_id, status) VALUES (?, ?, 'booked')",
        [user_id, flight_id]
      );
      await conn.commit();
      conn.release();
    } catch (txErr) {
      await conn.rollback();
      conn.release();
      throw txErr;
    }

    res.json({ message: "Flight booked successfully" });
  } catch (err) {
    console.error("Booking error:", err);
    res.status(500).json({ error: err?.message || "Server error" });
  }
});

// Get all bookings of a user
router.get("/user/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [bookings] = await pool.query(
      `SELECT b.id, b.status, f.flight_number, f.airline, f.origin, f.destination, f.departure_time, f.arrival_time
       FROM bookings b
       JOIN flights f ON b.flight_id = f.id
       WHERE b.user_id = ?`,
      [id]
    );

    res.json(bookings);
  } catch (err) {
    console.error("Get bookings error:", err);
    res.status(500).json({ error: err?.message || "Server error" });
  }
});

// Cancel a booking
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query("SELECT flight_id, status FROM bookings WHERE id = ? FOR UPDATE", [id]);
      if (rows.length === 0) {
        await conn.rollback();
        conn.release();
        return res.status(404).json({ error: "Booking not found" });
      }
      const booking = rows[0];
      if (booking.status === 'cancelled') {
        await conn.rollback();
        conn.release();
        return res.json({ message: "Booking already cancelled" });
      }
      await conn.query("UPDATE bookings SET status='cancelled' WHERE id = ?", [id]);
      await conn.query("UPDATE flights SET seats_available = seats_available + 1 WHERE id = ?", [booking.flight_id]);
      await conn.commit();
      conn.release();
    } catch (txErr) {
      await conn.rollback();
      conn.release();
      throw txErr;
    }
    res.json({ message: "Booking cancelled" });
  } catch (err) {
    console.error("Cancel booking error:", err);
    res.status(500).json({ error: err?.message || "Server error" });
  }
});

export default router;
