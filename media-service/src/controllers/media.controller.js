import { Media } from "../models/media.model.js"
import { uploadMediaToCloudinary } from "../utils/cloudinary.js"
import logger from "../utils/logger.js"

const uploadMedia = async (req, res) => {
    logger.info('Starting media upload')
    try {
        if(!req.file){
            logger.error('No file found !')
            return res.status(400).json({
                success : false,
                message : 'No file found! Kindly add a file and try again'
            })
        }
    
        const {originalname, mimetype, buffer} = req.file
        const userId = req.user.userId
    
        logger.info(`File details : name=${originalname}, type=${mimetype}`)
        logger.info('Uploading to cloudinary...')
    
        const cloudinaryUploadResult = await uploadMediaToCloudinary(req.file)
        logger.info(`Cloudinary upload successful. Public ID : ${cloudinaryUploadResult.public_id}`)
    
        const newlyCreatedMedia = new Media({
            publicId : cloudinaryUploadResult.public_id,
            originalName: originalname,
            mimeType: mimetype,
            url : cloudinaryUploadResult.secure_url,
            userId
        })
    
        await newlyCreatedMedia.save()
    
        return res.status(200).json({
            success: true,
            mediaId: newlyCreatedMedia._id,
            url: newlyCreatedMedia.url,
            message: 'Uploaded media successfully'
        })
    } catch (error) {
        logger.error('Error while uploading media :: ', error)
        return res.status(400).json({
            success: false,
            message: 'Error while uploading media'
        })
    }

}

const getAllMedias = async (req, res) => {
    try {
        console.log('reached here in the get all medias route ')
        const results = await Media.find({})
        return res.json(results)
    } catch (error) {
       logger.error('Error while fetching medias :: ', error)
        return res.status(400).json({
            success: false,
            message: 'Error while fetching medias'
        }) 
    }
}

export {
    uploadMedia,
    getAllMedias
}