import logger from "../utils/logger.js"

const errorHandler = (err, req, res, next) => {

    if(res.headerSent){
        return next(err)
    }
    
    logger.error(err.stack || err)

    res.status(err.status || 500).json({
        message : err.message || 'Internal Server Error'
    })
}

export default errorHandler