require("dotenv").config();

const mongoose = require("mongoose");
const ParkingLot = require("./models/ParkingLot");

const createSlots = (prefix, count, type, price) => {
    return Array.from({ length: count }, (_, index) => ({
        slotNumber: `${prefix}${String(index + 1).padStart(2, "0")}`,
        slotType: type,
        status: "available",
        pricePerHour: price
    }));
};

const sampleParkingLots = [
    {
        name: "Cyber Hub Parking",
        address: "DLF Cyber Hub, Cyber City",
        city: "Gurugram",
        description: "Premium parking facility near restaurants and offices in Cyber Hub.",
        category: "Commercial",
        image: "",
        openingTime: "08:00 AM",
        closingTime: "11:00 PM",
        isOpen24Hours: false,
        rating: 4.7,
        amenities: ["CCTV", "Security", "EV Charging", "Covered Parking"],
        slots: [
            ...createSlots("C", 30, "Car", 50),
            ...createSlots("B", 15, "Bike", 20),
            ...createSlots("EV", 5, "EV", 70)
        ]
    },
    {
        name: "Ambience Mall Parking",
        address: "Ambience Mall, NH-48",
        city: "Gurugram",
        description: "Large parking area serving mall visitors and shoppers.",
        category: "Mall",
        image: "",
        openingTime: "10:00 AM",
        closingTime: "10:00 PM",
        isOpen24Hours: false,
        rating: 4.5,
        amenities: ["CCTV", "Security", "Covered Parking", "Accessible Parking"],
        slots: [
            ...createSlots("C", 50, "Car", 40),
            ...createSlots("B", 25, "Bike", 15),
            ...createSlots("EV", 8, "EV", 60)
        ]
    },
    {
        name: "MG Road Metro Parking",
        address: "MG Road Metro Station",
        city: "Gurugram",
        description: "Convenient parking for commuters travelling by metro.",
        category: "Public",
        image: "",
        openingTime: "05:00 AM",
        closingTime: "11:30 PM",
        isOpen24Hours: false,
        rating: 4.2,
        amenities: ["CCTV", "Security", "Easy Metro Access"],
        slots: [
            ...createSlots("C", 20, "Car", 30),
            ...createSlots("B", 40, "Bike", 10)
        ]
    }
];

const seedDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("Connected to MongoDB for seeding.");

        for (const lotData of sampleParkingLots) {
            await ParkingLot.findOneAndUpdate(
                { name: lotData.name },
                lotData,
                {
                    upsert: true,
                    new: true,
                    runValidators: true
                }
            );

            console.log(`Seeded: ${lotData.name}`);
        }

        console.log("Parking sample data added successfully.");
    } catch (error) {
        console.error("Seed error:", error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

seedDatabase();