import mongoose from "mongoose";

export const connectDB = async () => {
    try {
        const mongoDB_uri = process.env.MONGODB_URI
        if(!mongoDB_uri){
            throw new Error("MONGODB_URI is not defined in environment variables");
        }

        await mongoose.connect(process.env.MONGODB_URI)
        logger.info('Database connected :: (Search service)')
    } catch (error) {
        logger.error('Error occured while connecting to database :: ', error)
        process.exit(1)
    }
}