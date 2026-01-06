import dotenv from "dotenv"
import path from "path"
dotenv.config({path : path.resolve(import.meta.dirname,'../.env')})

// imports
import express from "express"
import cors from "cors"
import Redis from "ioredis"
import helmet from "helmet"
import {rateLimit} from "express-rate-limit"
import {RedisStore} from "rate-limit-redis"
import logger from "./utils/logger.js"
import proxy from "express-http-proxy"
import errorHandler from "./middlewares/errorHandler.middleware.js"
import { validateToken } from "./middlewares/auth.middleware.js"

const app = express()
const PORT = process.env.PORT || 3000

const redisClient = new Redis(process.env.REDIS_URL)

// middlewares
app.use(helmet())
app.use(cors())
app.use(express.json())

// rate limiting
const rateLimitOptions = rateLimit({
    windowMs : 15 * 60 * 1000,
    max : 100,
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

app.use(rateLimitOptions)

//custom middleware
app.use((req,res,next) => {
    logger.info(`Received ${req.method} request to ${req.url}`)
    logger.info(`Request body : ${req.body}`)
    next()
})


// proxy
const proxyOptions = {
    proxyReqPathResolver : (req) => {
        const newUrl = req.originalUrl.replace(/^\/v1/, '/api')
        return newUrl
    },
    proxyErrorHandler : (err, res, next) => {
        logger.error(`Proxy error :: ${err}`)

        if(err instanceof AggregateError){
            err.errors.forEach((subErr, index) => {
                logger.error(`Sub-error #${index} : ${subErr.message || subErr}`)
            })
        } else {
            logger.error(`Non aggregate error :: ${err.message || err}`)
        }
        res.status(500).json({
            message : 'Internal server error',
            error : err.message
        })
    }
}

// setting up proxy for Identity service
app.use('/v1/auth', proxy(process.env.IDENTITY_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator : (proxyReqOpts, srcReq) => {
        proxyReqOpts.headers['content-type'] = 'application/json'
        return proxyReqOpts
    },
    userResDecorator : (proxyRes, proxyResData, userReq, userRes) => {
        logger.info(`Response recieved from Identity service : ${proxyRes.statusCode}`)
        return proxyResData
    }
}))

// setting up proxy for Post service
app.use('/v1/posts', validateToken, proxy(process.env.POST_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
        proxyReqOpts.headers['content-type'] = 'application/json'
        proxyReqOpts.headers['x-user-id'] = srcReq.user.userId
        return proxyReqOpts
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
        logger.info(`Response received from Post service : ${proxyRes.statusCode}`)
        return proxyResData
    }
}))

// setting up proxy for Media service
app.use('/v1/media', validateToken, proxy(process.env.MEDIA_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
        proxyReqOpts.headers['x-user-id'] = srcReq.user.userId
        if(!srcReq.headers['content-type'].startsWith('multipart/form-data')){
            proxyReqOpts.headers['content-type'] = 'application/json'
        }
        return proxyReqOpts
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
        logger.info(`Response received from Media service : ${proxyRes.statusCode}`)
        return proxyResData
    },
    parseReqBody: false
}))

// setting up proxy for Search service
app.use('/v1/search', validateToken, proxy(process.env.SEARCH_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
        proxyReqOpts.headers['content-type'] = 'application/json'
        proxyReqOpts.headers['x-user-id'] = srcReq.user.userId
        return proxyReqOpts
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
        logger.info(`Response received from Search service : ${proxyRes.statusCode}`)
        return proxyResData
    }
}))

app.use(errorHandler)

app.listen(PORT, () => {
    logger.info(`API Gateway is running on port ${PORT}`)
    logger.info(`Identity service is running on ${process.env.IDENTITY_SERVICE_URL}`)
    logger.info(`Post service is running on ${process.env.POST_SERVICE_URL}`)
    logger.info(`Media service is running on ${process.env.MEDIA_SERVICE_URL}`)
    logger.info(`Search service is running on ${process.env.SEARCH_SERVICE_URL}`)
    logger.info(`Redis URL : ${process.env.REDIS_URL}`)
})