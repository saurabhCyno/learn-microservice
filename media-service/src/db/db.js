import mongoose from "mongoose";
import logger from "../utils/logger.js";

export const connectDB = async () => {
    try {
        const mongoDB_uri = process.env.MONGODB_URI
        if(!mongoDB_uri){
            throw new Error("MONGODB_URI is not defined in environment variables");
        }
        await mongoose.connect(process.env.MONGODB_URI)
        logger.info('Database connection established !!')
    } catch (error) {
        logger.error('Database connection failed :: ', error)
        process.exit(1)
    }
}
