const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getMe,
    updateProfile
} = require("../controllers/authController");

const {
    getSettings,
    updateSettings
} = require("../controllers/settingsController");

const { protect } = require("../middleware/authMiddleware");

// Authentication
router.post("/register", registerUser);
router.post("/login", loginUser);

// User profile
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

// User settings
router.get("/settings", protect, getSettings);
router.put("/settings", protect, updateSettings);

module.exports = router;