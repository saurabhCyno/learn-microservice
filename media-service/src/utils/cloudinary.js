import dotenv from 'dotenv'
import path from 'path'
dotenv.config({
    path : path.resolve(import.meta.dirname, '../../.env')
})

import {v2 as cloudinary} from 'cloudinary'
import logger from './logger.js'

cloudinary.config({
    cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
    api_key:process.env.CLOUDINARY_API_KEY,
    api_secret:process.env.CLOUDINARY_SECRET_KEY
})

const uploadMediaToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                resource_type: 'auto'
            },
            (error, result) => {
                if(error){
                    logger.error('Error while uploading the media :: ', error)
                    reject(error)
                } else {
                    resolve(result)
                }
            }
        )
        uploadStream.end(file.buffer)
    })
}

const deleteMediaFromCloudinary = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId)
        logger.info('Media deleted from the cloud storage :: ', publicId)
        return result
    } catch (error) {
        logger.error('Error while deleting media from the cloud storage :: ', error)
        throw error
    }
}

export {
    uploadMediaToCloudinary,
    deleteMediaFromCloudinary
}