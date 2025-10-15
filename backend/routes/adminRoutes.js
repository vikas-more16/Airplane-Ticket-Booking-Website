import express from "express";
import pool from "../db.js";

const router = express.Router();

// List all users (basic info)
router.get("/users", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, role, created_at FROM users ORDER BY id DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err?.message || "Database error" });
  }
});

// List all bookings with user and flight
router.get("/bookings", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.status, b.booking_date,
              u.id AS user_id, u.name AS user_name, u.email,
              (SELECT COUNT(*) FROM bookings WHERE user_id = u.id AND status='booked') AS total_booked,
              f.id AS flight_id, f.flight_number, f.airline, f.origin, f.destination,
              DATE_FORMAT(f.departure_time, '%Y-%m-%d') AS departure_date,
              DATE_FORMAT(f.arrival_time, '%Y-%m-%d') AS arrival_date,
              f.departure_time AS departure_time_raw,
              f.arrival_time AS arrival_time_raw
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN flights f ON b.flight_id = f.id
       ORDER BY b.id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err?.message || "Database error" });
  }
});

// Admin stats
router.get("/stats", async (_req, res) => {
  try {
    const [[{ users }]] = await pool.query("SELECT COUNT(*) AS users FROM users");
    const [[{ flights }]] = await pool.query(
      "SELECT COUNT(*) AS flights FROM flights"
    );
    const [[{ bookings }]] = await pool.query(
      "SELECT COUNT(*) AS bookings FROM bookings"
    );
    const [[{ revenue }]] = await pool.query(
      `SELECT COALESCE(SUM(f.price),0) AS revenue
       FROM bookings b JOIN flights f ON b.flight_id=f.id
       WHERE b.status='booked'`
    );
    res.json({ users, flights, bookings, revenue });
  } catch (err) {
    res.status(500).json({ error: err?.message || "Database error" });
  }
});

export default router;


