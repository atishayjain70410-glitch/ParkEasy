// ==========================================
// PARKEASY SETTINGS API
// ==========================================

const SETTINGS_API_URL = "http://localhost:5000/api/auth/settings";

async function settingsApiRequest(endpoint = "", options = {}) {
    const token = localStorage.getItem("parkeasyToken");

    if (!token) {
        throw new Error("Please login first.");
    }

    const response = await fetch(`${SETTINGS_API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Settings request failed.");
    }

    return result;
}

// Get saved settings
async function getParkEasySettings() {
    const result = await settingsApiRequest();

    if (result.preferences) {
        localStorage.setItem(
            "parkeasyPreferences",
            JSON.stringify(result.preferences)
        );
    }

    return result.preferences;
}

// Update settings
async function updateParkEasySettings(settings) {
    const result = await settingsApiRequest("", {
        method: "PUT",
        body: JSON.stringify(settings)
    });

    if (result.preferences) {
        localStorage.setItem(
            "parkeasyPreferences",
            JSON.stringify(result.preferences)
        );
    }

    return result.preferences;
}

// Get locally saved preferences
function getLocalParkEasySettings() {
    try {
        return JSON.parse(
            localStorage.getItem("parkeasyPreferences") || "null"
        );
    } catch (error) {
        return null;
    }
}