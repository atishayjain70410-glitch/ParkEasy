// ==========================================
// PARKEASY PROFILE API
// ==========================================

const PROFILE_API_URL = "http://localhost:5000/api/auth";

// Get authentication token
function getProfileToken() {
    return localStorage.getItem("parkeasyToken");
}

// Central profile request function
async function profileApiRequest(endpoint, options = {}) {
    const token = getProfileToken();

    if (!token) {
        throw new Error("Please login to access your profile.");
    }

    const response = await fetch(`${PROFILE_API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Profile request failed.");
    }

    return result;
}

// ==========================================
// GET PROFILE
// ==========================================

async function getMyProfile() {
    const result = await profileApiRequest("/me");

    if (result.user) {
        localStorage.setItem(
            "parkeasyUser",
            JSON.stringify(result.user)
        );
    }

    return result.user;
}

// ==========================================
// UPDATE PROFILE
// ==========================================

async function updateMyProfile(profileData) {
    const result = await profileApiRequest("/profile", {
        method: "PUT",
        body: JSON.stringify(profileData)
    });

    if (result.user) {
        localStorage.setItem(
            "parkeasyUser",
            JSON.stringify(result.user)
        );
    }

    return result.user;
}

// ==========================================
// PROFILE DATA HELPERS
// ==========================================

function getLocalProfile() {
    try {
        return JSON.parse(
            localStorage.getItem("parkeasyUser") || "null"
        );
    } catch (error) {
        return null;
    }
}

function getProfileInitials(fullName = "") {
    return fullName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map(word => word.charAt(0))
        .slice(0, 2)
        .join("")
        .toUpperCase() || "U";
}

// ==========================================
// POPULATE PROFILE FORM
// ==========================================

async function populateProfileForm() {
    try {
        const user = await getMyProfile();

        if (!user) return null;

        const fields = {
            fullName: user.fullName || "",
            email: user.email || "",
            phone: user.phone || "",
            vehicleType: user.vehicleType || "",
            vehicleNumber: user.vehicleNumber || ""
        };

        Object.entries(fields).forEach(([key, value]) => {
            const selectors = [
                `[name="${key}"]`,
                `#${key}`
            ];

            selectors.forEach(selector => {
                const element = document.querySelector(selector);

                if (element && "value" in element) {
                    element.value = value;
                }
            });
        });

        document.querySelectorAll(
            "[data-profile-name], #profileName"
        ).forEach(element => {
            element.textContent = user.fullName || "";
        });

        document.querySelectorAll(
            "[data-profile-email], #profileEmail"
        ).forEach(element => {
            element.textContent = user.email || "";
        });

        document.querySelectorAll(
            "[data-profile-initials], #profileAvatar"
        ).forEach(element => {
            element.textContent = getProfileInitials(user.fullName);
        });

        return user;

    } catch (error) {
        console.error("Populate Profile Error:", error);
        throw error;
    }
}

// ==========================================
// HANDLE PROFILE FORM SUBMISSION
// ==========================================

async function handleProfileUpdate(form) {
    const profileData = {
        fullName: form.querySelector('[name="fullName"]')?.value.trim() || "",
        phone: form.querySelector('[name="phone"]')?.value.trim() || "",
        vehicleType: form.querySelector('[name="vehicleType"]')?.value || "",
        vehicleNumber: form.querySelector('[name="vehicleNumber"]')?.value.trim().toUpperCase() || ""
    };

    const submitButton = form.querySelector(
        'button[type="submit"], input[type="submit"]'
    );

    const originalText = submitButton
        ? submitButton.textContent
        : "";

    try {
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Saving...";
        }

        const updatedUser = await updateMyProfile(profileData);

        if (typeof showToast === "function") {
            showToast("Profile updated successfully!", "success");
        } else {
            alert("Profile updated successfully!");
        }

        if (updatedUser) {
            document.querySelectorAll(
                "[data-profile-name], #profileName"
            ).forEach(element => {
                element.textContent = updatedUser.fullName || "";
            });
        }

        return updatedUser;

    } catch (error) {
        if (typeof showToast === "function") {
            showToast(error.message, "error");
        } else {
            alert(error.message);
        }

        throw error;

    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = originalText || "Save Changes";
        }
    }
}

// ==========================================
// AUTOMATIC PROFILE PAGE INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
    const profileForm = document.querySelector(
        "#profileForm, form[data-profile-form]"
    );

    if (!profileForm) return;

    populateProfileForm().catch(error => {
        console.error("Profile initialization failed:", error);
    });

    profileForm.addEventListener("submit", async event => {
        event.preventDefault();

        try {
            await handleProfileUpdate(profileForm);
        } catch (error) {
            console.error("Profile update failed:", error);
        }
    });
});