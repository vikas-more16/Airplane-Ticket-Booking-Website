// --- CONFIG ---
const API_URL = "http://localhost:3000";

// --- TOKEN HELPERS ---
function saveToken(token) {
  localStorage.setItem("token", token);
}

function getToken() {
  return localStorage.getItem("token");
}

function logout() {
  localStorage.removeItem("token");
  window.location.href = "login.html";
}

// --- Example: Fetch Flights (for index.html) ---
async function loadFlights() {
  try {
    const res = await fetch(`${API_URL}/flights`);
    const flights = await res.json();

    const container = document.getElementById("flights");
    container.innerHTML = flights
      .map(
        (f) => `
      <div class="flight-card">
        <h3>${f.flight_number} (${f.source} → ${f.destination})</h3>
        <p><b>Date:</b> ${f.date}</p>
        <p><b>Time:</b> ${f.time}</p>
        <p><b>Seats Available:</b> ${f.seats_available}</p>
        <button onclick="bookFlight(${f.id})">Book</button>
      </div><hr>
    `
      )
      .join("");
  } catch (err) {
    console.error("❌ Error loading flights:", err);
  }
}

// --- Example: Book Flight ---
async function bookFlight(flightId) {
  const token = getToken();
  if (!token) {
    alert("Please login first!");
    window.location.href = "login.html";
    return;
  }

  const seats = prompt("Enter number of seats:");
  if (!seats || isNaN(seats)) return;

  try {
    const res = await fetch(`${API_URL}/book`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ flight_id: flightId, seats: parseInt(seats) }),
    });

    const data = await res.json();
    alert(data.message || "Booking successful!");
  } catch (err) {
    console.error("❌ Error booking flight:", err);
  }
}
