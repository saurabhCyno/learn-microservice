import { Search } from "../models/search.model.js";
import logger from "../utils/logger.js";

async function handlePostCreated(event){
    try {
        const {postId, userId, content, createdAt} = event
        const newSearchPost = new Search({
            postId,
            userId,
            content,
            createdAt
        })

        await newSearchPost.save()
        logger.info(`Search post created : ${postId} :: ${newSearchPost._id}`)
    } catch (error) {
        logger.error('Error handling the post creation event :: ', error)
    }
}

async function handlePostDeleted(event){
    try {
        await Search.findOneAndDelete({postId : event.postId})
        logger.info(`Search post deleted : ${event.postId}`)
    } catch (error) {
        logger.error('Error handling the post deletion event :: ', error)
    }
}

export {
    handlePostCreated,
    handlePostDeleted
}