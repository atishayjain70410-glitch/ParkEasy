// ======================================
// PARKEASY PARKING API
// ======================================

const PARKING_API_URL = "http://localhost:5000/api/parking";

// Get all parking lots
async function fetchParkingLots(filters = {}) {
    try {
        const queryParams = new URLSearchParams();

        if (filters.search) queryParams.append("search", filters.search);
        if (filters.city) queryParams.append("city", filters.city);
        if (filters.category) queryParams.append("category", filters.category);
        if (filters.type) queryParams.append("type", filters.type);

        const url = queryParams.toString()
            ? `${PARKING_API_URL}?${queryParams}`
            : PARKING_API_URL;

        const response = await fetch(url);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load parking lots.");
        }

        return result.parkingLots || [];

    } catch (error) {
        console.error("Parking API Error:", error);
        return [];
    }
}

// Get a particular parking lot
async function fetchParkingLotById(lotId) {
    try {
        const response = await fetch(`${PARKING_API_URL}/${lotId}`);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Parking lot not found.");
        }

        return result.parkingLot;

    } catch (error) {
        console.error("Parking Lot Error:", error);
        return null;
    }
}

// Get slots for a particular parking lot
async function fetchParkingSlots(lotId, filters = {}) {
    try {
        const queryParams = new URLSearchParams();

        if (filters.type) queryParams.append("type", filters.type);
        if (filters.status) queryParams.append("status", filters.status);

        const url = queryParams.toString()
            ? `${PARKING_API_URL}/${lotId}/slots?${queryParams}`
            : `${PARKING_API_URL}/${lotId}/slots`;

        const response = await fetch(url);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load slots.");
        }

        return result.slots || [];

    } catch (error) {
        console.error("Parking Slots Error:", error);
        return [];
    }
}

// Utility: Format price
function formatParkingPrice(price) {
    return `₹${Number(price || 0).toLocaleString("en-IN")}`;
}

// Utility: Calculate availability percentage
function getAvailabilityPercentage(lot) {
    const total = Number(lot.totalSlots || 0);
    const available = Number(lot.availableSlots || 0);

    if (total === 0) return 0;

    return Math.round((available / total) * 100);
}