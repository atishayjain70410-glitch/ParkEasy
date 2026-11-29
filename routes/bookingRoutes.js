const express = require("express");
const router = express.Router();

const {
    createBooking,
    getMyBookings,
    getBookingById,
    cancelBooking,
    getAllBookings
} = require("../controllers/bookingController");

const {
    protect,
    adminOnly
} = require("../middleware/authMiddleware");

// All booking routes require authentication
router.use(protect);

// User routes
router.post("/", createBooking);
router.get("/my", getMyBookings);
router.patch("/:id/cancel", cancelBooking);
router.get("/:id", getBookingById);

// Admin route
router.get("/", adminOnly, getAllBookings);

module.exports = router;