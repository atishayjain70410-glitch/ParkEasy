require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/user");

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
        const password = process.env.ADMIN_PASSWORD;
        const fullName = process.env.ADMIN_NAME || "ParkEasy Admin";

        if (!email || !password) {
            console.log("Please configure ADMIN_EMAIL and ADMIN_PASSWORD in .env");
            process.exitCode = 1;
            return;
        }

        if (password.length < 8) {
            console.log("Admin password must be at least 8 characters.");
            process.exitCode = 1;
            return;
        }

        let admin = await User.findOne({ email }).select("+password");

        if (admin) {
            admin.role = "admin";
            admin.isActive = true;

            // Only change password if ADMIN_PASSWORD_RESET is explicitly enabled
            if (process.env.ADMIN_PASSWORD_RESET === "true") {
                admin.password = await bcrypt.hash(password, 12);
            }

            await admin.save();

            console.log("Existing account promoted to admin.");
        } else {
            const hashedPassword = await bcrypt.hash(password, 12);

            admin = await User.create({
                fullName,
                email,
                password: hashedPassword,
                role: "admin",
                isActive: true
            });

            console.log("New admin account created.");
        }

        console.log("Admin email:", email);
        console.log("Role:", admin.role);

    } catch (error) {
        console.error("Admin Setup Error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();