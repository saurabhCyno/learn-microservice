import dotenv from 'dotenv'
import path from 'path'
dotenv.config({
    path : path.resolve(import.meta.dirname, '../.env')
})

// imports
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import mediaRouter from './routes/media.routes.js'
import errorHandler from './middlewares/errorHandler.middleware.js'
import logger from './utils/logger.js'
import { connectDB } from './db/db.js'
import { connectRabbitMQ, consumeEvent } from './utils/rabbitmq.js'
import { handlePostDeleted } from './eventHandlers/media.eventHandler.js'

const app = express()
const PORT = process.env.PORT || 3003

// connect to database
await connectDB()

// middlewares
app.use(cors())
app.use(helmet())
app.use(express.json())

// use rate limiter here



app.use('/api/media', mediaRouter)
app.use(errorHandler)


// listen to server
;(async function(){
    try {
        await connectRabbitMQ()

        // consume the event (RabbitMQ)
        await consumeEvent('post.deleted', handlePostDeleted)

        app.listen(PORT, () => logger.info(`Media service running on PORT : ${PORT}`))
    } catch (error) {
        logger.error('Failed to start the server : ', error)
        process.exit(1)
    }
})()

// unhandled promise rejection
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled rejection at ', promise, ' reason : ', reason)
})