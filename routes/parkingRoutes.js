const express = require("express");
const router = express.Router();

const {
    getParkingLots,
    getParkingLotById,
    createParkingLot,
    updateParkingLot,
    deleteParkingLot,
    getParkingSlots
} = require("../controllers/parkingController");

const {
    protect,
    adminOnly
} = require("../middleware/authMiddleware");

// Public routes
router.get("/", getParkingLots);
router.get("/:id", getParkingLotById);
router.get("/:id/slots", getParkingSlots);

// Admin-only routes
router.post("/", protect, adminOnly, createParkingLot);
router.put("/:id", protect, adminOnly, updateParkingLot);
router.delete("/:id", protect, adminOnly, deleteParkingLot);

module.exports = router;