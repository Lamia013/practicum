import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const Event = mongoose.model(
    "Event",
    new mongoose.Schema({}, { strict: false, collection: "events" })
);

const updatePrices = async () => {
    try {
        await mongoose.connect(process.env.DATABASE_URL);

        console.log("Connected to MongoDB Atlas!");

        const result = await Event.updateMany(
            { category: "Sports" },
            {
                $set: {
                    "ticketTypes.$[].price": 500,
                    price: 500
                }
            }
        );

        console.log("Matched:", result.matchedCount);
        console.log("Updated:", result.modifiedCount);

    } catch (error) {
        console.error("Error:", error);
    } finally {
        await mongoose.disconnect();
    }
};

updatePrices();