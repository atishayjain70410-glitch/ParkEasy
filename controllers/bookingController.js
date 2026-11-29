const Booking = require("../models/Booking");
const ParkingLot = require("../models/ParkingLot");

// ===========================================
// CREATE BOOKING
// POST /api/bookings
// ===========================================
const createBooking = async (req, res) => {
    try {
        const {
            parkingLotId,
            slotId,
            startTime,
            endTime,
            vehicleNumber,
            vehicleType,
            paymentMethod
        } = req.body;

        // Validate required fields
        if (
            !parkingLotId ||
            !slotId ||
            !startTime ||
            !endTime ||
            !vehicleNumber
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required booking details."
            });
        }

        const start = new Date(startTime);
        const end = new Date(endTime);
        const now = new Date();

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking date or time."
            });
        }

        if (start <= now) {
            return res.status(400).json({
                success: false,
                message: "Booking start time must be in the future."
            });
        }

        if (end <= start) {
            return res.status(400).json({
                success: false,
                message: "End time must be after start time."
            });
        }

        // Calculate duration and cost
        const durationMilliseconds = end - start;
        const durationHours = Math.ceil(
            durationMilliseconds / (1000 * 60 * 60)
        );

        // Find parking lot
        const parkingLot = await ParkingLot.findById(parkingLotId);

        if (!parkingLot || !parkingLot.isActive) {
            return res.status(404).json({
                success: false,
                message: "Parking location not found."
            });
        }

        // Find selected slot
        const selectedSlot = parkingLot.slots.id(slotId);

        if (!selectedSlot) {
            return res.status(404).json({
                success: false,
                message: "Parking slot not found."
            });
        }

        if (selectedSlot.status === "occupied") {
            return res.status(409).json({
                success: false,
                message: "This parking slot is currently unavailable."
            });
        }

        // Check for overlapping bookings for this exact slot
        const conflictingBooking = await Booking.findOne({
            parkingLot: parkingLotId,
            slot: slotId,
            bookingStatus: "confirmed",
            startTime: { $lt: end },
            endTime: { $gt: start }
        });

        if (conflictingBooking) {
            return res.status(409).json({
                success: false,
                message: "This slot is already booked for the selected time."
            });
        }

        // Validate vehicle compatibility
        if (
            selectedSlot.slotType !== vehicleType &&
            selectedSlot.slotType !== "Disabled"
        ) {
            return res.status(400).json({
                success: false,
                message: `This slot is for ${selectedSlot.slotType} vehicles.`
            });
        }

        const pricePerHour = selectedSlot.pricePerHour;
        const totalAmount = durationHours * pricePerHour;

        // Create booking
        const booking = await Booking.create({
            user: req.user.id,
            parkingLot: parkingLot._id,
            slot: selectedSlot._id,
            slotNumber: selectedSlot.slotNumber,
            vehicleNumber,
            vehicleType,
            startTime: start,
            endTime: end,
            durationHours,
            pricePerHour,
            totalAmount,
            paymentMethod: paymentMethod || "None"
        });

        return res.status(201).json({
            success: true,
            message: "Parking booked successfully!",
            booking
        });

    } catch (error) {
        console.error("Create Booking Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create booking."
        });
    }
};


// ===========================================
// GET MY BOOKINGS
// GET /api/bookings/my
// ===========================================
const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({
            user: req.user.id
        })
            .populate("parkingLot", "name address city image")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error("Get My Bookings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch your bookings."
        });
    }
};


// ===========================================
// GET SINGLE BOOKING
// GET /api/bookings/:id
// ===========================================
const getBookingById = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate("parkingLot", "name address city image")
            .populate("user", "fullName email phone");

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found."
            });
        }

        // Users can only access their own bookings unless admin
        if (
            booking.user._id.toString() !== req.user.id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        return res.status(200).json({
            success: true,
            booking
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch booking."
        });
    }
};


// ===========================================
// CANCEL BOOKING
// PATCH /api/bookings/:id/cancel
// ===========================================
const cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found."
            });
        }

        // Only owner or admin can cancel
        if (
            booking.user.toString() !== req.user.id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot cancel this booking."
            });
        }

        if (booking.bookingStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Booking is already cancelled."
            });
        }

        if (booking.bookingStatus === "completed") {
            return res.status(400).json({
                success: false,
                message: "Completed bookings cannot be cancelled."
            });
        }

        if (booking.startTime <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Bookings cannot be cancelled after the start time."
            });
        }

        booking.bookingStatus = "cancelled";

        if (booking.paymentStatus === "paid") {
            booking.paymentStatus = "refunded";
        }

        await booking.save();

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully.",
            booking
        });

    } catch (error) {
        console.error("Cancel Booking Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to cancel booking."
        });
    }
};


// ===========================================
// GET ALL BOOKINGS (ADMIN)
// GET /api/bookings
// ===========================================
const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find()
            .populate("user", "fullName email")
            .populate("parkingLot", "name address city")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error("Get All Bookings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch all bookings."
        });
    }
};


module.exports = {
    createBooking,
    getMyBookings,
    getBookingById,
    cancelBooking,
    getAllBookings
};