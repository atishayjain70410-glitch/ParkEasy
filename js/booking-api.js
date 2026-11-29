// ==========================================
// PARKEASY BOOKING API
// ==========================================

const BOOKING_API_URL = "http://localhost:5000/api/bookings";

// Get authentication token
function getParkEasyToken() {
    return localStorage.getItem("parkeasyToken");
}

// API request helper
async function bookingApiRequest(endpoint, options = {}) {
    const token = getParkEasyToken();

    const response = await fetch(`${BOOKING_API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {})
        }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Booking API request failed.");
    }

    return result;
}

// Get current user's bookings
async function fetchMyBookings() {
    const result = await bookingApiRequest("/my");
    return result.bookings || [];
}

// Get one booking by ID
async function fetchBookingById(bookingId) {
    const result = await bookingApiRequest(`/${bookingId}`);
    return result.booking;
}

// Create new booking
async function createParkingBooking(bookingData) {
    const result = await bookingApiRequest("/", {
        method: "POST",
        body: JSON.stringify(bookingData)
    });

    return result.booking;
}

// Cancel a booking
async function cancelParkingBooking(bookingId) {
    const result = await bookingApiRequest(`/${bookingId}/cancel`, {
        method: "PATCH"
    });

    return result.booking;
}

// Format date/time for display
function formatBookingDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function formatBookingTime(date) {
    return new Date(date).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Format booking amount
function formatBookingAmount(amount) {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}