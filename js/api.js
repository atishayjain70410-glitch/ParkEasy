/* =========================================
   PARKEASY - FRONTEND API CONNECTION
   Backend: Node.js + Express + MongoDB
========================================= */

(function () {
    const API_BASE_URL = "http://localhost:5000/api";

    // -------------------------------
    // TOKEN MANAGEMENT
    // -------------------------------

    function getToken() {
        return localStorage.getItem("parkeasy_token");
    }

    function saveToken(token) {
        localStorage.setItem("parkeasy_token", token);
    }

    function removeToken() {
        localStorage.removeItem("parkeasy_token");
        localStorage.removeItem("parkeasy_user");
    }

    // -------------------------------
    // USER MANAGEMENT
    // -------------------------------

    function saveUser(user) {
        localStorage.setItem("parkeasy_user", JSON.stringify(user));
    }

    function getSavedUser() {
        try {
            return JSON.parse(localStorage.getItem("parkeasy_user")) || null;
        } catch {
            return null;
        }
    }

    // -------------------------------
    // CENTRAL API REQUEST
    // -------------------------------

    async function request(endpoint, options = {}) {
        const token = getToken();

        const headers = {
            ...(options.headers || {})
        };

        if (!(options.body instanceof FormData)) {
            headers["Content-Type"] = "application/json";
        }

        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        let data;

        try {
            data = await response.json();
        } catch {
            data = {};
        }

        if (!response.ok) {
            const errorMessage =
                data.message || `Request failed (${response.status})`;

            // Clear invalid authentication
            if (response.status === 401) {
                removeToken();
            }

            throw new Error(errorMessage);
        }

        return data;
    }

    // -------------------------------
    // AUTH API
    // -------------------------------

    async function register(userData) {
        const result = await request("/auth/register", {
            method: "POST",
            body: JSON.stringify(userData)
        });

        if (result.token) {
            saveToken(result.token);
        }

        if (result.user) {
            saveUser(result.user);
        }

        return result;
    }

    async function login(credentials) {
        const result = await request("/auth/login", {
            method: "POST",
            body: JSON.stringify(credentials)
        });

        if (result.token) {
            saveToken(result.token);
        }

        if (result.user) {
            saveUser(result.user);
        }

        return result;
    }

    async function getMe() {
        const result = await request("/auth/me");

        if (result.user) {
            saveUser(result.user);
        }

        return result;
    }

    async function updateProfile(profileData) {
        const result = await request("/auth/profile", {
            method: "PUT",
            body: JSON.stringify(profileData)
        });

        if (result.user) {
            saveUser(result.user);
        }

        return result;
    }

    function logout() {
        removeToken();
        window.location.href = "login.html";
    }

    // -------------------------------
    // PARKING LOT API
    // -------------------------------

    async function getParkingLots(filters = {}) {
        const query = new URLSearchParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                query.append(key, value);
            }
        });

        const queryString = query.toString();

        return request(
            `/parking${queryString ? `?${queryString}` : ""}`
        );
    }

    async function getParkingLot(id) {
        return request(`/parking/${id}`);
    }

    async function getParkingSlots(id, filters = {}) {
        const query = new URLSearchParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                query.append(key, value);
            }
        });

        const queryString = query.toString();

        return request(
            `/parking/${id}/slots${queryString ? `?${queryString}` : ""}`
        );
    }

    // -------------------------------
    // BOOKING API
    // -------------------------------

    async function createBooking(bookingData) {
        return request("/bookings", {
            method: "POST",
            body: JSON.stringify(bookingData)
        });
    }

    async function getMyBookings() {
        return request("/bookings/my");
    }

    async function getBooking(id) {
        return request(`/bookings/${id}`);
    }

    async function cancelBooking(id) {
        return request(`/bookings/${id}/cancel`, {
            method: "PATCH"
        });
    }

    // -------------------------------
    // EXPORT API TO THE FRONTEND
    // -------------------------------

    window.ParkEasyAPI = {
        API_BASE_URL,

        request,

        // Authentication
        register,
        login,
        getMe,
        updateProfile,
        logout,

        // Token
        getToken,
        saveToken,
        removeToken,

        // User
        saveUser,
        getSavedUser,

        // Parking
        getParkingLots,
        getParkingLot,
        getParkingSlots,

        // Bookings
        createBooking,
        getMyBookings,
        getBooking,
        cancelBooking
    };

    console.log("ParkEasy API helper initialized");
})();