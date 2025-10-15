import express from "express";
import pool from "../db.js";

const router = express.Router();

// Get all flights
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM flights");
    res.json(rows || []);
  } catch (err) {
    res.status(500).json({ error: err?.message || "Database error" });
  }
});

// Add flight (admin)
router.post("/", async (req, res) => {
  const {
    flight_number,
    airline,
    origin,
    destination,
    departure_time,
    arrival_time,
    price,
    seats_available,
  } = req.body;
  try {
    await pool.query(
      "INSERT INTO flights (flight_number, airline, origin, destination, departure_time, arrival_time, price, seats_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        flight_number,
        airline,
        origin,
        destination,
        departure_time,
        arrival_time,
        price,
        Number.isFinite(seats_available) ? seats_available : 0,
      ]
    );
    res.json({ message: "Flight added successfully" });
  } catch (err) {
    res.status(500).json({ error: err?.message || "Database error" });
  }
});

// Update flight
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const {
    flight_number,
    airline,
    origin,
    destination,
    departure_time,
    arrival_time,
    price,
  } = req.body;
  try {
    await pool.query(
      "UPDATE flights SET flight_number=?, airline=?, origin=?, destination=?, departure_time=?, arrival_time=?, price=? WHERE id=?",
      [
        flight_number,
        airline,
        origin,
        destination,
        departure_time,
        arrival_time,
        price,
        id,
      ]
    );
    res.json({ message: "Flight updated successfully" });
  } catch (err) {
    res.status(500).json({ error: err?.message || "Database error" });
  }
});

// Delete flight
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM flights WHERE id=?", [id]);
    res.json({ message: "Flight deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err?.message || "Database error" });
  }
});

export default router;
