import dotenv from 'dotenv'
import path from 'path'

dotenv.config({
    path : path.resolve(import.meta.dirname, '../.env')
})

// imports
import express from 'express'
import Redis from 'ioredis'
import cors from 'cors'
import helmet from 'helmet'

import errorHandler from './middlewares/errorHandler.middleware.js'
import logger from './utils/logger.js'
import { connectRabbitMQ, consumeEvent } from './utils/rabbitMQ.js'
import { connectDB } from './db/db.js'
import searchRouter from './routes/search.routes.js'
import { handlePostCreated, handlePostDeleted } from './eventHandlers/searchEvent.handler.js'

const app = express()
const PORT = process.env.PORT || 3004

const redisClient = new Redis(process.env.REDIS_URL)

// connect to database
await connectDB()

// middlewares
app.use(helmet())
app.use(cors())
app.use(express.json())

app.use((req, res, next) => {
    logger.info(`Received ${req.method} request to ${req.url}`)
    logger.info(`Request body : ${req.body}`)
    next()
})

// implement IP based rate limiting for sensitive endpoints

// redis caching - pass redis client as part of your req and implement caching

// router and routes
app.use('/api/search', searchRouter)

app.use(errorHandler)

;(async function(){
    try {
        await connectRabbitMQ()

        // consume the events or subscribe to the events
        await consumeEvent('post.created', handlePostCreated)
        await consumeEvent('post.deleted', handlePostDeleted)

        // listen
        app.listen(PORT, () => logger.info(`Search service started at port ${PORT}`))
        
    } catch (error) {
        logger.error('Error occured while starting a search service :: ', error)
        process.exit(1)
    }
})()

// unhandled promise rejection 
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled rejection at ', promise, ' reason : ', reason)
    process.exit(1)
})
