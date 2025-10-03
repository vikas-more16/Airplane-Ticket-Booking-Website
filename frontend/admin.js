
const API_URL = "http://localhost:3000";

function getToken(){ return localStorage.getItem("token"); }
function logout(){ localStorage.removeItem("token"); location.href = "login.html"; }

async function authedFetch(url, options={}){
  const token = getToken();
  const headers = Object.assign({ "Content-Type":"application/json" }, options.headers||{});
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  if (!res.ok){
    const msg = await res.text();
    throw new Error(`${res.status}: ${msg}`);
  }
  return res.json();
}

async function loadFlights(){
  const rows = await authedFetch(`${API_URL}/admin/flights`);
  const tbody = document.querySelector("#flightsTable tbody");
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td>${r.id}</td>
      <td>${r.flight_number}</td>
      <td>${r.airline}</td>
      <td>${r.source} → ${r.destination}</td>
      <td>${new Date(r.departure_time).toLocaleString()}</td>
      <td>${new Date(r.arrival_time).toLocaleString()}</td>
      <td>${r.price}</td>
      <td>${r.seats_available}/${r.seats_total}</td>
      <td><button onclick="delFlight(${r.id})">Delete</button></td>
    </tr>
  `).join("");
}

async function loadBookings(){
  const rows = await authedFetch(`${API_URL}/admin/bookings`);
  const tbody = document.querySelector("#bookingsTable tbody");
  tbody.innerHTML = rows.map(b => `
    <tr>
      <td>${b.id}</td>
      <td>${b.user_name} (${b.user_email})</td>
      <td>${b.flight_number}</td>
      <td>${b.source} → ${b.destination}</td>
      <td>${new Date(b.departure_time).toLocaleString()}</td>
      <td>${b.seats_booked}</td>
      <td>${b.total_price}</td>
      <td><button onclick="delBooking(${b.id})">Delete</button></td>
    </tr>
  `).join("");
}

async function addFlight(){
  const payload = readForm();
  await authedFetch(`${API_URL}/admin/flights`, { method:"POST", body: JSON.stringify(payload) });
  alert("Flight added");
  await loadFlights();
}

async function updateFlight(){
  const id = document.getElementById("id").value.trim();
  if (!id) return alert("Provide id to update");
  const payload = readForm(true);
  await authedFetch(`${API_URL}/admin/flights/${id}`, { method:"PUT", body: JSON.stringify(payload) });
  alert("Flight updated");
  await loadFlights();
}

async function delFlight(id){
  if (!confirm("Delete flight?")) return;
  await authedFetch(`${API_URL}/admin/flights/${id}`, { method:"DELETE" });
  await loadFlights();
}

async function delBooking(id){
  if (!confirm("Delete booking and restore seats?")) return;
  await authedFetch(`${API_URL}/admin/bookings/${id}`, { method:"DELETE" });
  await loadBookings();
}

function readForm(partial=false){
  const v = id => document.getElementById(id).value.trim();
  const obj = {
    flight_number: v("flight_number"),
    airline: v("airline"),
    source: v("source"),
    destination: v("destination"),
    departure_time: v("departure_time").replace("T"," ")+":00",
    arrival_time: v("arrival_time").replace("T"," ")+":00",
    price: parseFloat(v("price")),
    seats_total: parseInt(v("seats_total")),
    seats_available: parseInt(v("seats_available")),
  };
  if (partial){
    // remove empty fields for PUT
    Object.keys(obj).forEach(k => {
      if (obj[k]==="" || obj[k]==null || Number.isNaN(obj[k])) delete obj[k];
    });
  }
  return obj;
}

(async function init(){
  try {
    await loadFlights();
    await loadBookings();
  } catch (e) {
    console.error(e);
    alert("You must be logged in as admin to view this page.");
    location.href = "login.html";
  }
})();
