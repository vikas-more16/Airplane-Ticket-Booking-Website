
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// ---- DB ----
const db = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "ticket_app",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// ---- Helpers ----
function run(query, params = []) {
  return new Promise((resolve, reject) => {
    db.query(query, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role || "user" },
    process.env.JWT_SECRET || "dev_secret",
    { expiresIn: "7d" }
  );
}

function auth(req, res, next) {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "dev_secret");
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
}

// ---- Auth Routes (register/login kept simple) ----
app.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Missing fields" });
    const hash = await bcrypt.hash(password, 10);
    await run("INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)", [
      name,
      email,
      hash,
      "user",
    ]);
    const [user] = await run("SELECT id,name,email,role FROM users WHERE email=?", [email]);
    const token = signToken(user);
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const rows = await run("SELECT * FROM users WHERE email=?", [email]);
    if (!rows.length) return res.status(400).json({ error: "Invalid credentials" });
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: "Invalid credentials" });
    const token = signToken(user);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

// ---- Public Flights Search/List ----
app.get("/flights", async (req, res) => {
  try {
    const { source, destination, date } = req.query;
    let sql = "SELECT * FROM flights WHERE 1=1";
    const params = [];
    if (source) { sql += " AND source = ?"; params.push(source); }
    if (destination) { sql += " AND destination = ?"; params.push(destination); }
    if (date) { sql += " AND DATE(departure_time) = ?"; params.push(date); }
    sql += " ORDER BY departure_time ASC";
    const rows = await run(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

// ---- Booking (User) ----
app.post("/book", auth, async (req, res) => {
  try {
    const { flight_id, seats } = req.body;
    if (!flight_id || !seats || seats < 1) return res.status(400).json({ error: "Invalid input" });

    // Lock flight row
    await run("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await run("START TRANSACTION");
    const [flight] = await run("SELECT * FROM flights WHERE id=? FOR UPDATE", [flight_id]);
    if (!flight) { await run("ROLLBACK"); return res.status(404).json({ error: "Flight not found" }); }
    if (flight.seats_available < seats) { await run("ROLLBACK"); return res.status(400).json({ error: "Not enough seats" }); }

    const total = Number(flight.price) * Number(seats);
    await run("INSERT INTO bookings (user_id, flight_id, seats_booked, total_price) VALUES (?,?,?,?)",
      [req.user.id, flight_id, seats, total]);
    await run("UPDATE flights SET seats_available = seats_available - ? WHERE id=?", [seats, flight_id]);
    await run("COMMIT");
    res.json({ message: "Booking successful" });
  } catch (err) {
    await run("ROLLBACK").catch(()=>{});
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

app.get("/bookings", auth, async (req, res) => {
  try {
    const rows = await run(
      `SELECT b.id, b.booking_date, b.seats_booked, b.total_price,
              f.flight_number, f.airline, f.source, f.destination, f.departure_time
       FROM bookings b
       JOIN flights f ON b.flight_id = f.id
       WHERE b.user_id = ?
       ORDER BY b.booking_date DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

// ========== ADMIN ROUTES ==========
app.get("/admin/flights", auth, requireAdmin, async (req, res) => {
  try {
    const rows = await run("SELECT * FROM flights ORDER BY departure_time DESC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

app.post("/admin/flights", auth, requireAdmin, async (req, res) => {
  try {
    const {
      flight_number, airline, source, destination,
      departure_time, arrival_time, price, seats_total, seats_available
    } = req.body;

    if (!flight_number || !airline || !source || !destination ||
        !departure_time || !arrival_time || price == null ||
        !seats_total || seats_available == null) {
      return res.status(400).json({ error: "Missing fields" });
    }

    await run(
      `INSERT INTO flights
       (flight_number, airline, source, destination, departure_time, arrival_time, price, seats_total, seats_available)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [flight_number, airline, source, destination, departure_time, arrival_time, price, seats_total, seats_available]
    );
    res.json({ message: "Flight added" });
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

app.put("/admin/flights/:id", auth, requireAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    const allowed = ["flight_number","airline","source","destination","departure_time","arrival_time","price","seats_total","seats_available"];
    const fields = [];
    const params = [];
    for (const key of allowed) {
      if (req.body[key] !== undefined) { fields.push(`${key}=?`); params.push(req.body[key]); }
    }
    if (!fields.length) return res.status(400).json({ error: "Nothing to update" });
    params.push(id);
    const result = await run(`UPDATE flights SET ${fields.join(", ")} WHERE id=?`, params);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Flight not found" });
    res.json({ message: "Flight updated" });
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

app.delete("/admin/flights/:id", auth, requireAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    await run("DELETE FROM flights WHERE id=?", [id]);
    res.json({ message: "Flight deleted" });
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

app.get("/admin/bookings", auth, requireAdmin, async (req, res) => {
  try {
    const rows = await run(
      `SELECT b.id, b.user_id, b.flight_id, b.booking_date, b.seats_booked, b.total_price,
              u.name AS user_name, u.email AS user_email,
              f.flight_number, f.source, f.destination, f.departure_time
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN flights f ON b.flight_id = f.id
       ORDER BY b.booking_date DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

app.delete("/admin/bookings/:id", auth, requireAdmin, async (req, res) => {
  try {
    const id = req.params.id;

    // Return seats when booking is deleted
    await run("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await run("START TRANSACTION");
    const [bk] = await run("SELECT * FROM bookings WHERE id=? FOR UPDATE", [id]);
    if (!bk) { await run("ROLLBACK"); return res.status(404).json({ error: "Booking not found" }); }
    await run("DELETE FROM bookings WHERE id=?", [id]);
    await run("UPDATE flights SET seats_available = seats_available + ? WHERE id=?", [bk.seats_booked, bk.flight_id]);
    await run("COMMIT");
    res.json({ message: "Booking deleted and seats restored" });
  } catch (err) {
    await run("ROLLBACK").catch(()=>{});
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

// Optional: seed an admin via env (run once then remove .env vars)
app.post("/admin/seed", async (req, res) => {
  try {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) return res.status(400).json({ error: "Set ADMIN_EMAIL and ADMIN_PASSWORD in .env" });
    const exists = await run("SELECT id FROM users WHERE email=?", [email]);
    if (exists.length) return res.json({ message: "Admin already exists" });
    const hash = await bcrypt.hash(password, 10);
    await run("INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)", ["Admin", email, hash, "admin"]);
    res.json({ message: "Admin created" });
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

// ---- Start ----
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server at http://localhost:${PORT}`));
