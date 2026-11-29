const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const parkingRoutes = require("./routes/parkingRoutes");
const bookingRoutes = require("./routes/bookingRoutes");

const app = express();

// Connect database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Home route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to ParkEasy Backend!",
        project: "Smart Parking Management System",
        version: "1.0.0",
        status: "Running"
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "ParkEasy API is working!",
        database: "MongoDB",
        timestamp: new Date()
    });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/parking", parkingRoutes);
app.use("/api/bookings", bookingRoutes);

// Not found
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("");
    console.log("==================================");
    console.log("      PARKEASY BACKEND");
    console.log("==================================");
    console.log(`Server: http://localhost:${PORT}`);
    console.log("Auth:     /api/auth");
    console.log("Parking:  /api/parking");
    console.log("Bookings: /api/bookings");
    console.log("==================================");
});