const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "ticket_app",
  port: process.env.DB_PORT || 3306,
});

const SECRET_KEY = process.env.JWT_SECRET || "flight_secret";

// ---------- REGISTER ----------
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);

  const query = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";
  db.query(query, [name, email, hashedPassword], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send("Error registering user");
    }
    res.json({ success: true, message: "User registered successfully" });
  });
});

// ---------- LOGIN ----------
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  const query = "SELECT * FROM users WHERE email = ?";

  db.query(query, [email], async (err, results) => {
    if (err) return res.status(500).send("Error logging in");
    if (results.length === 0) return res.status(401).send("User not found");

    const user = results[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).send("Invalid credentials");

    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, {
      expiresIn: "1h",
    });
    res.json({ success: true, token });
  });
});

// ---------- AUTH MIDDLEWARE ----------
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

// ---------- GET FLIGHTS ----------
app.get("/flights", (req, res) => {
  db.query("SELECT * FROM flights", (err, results) => {
    if (err) return res.status(500).send("Error fetching flights");
    res.json(results);
  });
});

// ---------- BOOK TICKET ----------
app.post("/book", authenticateToken, (req, res) => {
  const { flight_id, seats } = req.body;
  const user_id = req.user.id;

  const bookingQuery =
    "INSERT INTO bookings (flight_id, user_id, seats_booked) VALUES (?, ?, ?)";
  db.query(bookingQuery, [flight_id, user_id, seats], (err) => {
    if (err) {
      console.error("Booking Error:", err);
      return res.status(500).send("Error booking ticket");
    }

    const updateSeats =
      "UPDATE flights SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?";
    db.query(updateSeats, [seats, flight_id, seats], (err2) => {
      if (err2) {
        console.error("Seat Update Error:", err2);
        return res.status(500).send("Error updating seats");
      }
      res.json({ success: true, message: "Booking successful!" });
    });
  });
});

// ---------- VIEW MY BOOKINGS ----------
// ---------- VIEW MY BOOKINGS ----------
app.get("/my-bookings", authenticateToken, (req, res) => {
  const userId = req.user.id; // from token
  const sql = `
    SELECT 
      b.id AS booking_id, 
      f.flight_number, 
      f.airline,
      f.origin, 
      f.destination, 
      f.departure_time, 
      f.arrival_time, 
      f.price,
      b.seats_booked, 
      b.created_at AS booking_date
    FROM bookings b
    JOIN flights f ON b.flight_id = f.id
    WHERE b.user_id = ?`;

  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error("❌ SQL ERROR in /my-bookings:", err.sqlMessage);
      return res.status(500).json({ error: err.sqlMessage });
    }
    res.json(results);
  });
});

// ---------- GET BOOKINGS BY USER ID ----------
// ---------- GET BOOKINGS BY USER ID ----------
app.get("/bookings/:userId", (req, res) => {
  const { userId } = req.params;
  const sql = `
    SELECT 
      b.id AS booking_id, 
      f.flight_number, 
      f.airline,
      f.origin, 
      f.destination, 
      f.departure_time, 
      f.arrival_time, 
      f.price, 
      b.seats_booked, 
      b.created_at AS booking_date
    FROM bookings b
    JOIN flights f ON b.flight_id = f.id
    WHERE b.user_id = ?;
  `;

  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error("❌ Error fetching bookings:", err.sqlMessage);
      return res.status(500).json({ error: err.sqlMessage });
    }
    res.json(results);
  });
});

// ---------- START SERVER ----------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
