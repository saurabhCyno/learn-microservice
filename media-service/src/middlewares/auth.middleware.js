import logger from '../utils/logger.js'

const authenticateUser = (req, res, next) => {
    const userId = req.headers['x-user-id']
    
    if(!userId){
        logger.warn('Access attempt without user ID')
        return res.status(401).json({
            success: false,
            message: 'Unauthorized user'
        })
    }

    req.user = {userId}
    next()
}

export {
    authenticateUser
}