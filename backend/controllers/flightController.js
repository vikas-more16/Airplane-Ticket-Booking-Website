import pool from "../db.js";

// ✅ View all flights
export const getFlights = async (req, res) => {
  try {
    const [flights] = await pool.query("SELECT * FROM flights");
    res.json(flights);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Add flight (Admin)
export const addFlight = async (req, res) => {
  try {
    const {
      flight_number,
      airline,
      origin,
      destination,
      departure_time,
      arrival_time,
      price,
    } = req.body;
    await pool.query(
      "INSERT INTO flights (flight_number, airline, origin, destination, departure_time, arrival_time, price) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        flight_number,
        airline,
        origin,
        destination,
        departure_time,
        arrival_time,
        price,
      ]
    );
    res.status(201).json({ message: "Flight added successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Update flight (Admin)
export const updateFlight = async (req, res) => {
  try {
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
    res.status(500).json({ error: err.message });
  }
};

// ✅ Delete flight (Admin)
export const deleteFlight = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM flights WHERE id=?", [id]);
    res.json({ message: "Flight deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
