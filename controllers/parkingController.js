const ParkingLot = require("../models/ParkingLot");
const Booking = require("../models/Booking");

// ==========================================
// GET ALL PARKING LOTS
// ==========================================

const getParkingLots = async (req, res) => {
    try {
        const { search, city, category, type } = req.query;

        let query = { isActive: true };

        if (search) {
            query.$or = [
                { name: new RegExp(search, "i") },
                { address: new RegExp(search, "i") },
                { city: new RegExp(search, "i") }
            ];
        }

        if (city) {
            query.city = new RegExp(city, "i");
        }

        if (category) {
            query.category = category;
        }

        const parkingLots = await ParkingLot.find(query);

        const formattedParkingLots = parkingLots.map(lot => {
            let slots = lot.slots;

            if (type) {
                slots = slots.filter(slot => slot.slotType === type);
            }

            const totalSlots = slots.length;
            const availableSlots = slots.filter(
                slot => slot.status === "available"
            ).length;
            const occupiedSlots = slots.filter(
                slot => slot.status === "occupied"
            ).length;

            return {
                ...lot.toJSON(),
                totalSlots,
                availableSlots,
                occupiedSlots
            };
        });

        return res.status(200).json({
            success: true,
            count: formattedParkingLots.length,
            parkingLots: formattedParkingLots
        });

    } catch (error) {
        console.error("Get Parking Lots Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch parking lots."
        });
    }
};


// ==========================================
// GET SINGLE PARKING LOT
// ==========================================

const getParkingLotById = async (req, res) => {
    try {
        const { id } = req.params;

        const parkingLot = await ParkingLot.findById(id);

        if (!parkingLot || !parkingLot.isActive) {
            return res.status(404).json({
                success: false,
                message: "Parking lot not found."
            });
        }

        return res.status(200).json({
            success: true,
            parkingLot
        });

    } catch (error) {
        console.error("Get Parking Lot Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch parking lot."
        });
    }
};


// ==========================================
// GET PARKING SLOTS
// ==========================================

const getParkingSlots = async (req, res) => {
    try {
        const { id } = req.params;
        const { type, status } = req.query;

        const parkingLot = await ParkingLot.findById(id);

        if (!parkingLot || !parkingLot.isActive) {
            return res.status(404).json({
                success: false,
                message: "Parking lot not found."
            });
        }

        let slots = parkingLot.slots;

        if (type) {
            slots = slots.filter(slot => slot.slotType === type);
        }

        if (status) {
            slots = slots.filter(slot => slot.status === status);
        }

        return res.status(200).json({
            success: true,
            count: slots.length,
            slots
        });

    } catch (error) {
        console.error("Get Parking Slots Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch parking slots."
        });
    }
};


// ==========================================
// CHECK SLOT AVAILABILITY FOR TIME RANGE
// ==========================================

const getSlotAvailability = async (req, res) => {
    try {
        const { id } = req.params;
        const { startTime, endTime, type } = req.query;

        if (!startTime || !endTime) {
            return res.status(400).json({
                success: false,
                message: "Please provide startTime and endTime."
            });
        }

        const start = new Date(startTime);
        const end = new Date(endTime);

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid date/time format."
            });
        }

        if (start <= new Date()) {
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

        const parkingLot = await ParkingLot.findById(id);

        if (!parkingLot || !parkingLot.isActive) {
            return res.status(404).json({
                success: false,
                message: "Parking lot not found."
            });
        }

        // Find bookings that overlap the requested time range
        const overlappingBookings = await Booking.find({
            parkingLot: id,
            bookingStatus: "confirmed",
            startTime: { $lt: end },
            endTime: { $gt: start }
        }).select("slot");

        const bookedSlotIds = overlappingBookings.map(booking =>
            booking.slot.toString()
        );

        // Filter slots by requested vehicle type
        let slots = parkingLot.slots.filter(slot => {
            if (type && slot.slotType !== type) {
                return false;
            }

            return slot.status !== "occupied";
        });

        // Mark slots as available or booked
        const formattedSlots = slots.map(slot => {
            const slotId = slot._id.toString();
            const isBooked = bookedSlotIds.includes(slotId);

            return {
                _id: slot._id,
                slotNumber: slot.slotNumber,
                slotType: slot.slotType,
                pricePerHour: slot.pricePerHour,
                status: isBooked ? "booked" : "available",
                available: !isBooked
            };
        });

        const availableCount = formattedSlots.filter(
            slot => slot.available
        ).length;

        return res.status(200).json({
            success: true,
            parkingLot: parkingLot.name,
            requestedStartTime: start,
            requestedEndTime: end,
            totalSlots: formattedSlots.length,
            availableSlots: availableCount,
            slots: formattedSlots
        });

    } catch (error) {
        console.error("Slot Availability Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to check slot availability."
        });
    }
};


// ==========================================
// CREATE PARKING LOT (ADMIN)
// ==========================================

const createParkingLot = async (req, res) => {
    try {
        const {
            name,
            address,
            city,
            description,
            category,
            image,
            openingTime,
            closingTime,
            isOpen24Hours,
            rating,
            amenities,
            slots,
            carSlots,
            bikeSlots,
            evSlots,
            totalSlots,
            pricePerHour
        } = req.body;

        if (!name || !address || !city) {
            return res.status(400).json({
                success: false,
                message: "Name, address and city are required."
            });
        }

        let generatedSlots = slots || [];

        // Generate slots automatically if slots array is not supplied
        if (!slots || slots.length === 0) {
            generatedSlots = [];

            const createSlots = (prefix, count, slotType, price) => {
                return Array.from({ length: count }, (_, index) => ({
                    slotNumber: `${prefix}${String(index + 1).padStart(2, "0")}`,
                    slotType,
                    status: "available",
                    pricePerHour: price
                }));
            };

            generatedSlots.push(
                ...createSlots("C", carSlots || 0, "Car", pricePerHour || 0),
                ...createSlots("B", bikeSlots || 0, "Bike", pricePerHour || 0),
                ...createSlots("EV", evSlots || 0, "EV", pricePerHour || 0)
            );

            // If only totalSlots is supplied, create car slots
            if (
                generatedSlots.length === 0 &&
                totalSlots &&
                totalSlots > 0
            ) {
                generatedSlots = createSlots(
                    "C",
                    totalSlots,
                    "Car",
                    pricePerHour || 0
                );
            }
        }

        const parkingLot = await ParkingLot.create({
            name,
            address,
            city,
            description,
            category,
            image,
            openingTime,
            closingTime,
            isOpen24Hours,
            rating,
            amenities,
            slots: generatedSlots
        });

        return res.status(201).json({
            success: true,
            message: "Parking lot created successfully.",
            parkingLot
        });

    } catch (error) {
        console.error("Create Parking Lot Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create parking lot."
        });
    }
};


// ==========================================
// UPDATE PARKING LOT (ADMIN)
// ==========================================

const updateParkingLot = async (req, res) => {
    try {
        const { id } = req.params;

        const allowedFields = [
            "name",
            "address",
            "city",
            "description",
            "category",
            "image",
            "openingTime",
            "closingTime",
            "isOpen24Hours",
            "rating",
            "amenities",
            "slots"
        ];

        const updates = {};

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const parkingLot = await ParkingLot.findByIdAndUpdate(
            id,
            updates,
            {
                new: true,
                runValidators: true
            });

        if (!parkingLot || !parkingLot.isActive) {
            return res.status(404).json({
                success: false,
                message: "Parking lot not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Parking lot updated successfully.",
            parkingLot
        });

    } catch (error) {
        console.error("Update Parking Lot Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update parking lot."
        });
    }
};


// ==========================================
// DELETE PARKING LOT (ADMIN)
// ==========================================

const deleteParkingLot = async (req, res) => {
    try {
        const { id } = req.params;

        const parkingLot = await ParkingLot.findById(id);

        if (!parkingLot || !parkingLot.isActive) {
            return res.status(404).json({
                success: false,
                message: "Parking lot not found."
            });
        }

        parkingLot.isActive = false;

        await parkingLot.save();

        return res.status(200).json({
            success: true,
            message: "Parking lot deleted successfully."
        });

    } catch (error) {
        console.error("Delete Parking Lot Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete parking lot."
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getParkingLots,
    getParkingLotById,
    getParkingSlots,
    getSlotAvailability,
    createParkingLot,
    updateParkingLot,
    deleteParkingLot
};