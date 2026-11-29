// ==========================================
// PARKEASY SESSION MANAGEMENT
// ==========================================

const SESSION_API = "http://localhost:5000/api";

function getToken() {
    return localStorage.getItem("parkeasyToken");
}

function getStoredUser() {
    try {
        return JSON.parse(localStorage.getItem("parkeasyUser") || "null");
    } catch (error) {
        return null;
    }
}

function saveSession(token, user) {
    localStorage.setItem("parkeasyToken", token);
    localStorage.setItem("parkeasyUser", JSON.stringify(user));
}

function clearSession() {
    localStorage.removeItem("parkeasyToken");
    localStorage.removeItem("parkeasyUser");
}

// ==========================================
// VERIFY USER SESSION WITH BACKEND
// ==========================================

async function verifySession() {
    const token = getToken();

    if (!token) {
        return {
            authenticated: false,
            user: null
        };
    }

    try {
        const response = await fetch(`${SESSION_API}/auth/me`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            clearSession();

            return {
                authenticated: false,
                user: null
            };
        }

        const user = result.user;

        localStorage.setItem("parkeasyUser", JSON.stringify(user));

        return {
            authenticated: true,
            user
        };

    } catch (error) {
        console.error("Session Verification Error:", error);

        return {
            authenticated: false,
            user: getStoredUser()
        };
    }
}

// ==========================================
// PROTECT DASHBOARD PAGES
// ==========================================

async function protectPage() {
    const session = await verifySession();

    if (!session.authenticated) {
        window.location.href = "login.html";
        return false;
    }

    return true;
}

// ==========================================
// LOGOUT
// ==========================================

function logoutParkEasy() {
    clearSession();
    window.location.href = "login.html";
}

// ==========================================
// DISPLAY USER INFORMATION
// ==========================================

function updateUserInformation(user = getStoredUser()) {
    if (!user) return;

    const nameElements = document.querySelectorAll(
        "[data-user-name], .user-name, #userName, #profileName"
    );

    nameElements.forEach(element => {
        element.textContent = user.fullName || "ParkEasy User";
    });

    const emailElements = document.querySelectorAll(
        "[data-user-email], .user-email, #userEmail, #profileEmail"
    );

    emailElements.forEach(element => {
        element.textContent = user.email || "";
    });

    const avatarElements = document.querySelectorAll(
        "[data-user-avatar], #userAvatar"
    );

    avatarElements.forEach(element => {
        const initials = (user.fullName || "User")
            .split(" ")
            .filter(Boolean)
            .map(word => word[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();

        element.textContent = initials;
    });
}

// ==========================================
// AUTOMATIC SESSION CHECK
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    const currentPage = window.location.pathname.toLowerCase();

    const isLoginPage = currentPage.includes("login");
    const isRegisterPage = currentPage.includes("register");

    // Dashboard/application pages
    if (!isLoginPage && !isRegisterPage) {
        const authenticated = await protectPage();

        if (!authenticated) return;

        updateUserInformation();
    }

    // If user is already logged in, redirect away from login/register
    if (isLoginPage || isRegisterPage) {
        const token = getToken();

        if (token) {
            const session = await verifySession();

            if (session.authenticated) {
                window.location.href = "index.html";
            }
        }
    }

    // Attach logout to buttons/elements with logout attribute
    document.querySelectorAll("[data-logout]").forEach(element => {
        element.addEventListener("click", logoutParkEasy);
    });
});