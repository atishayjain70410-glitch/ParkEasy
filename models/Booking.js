const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        parkingLot: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ParkingLot",
            required: true
        },

        slot: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        slotNumber: {
            type: String,
            required: true
        },

        vehicleNumber: {
            type: String,
            required: true,
            trim: true,
            uppercase: true
        },

        vehicleType: {
            type: String,
            enum: ["Car", "Bike", "Scooter", "Other", "EV"],
            default: "Car"
        },

        startTime: {
            type: Date,
            required: true
        },

        endTime: {
            type: Date,
            required: true
        },

        durationHours: {
            type: Number,
            required: true,
            min: 1
        },

        pricePerHour: {
            type: Number,
            required: true,
            min: 0
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },

        bookingStatus: {
            type: String,
            enum: ["confirmed", "cancelled", "completed"],
            default: "confirmed"
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "refunded"],
            default: "pending"
        },

        paymentMethod: {
            type: String,
            enum: ["Cash", "Online", "Card", "UPI", "None"],
            default: "None"
        },

        bookingReference: {
            type: String,
            unique: true
        }
    },
    {
        timestamps: true
    }
);

// Generate unique booking reference
bookingSchema.pre("validate", function () {
    if (!this.bookingReference) {
        this.bookingReference =
            "PE-" +
            Date.now().toString().slice(-8) +
            "-" +
            Math.floor(1000 + Math.random() * 9000);
    }
});

module.exports = mongoose.model("Booking", bookingSchema);