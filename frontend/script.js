const API = "http://localhost:5000/api";

// Register
const regForm = document.getElementById("registerForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passInput = document.getElementById("password");

if (regForm) {
  regForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await fetch(`${API}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nameInput.value,
        email: emailInput.value,
        password: passInput.value
      }),
    });
    const data = await res.json();
    alert(data.message || data.error);
    if (data.message) window.location = "login.html";
  });
}

// Login
const loginForm = document.getElementById("loginForm");
const loginRole = document.getElementById("loginRole");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.value,
        password: password.value,
      }),
    });
    const data = await res.json();
    if (data.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
      const desired = loginRole ? loginRole.value : data.user.role;
      if (desired !== data.user.role) {
        alert(`This account is not an ${desired}.`);
        return;
      }
      if (data.user.role === "admin") window.location = "admin.html"; else window.location = "user.html";
    } else alert(data.error);
  });
}

// Load flights
async function loadFlights() {
  const res = await fetch(`${API}/flights`);
  const flights = await res.json();
  const container = document.getElementById("flights");
  container.innerHTML = "";

  flights.forEach((f, idx) => {
    const tr = document.createElement("tr");
    const dep = new Date(f.departure_time).toLocaleString();
    const arr = new Date(f.arrival_time).toLocaleString();
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${f.airline}</td>
      <td>${f.origin}→${f.destination}</td>
      <td>${dep}</td>
      <td>${arr}</td>
      <td>₹${f.price}</td>
      <td>${f.seats_available}</td>
      <td>${isAdmin() ? `<button onclick="deleteFlight(${f.id})">Delete</button>` : `<button onclick="bookFlight(${f.id})">Book</button>`}</td>
    `;
    container.appendChild(tr);
  });
}

// Book a flight
async function bookFlight(flightId) {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user) return alert("Please login first");

  const res = await fetch(`${API}/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: user.id,
      flight_id: flightId,
    }),
  });

  const data = await res.json();
  alert(data.message || data.error);
  if (data.message) loadBookings();
}

// Load user bookings
async function loadBookings() {
  const user = JSON.parse(localStorage.getItem("user"));
  if (!user) return;

  const res = await fetch(`${API}/bookings/user/${user.id}`);
  const bookings = await res.json();

  const container = document.getElementById("bookings");
  container.innerHTML = "";

  if (!Array.isArray(bookings)) return;

  bookings.forEach((b, idx) => {
    const tr = document.createElement("tr");
    const dep = new Date(b.departure_time).toLocaleString();
    const arr = new Date(b.arrival_time).toLocaleString();
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${b.flight_number}</td>
      <td>${b.origin}→${b.destination}</td>
      <td>${dep}</td>
      <td>${arr}</td>
      <td>${b.status}</td>
      <td><button onclick="cancelBooking(${b.id})">Cancel</button></td>
    `;
    container.appendChild(tr);
  });
}

// Cancel booking
async function cancelBooking(id) {
  const res = await fetch(`${API}/bookings/${id}`, { method: "DELETE" });
  const data = await res.json();
  alert(data.message || data.error);
  loadBookings();
}

// Auto-load data
if (window.location.pathname.endsWith("user.html")) {
  const u = getCurrentUser();
  const nameEl = document.getElementById("userName");
  if (u && nameEl) nameEl.textContent = u.name || u.email;
  loadFlights();
  loadBookings();
}

// ========== Admin Helpers and Actions ==========
function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch (_) {
    return null;
  }
}

function isAdmin() {
  const u = getCurrentUser();
  return u && u.role === "admin";
}

async function loadStats() {
  const res = await fetch(`${API}/admin/stats`);
  const s = await res.json();
  const el = document.getElementById("stats");
  if (el) {
    el.innerHTML = "";
    [
      { label: "Users", value: s.users },
      { label: "Flights", value: s.flights },
      { label: "Bookings", value: s.bookings },
      { label: "Revenue", value: `₹${s.revenue}` },
    ].forEach((c) => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `<div style="font-size:14px;color:#6b7280;">${c.label}</div><div style="font-size:22px;font-weight:700;">${c.value}</div>`;
      el.appendChild(card);
    });
  }
}

async function loadUsers() {
  const res = await fetch(`${API}/admin/users`);
  const users = await res.json();
  const el = document.getElementById("users");
  if (!el) return;
  el.innerHTML = "";
  users.forEach((u) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${u.id}</td><td>${u.name}</td><td>${u.email}</td><td>${u.role}</td><td>${new Date(u.created_at).toLocaleDateString()}</td>`;
    el.appendChild(tr);
  });
}

async function loadAdminBookings() {
  const res = await fetch(`${API}/admin/bookings`);
  const bookings = await res.json();
  const el = document.getElementById("admin-bookings");
  if (!el) return;
  el.innerHTML = "";
  bookings.forEach((b) => {
    const tr = document.createElement("tr");
    const dep = b.departure_date || (b.departure_time_raw ? new Date(b.departure_time_raw).toLocaleDateString() : "");
    const arr = b.arrival_date || (b.arrival_time_raw ? new Date(b.arrival_time_raw).toLocaleDateString() : "");
    tr.innerHTML = `<td>${b.id}</td><td>${b.user_name}</td><td>${b.email}</td><td>${b.total_booked}</td><td>${b.flight_number}</td><td>${b.origin}→${b.destination}</td><td>${dep}</td><td>${arr}</td><td>${b.status}</td>`;
    el.appendChild(tr);
  });
}

// Add flight (admin)
const addFlightForm = document.getElementById("addFlightForm");
if (addFlightForm) {
  addFlightForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      flight_number: document.getElementById("flight_number").value,
      airline: document.getElementById("airline").value,
      origin: document.getElementById("origin").value,
      destination: document.getElementById("destination").value,
      departure_time: new Date(document.getElementById("departure_time").value).toISOString().slice(0, 19).replace('T',' '),
      arrival_time: new Date(document.getElementById("arrival_time").value).toISOString().slice(0, 19).replace('T',' '),
      price: parseFloat(document.getElementById("price").value),
    };
    const seatsEl = document.getElementById("seats_available");
    if (seatsEl) payload.seats_available = parseInt(seatsEl.value, 10);

    const res = await fetch(`${API}/flights`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    alert(data.message || data.error);
    loadFlights();
    loadStats();
  });
}

async function deleteFlight(id) {
  if (!confirm("Delete this flight?")) return;
  const res = await fetch(`${API}/flights/${id}`, { method: "DELETE" });
  const data = await res.json();
  alert(data.message || data.error);
  loadFlights();
  loadStats();
}

// Admin auto-load
if (window.location.pathname.endsWith("admin.html")) {
  if (!isAdmin()) {
    alert("Admin only");
    window.location = "login.html";
  } else {
    loadStats();
    loadFlights();
    loadUsers();
    loadAdminBookings();
  }
}

// Logout button wiring (exists on user and admin dashboards)
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("user");
    window.location = "login.html";
  });
}
