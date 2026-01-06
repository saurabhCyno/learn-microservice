// dotenv config
import dotenv from "dotenv"
import path from "path"

// one way to config dotenv

// import {fileURLToPath} from "url"
// const __filename = fileURLToPath(import.meta.url)
// const __dirname = path.dirname(__filename)

// other way to config dotenv
dotenv.config({path : path.resolve(import.meta.dirname, '../.env')})

// imports
import express from "express"
import { connectDB } from "./db/db.js"
import helmet from "helmet"
import cors from "cors"
import {RateLimiterRedis} from "rate-limiter-flexible"
import Redis from "ioredis"
import logger from "./utils/logger.js"
import {rateLimit} from "express-rate-limit"
import {RedisStore} from "rate-limit-redis"
import identityRouter from "./routes/identity.route.js"
import errorHandler from "./middlewares/errorHandler.middleware.js"

const app = express()

// db connection
await connectDB()

// redis
const redisClient = new Redis(process.env.REDIS_URL)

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

// DDos protection and rate limiting
const rateLimiter = new RateLimiterRedis({
    storeClient : redisClient,
    keyPrefix : 'middleware',
    points: 10,
    duration : 1
})

app.use((req, res, next) => {
    rateLimiter.consume(req.ip).then(()=> next()).catch(() => {
        logger.warn(`Rate limit exceeded for IP ${req.ip}`)
        res.status(429).json({success:false, message : 'Too many requests'})
    })
})

// IP based rate limiting for sensitive endpoints
const sensitiveEndpointsLimiter = rateLimit({
    windowMs : 15 * 60 * 1000,
    max : 50,
    standardHeaders: true,
    legacyHeaders: false,
    handler : (req,res) => {
        logger.warn(`Sensitive endpoint rate limit exceeded for IP : ${req.ip}`)
        res.status(429).json({success:false, message : 'Too many requests'})
    },
    store : new RedisStore({
        sendCommand: (...args) => redisClient.call(...args)
    })
})

// apply sensitiveEndpointsLimiter to routes
app.use('/api/auth/register', sensitiveEndpointsLimiter)

// routes
app.use('/api/auth', identityRouter)

// error handler
app.use(errorHandler)

// listen to server
app.listen(process.env.PORT, () => console.log(`Identity service is running on PORT ${process.env.PORT}`))

// unhandled promise rejection
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled rejection at ', promise, ' reason : ', reason)
})