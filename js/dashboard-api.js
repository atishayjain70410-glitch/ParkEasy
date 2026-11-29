// ==========================================
// PARKEASY DASHBOARD API
// ==========================================

const DASHBOARD_API_URL = "http://localhost:5000/api";

// Fetch dashboard parking data
async function loadDashboardParkingData() {
    try {
        const response = await fetch(`${DASHBOARD_API_URL}/parking`);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to load dashboard data.");
        }

        const parkingLots = result.parkingLots || [];

        const totalParkingLots = parkingLots.length;

        const totalSlots = parkingLots.reduce(
            (total, lot) => total + Number(lot.totalSlots || 0),
            0
        );

        const availableSlots = parkingLots.reduce(
            (total, lot) => total + Number(lot.availableSlots || 0),
            0
        );

        const occupiedSlots = parkingLots.reduce(
            (total, lot) => total + Number(lot.occupiedSlots || 0),
            0
        );

        return {
            parkingLots,
            totalParkingLots,
            totalSlots,
            availableSlots,
            occupiedSlots,
            occupancyRate: totalSlots > 0
                ? Math.round((occupiedSlots / totalSlots) * 100)
                : 0
        };

    } catch (error) {
        console.error("Dashboard API Error:", error);

        return {
            parkingLots: [],
            totalParkingLots: 0,
            totalSlots: 0,
            availableSlots: 0,
            occupiedSlots: 0,
            occupancyRate: 0,
            error: error.message
        };
    }
}

// Load dashboard booking data for logged-in user
async function loadDashboardBookingData() {
    try {
        const token = localStorage.getItem("parkeasyToken");

        if (!token) {
            return {
                bookings: [],
                totalBookings: 0,
                activeBookings: 0
            };
        }

        const response = await fetch(`${DASHBOARD_API_URL}/bookings/my`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to load bookings.");
        }

        const bookings = result.bookings || [];

        const activeBookings = bookings.filter(
            booking => booking.bookingStatus === "confirmed"
        );

        return {
            bookings,
            totalBookings: bookings.length,
            activeBookings: activeBookings.length
        };

    } catch (error) {
        console.error("Dashboard Booking Error:", error);

        return {
            bookings: [],
            totalBookings: 0,
            activeBookings: 0,
            error: error.message
        };
    }
}

// Combined dashboard data
async function getParkEasyDashboardData() {
    const [parkingData, bookingData] = await Promise.all([
        loadDashboardParkingData(),
        loadDashboardBookingData()
    ]);

    return {
        ...parkingData,
        ...bookingData
    };
}

// Find popular parking lots
function getPopularParkingLots(parkingLots, limit = 3) {
    return [...parkingLots]
        .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
        .slice(0, limit);
}

// Format parking data for dashboard cards
function getParkingLotCardData(lot) {
    return {
        id: lot._id,
        name: lot.name,
        address: lot.address,
        city: lot.city,
        category: lot.category,
        rating: lot.rating || 0,
        totalSlots: lot.totalSlots || 0,
        availableSlots: lot.availableSlots || 0,
        occupiedSlots: lot.occupiedSlots || 0,
        availabilityPercent: lot.totalSlots
            ? Math.round((lot.availableSlots / lot.totalSlots) * 100)
            : 0,
        amenities: lot.amenities || [],
        image: lot.image || "",
        isOpen24Hours: lot.isOpen24Hours || false,
        openingTime: lot.openingTime || "",
        closingTime: lot.closingTime || ""
    };
}