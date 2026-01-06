// importing and configuring the environment variables
import dotenv from 'dotenv'
import path from 'path'
dotenv.config({
    path : path.resolve(import.meta.dirname, '../.env')
})

// imports
import express from 'express'
import logger from './utils/logger.js'
import Redis from 'ioredis'
import cors from 'cors'
import helmet from 'helmet'
import postRouter from './routes/post.routes.js'
import errorHandler from './middlewares/errorHandler.middleware.js'
import {connectDB} from './db/db.js'
import {rateLimit} from 'express-rate-limit'
import {RedisStore} from 'rate-limit-redis'
import { connectRabbitMQ } from './utils/rabbitmq.js'

// variables
const app = express()
const PORT = process.env.PORT || 3002
const redisClient = new Redis(process.env.REDIS_URL)

// connect DB
await connectDB()

// middlewares
app.use(helmet())
app.use(cors())
app.use(express.json())

//custom middleware
app.use((req,res,next) => {
    logger.info(`Received ${req.method} request to ${req.url}`)
    logger.info(`Request body : ${req.body}`)
    next()
})

// IP based rate limiting for sensitive endpoints
const sensitiveEndpointsLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger.warn(`Sensitive endpoints rate limit exceeded for IP : ${req.ip}`)
        res.status(429).json({success: false, message: 'Too many requests'})
    },
    store: new RedisStore({
        sendCommand: (...args) => redisClient.call(...args)
    })
})

// middleware use for rate limiting
app.use('/api/posts', sensitiveEndpointsLimiter)

// routes -> pass redisClient to routes
app.use('/api/posts', (req, res, next) => {
    req.redisClient = redisClient
    next()
}, postRouter)

app.use(errorHandler)


// listen
;(async function(){
    try {
        await connectRabbitMQ()
        app.listen(PORT, () => logger.info(`Post service is running on : http:://localhost:${PORT}`))
    } catch (error) {
        logger.error('Failed to connect to server :: ', error)
        process.exit(1)
    }
})()


// unhandled promise rejection 
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled rejection at ', promise, ' reason : ', reason)
    process.exit(1)
})
