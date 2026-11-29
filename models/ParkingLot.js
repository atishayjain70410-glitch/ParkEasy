const mongoose = require("mongoose");

const parkingSlotSchema = new mongoose.Schema(
    {
        slotNumber: {
            type: String,
            required: true
        },

        slotType: {
            type: String,
            enum: ["Car", "Bike", "EV", "Disabled"],
            default: "Car"
        },

        status: {
            type: String,
            enum: ["available", "occupied", "reserved"],
            default: "available"
        },

        pricePerHour: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    { _id: true }
);

const parkingLotSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        address: {
            type: String,
            required: true,
            trim: true
        },

        city: {
            type: String,
            default: "Gurugram"
        },

        description: {
            type: String,
            default: ""
        },

        category: {
            type: String,
            enum: ["Mall", "Commercial", "Airport", "Hospital", "Public", "Other"],
            default: "Public"
        },

        image: {
            type: String,
            default: ""
        },

        openingTime: {
            type: String,
            default: "06:00 AM"
        },

        closingTime: {
            type: String,
            default: "11:00 PM"
        },

        isOpen24Hours: {
            type: Boolean,
            default: false
        },

        rating: {
            type: Number,
            default: 4.0,
            min: 0,
            max: 5
        },

        slots: [parkingSlotSchema],

        amenities: {
            type: [String],
            default: []
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

// Virtual fields for slot statistics
parkingLotSchema.virtual("totalSlots").get(function () {
    return this.slots.length;
});

parkingLotSchema.virtual("availableSlots").get(function () {
    return this.slots.filter(slot => slot.status === "available").length;
});

parkingLotSchema.virtual("occupiedSlots").get(function () {
    return this.slots.filter(slot => slot.status === "occupied").length;
});

parkingLotSchema.set("toJSON", { virtuals: true });
parkingLotSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("ParkingLot", parkingLotSchema);