// import mongoose from 'mongoose'
// import logger from '../utils/logger.js'

// export const connectDB = async () => {
//     try {
//         await mongoose.connect(process.env.MONGODB_URI)
//         logger.info('Post Service : DB connection established !!')
//     } catch (error) {
//         logger.error('Post Service : Error occcured while connecting to DB :: ', error)
//         throw new Error('Post Service : Error occured while connecting to DB :: ', error)
//     }
// }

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