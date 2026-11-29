const User = require("../models/user");

// ==========================================
// GET USER SETTINGS
// ==========================================

const getSettings = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            preferences: user.preferences
        });

    } catch (error) {
        console.error("Get Settings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch settings."
        });
    }
};


// ==========================================
// UPDATE USER SETTINGS
// ==========================================

const updateSettings = async (req, res) => {
    try {
        const {
            notifications,
            theme,
            language,
            preferredVehicleType
        } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // Update only provided settings
        if (notifications && typeof notifications === "object") {
            if (typeof notifications.bookingUpdates === "boolean") {
                user.preferences.notifications.bookingUpdates =
                    notifications.bookingUpdates;
            }

            if (typeof notifications.promotionalOffers === "boolean") {
                user.preferences.notifications.promotionalOffers =
                    notifications.promotionalOffers;
            }

            if (typeof notifications.reminders === "boolean") {
                user.preferences.notifications.reminders =
                    notifications.reminders;
            }
        }

        if (theme !== undefined) {
            if (!["light", "dark", "system"].includes(theme)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid theme preference."
                });
            }

            user.preferences.theme = theme;
        }

        if (language !== undefined) {
            if (!["English", "Hindi"].includes(language)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid language preference."
                });
            }

            user.preferences.language = language;
        }

        if (preferredVehicleType !== undefined) {
            const allowedVehicles = ["Car", "Bike", "Scooter", "Other", ""];

            if (!allowedVehicles.includes(preferredVehicleType)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid preferred vehicle type."
                });
            }

            user.preferences.preferredVehicleType = preferredVehicleType;
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Settings updated successfully.",
            preferences: user.preferences
        });

    } catch (error) {
        console.error("Update Settings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update settings."
        });
    }
};

module.exports = {
    getSettings,
    updateSettings
};