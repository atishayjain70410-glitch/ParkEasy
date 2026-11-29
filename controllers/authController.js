const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Generate JWT Token
const generateToken = (userId) => {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );
};

// ===============================
// REGISTER USER
// POST /api/auth/register
// ===============================
const registerUser = async (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            password,
            vehicleType,
            vehicleNumber
        } = req.body;

        // Required fields validation
        if (!fullName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required."
            });
        }

        // Password length validation
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters long."
            });
        }

        // Check existing user
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create new user
        const user = await User.create({
            fullName,
            email: email.toLowerCase().trim(),
            phone,
            password: hashedPassword,
            vehicleType,
            vehicleNumber
        });

        // Generate token
        const token = generateToken(user._id);

        return res.status(201).json({
            success: true,
            message: "Registration successful!",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                vehicleType: user.vehicleType,
                vehicleNumber: user.vehicleNumber,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Registration Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error during registration."
        });
    }
};

// ===============================
// LOGIN USER
// POST /api/auth/login
// ===============================
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        // Find user and include password
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Check account status
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "This account has been disabled."
            });
        }

        // Verify password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Generate token
        const token = generateToken(user._id);

        return res.status(200).json({
            success: true,
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                vehicleType: user.vehicleType,
                vehicleNumber: user.vehicleNumber,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error during login."
        });
    }
};

// ===============================
// GET LOGGED-IN USER
// GET /api/auth/me
// ===============================
const getMe = async (req, res) => {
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
            user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch profile."
        });
    }
};

// ===============================
// UPDATE PROFILE
// PUT /api/auth/profile
// ===============================
const updateProfile = async (req, res) => {
    try {
        const {
            fullName,
            phone,
            vehicleType,
            vehicleNumber
        } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        if (fullName !== undefined) user.fullName = fullName;
        if (phone !== undefined) user.phone = phone;
        if (vehicleType !== undefined) user.vehicleType = vehicleType;
        if (vehicleNumber !== undefined) user.vehicleNumber = vehicleNumber;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                vehicleType: user.vehicleType,
                vehicleNumber: user.vehicleNumber
            }
        });

    } catch (error) {
        console.error("Profile Update Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update profile."
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    getMe,
    updateProfile
};