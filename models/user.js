const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 60
        },

        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },

        phone: {
            type: String,
            trim: true,
            default: ""
        },

        password: {
            type: String,
            required: true,
            select: false
        },

        vehicleType: {
            type: String,
            enum: ["Car", "Bike", "Scooter", "Other", ""],
            default: ""
        },

        vehicleNumber: {
            type: String,
            trim: true,
            uppercase: true,
            default: ""
        },

        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },

        isActive: {
            type: Boolean,
            default: true
        },

        // ==================================
        // USER PREFERENCES / SETTINGS
        // ==================================

        preferences: {
            notifications: {
                bookingUpdates: {
                    type: Boolean,
                    default: true
                },
                promotionalOffers: {
                    type: Boolean,
                    default: false
                },
                reminders: {
                    type: Boolean,
                    default: true
                }
            },

            theme: {
                type: String,
                enum: ["light", "dark", "system"],
                default: "light"
            },

            language: {
                type: String,
                enum: ["English", "Hindi"],
                default: "English"
            },

            preferredVehicleType: {
                type: String,
                enum: ["Car", "Bike", "Scooter", "Other", ""],
                default: ""
            }
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);