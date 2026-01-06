import { Post } from "../models/post.model.js";
import { invalidatePostCache } from "../utils/invalidate-cache.js";
import logger from "../utils/logger.js";
import { publishEvent } from "../utils/rabbitmq.js";
import { validateCreatePost } from "../utils/validation.js";
import mongoose from "mongoose";

// create post
const createPost = async (req, res) => {
    logger.info('Create post endpoint hit')
    try {
        
        // validate the schema
        const {error} = validateCreatePost(req.body)
        if(error){
            logger.warn('Validation Error : ', error.details[0].message)
            return res.status(400).json({
                success : false,
                message : error.details[0].message
            })
        }
        
        const {content, mediaIds} = req.body
        const newlyCreatedPost = new Post({
            user : req.user.userId,
            content,
            mediaIds : mediaIds || []
        })

        await newlyCreatedPost.save()

        // publish event to save the post in the search collection
        await publishEvent('post.created', {
            postId : newlyCreatedPost._id.toString(),
            userId : newlyCreatedPost.user.toString(),
            content: newlyCreatedPost.content,
            createdAt: newlyCreatedPost.createdAt
        })

        await invalidatePostCache(req, newlyCreatedPost._id.toString())
        logger.info('Post created successfully :: ', newlyCreatedPost)
        res.status(201).json({
            success: true,
            message: 'Post created successfully'
        })
    } catch (error) {
        logger.error('Error while creating post :: ', error)
        return res.status(500).json({
            success: false,
            message: 'Error while creating post'
        })
    }
}

// get all posts
const getAllPost = async (req,res) => {
    try {
        const page = parseInt(req.query.page) || 1
        const limit = parseInt(req.query.limit) || 10
        const startIndex = (page - 1) * limit

        const cacheKey = `posts:${page}:${limit}`
        const cachedPosts = await req.redisClient.get(cacheKey)

        if(cachedPosts){
            return res.status(200).json(JSON.parse(cachedPosts))
        }

        const posts = await Post.find({}).sort({createdAt : -1}).skip(startIndex).limit(limit)

        const totalNoOfPosts = await Post.countDocuments()

        const result = {
            posts,
            currentPage : page,
            totalPages : Math.ceil(totalNoOfPosts / limit),
            totalPosts : totalNoOfPosts
        }

        // save your posts in redis cache
        await req.redisClient.setex(cacheKey, 300, JSON.stringify(result))
        logger.info('Posts fetched successfully')
        return res.status(201).json({success: true, message: 'Posts fetched successfully', result})

    } catch (error) {
        logger.error('Error while fetching posts :: ', error)
        return res.status(500).json({
            success: false,
            message: 'Error while fetching posts'
        })
    }
}

// get post by ID
const getPost = async (req,res) => {
    try {
        const postId = req.params.id

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json({
            success: false,
            message: 'Invalid post ID format'
            });
        }
        
        const cacheKey = `post:${postId}`
        const cachedPost = await req.redisClient.get(cacheKey)

        if(cachedPost){
            return res.status(201).json({success: true, message: `Post ${postId} fetched successfully`, post : JSON.parse(cachedPost)})
        }
        console.log(cachedPost)

        const singlePost = await Post.findById(postId)
        console.log(singlePost)
        // save post to the cache
        await req.redisClient.setex(cacheKey, 300, JSON.stringify(singlePost))

        logger.info(`Post ${postId} fetched successfully`)
        return res.status(201).json({
            success: true,
            message : `Post ${postId} fetched successfully`,
            post : singlePost
        })

    } catch (error) {
        logger.error(`Error while fetching post ${req.params.id} :: `, error)
        return res.status(500).json({
            success: false,
            message: `Error while fetching post ${req.params.id} :: `
        })
    }
}

// delete post
const deletePost = async (req,res) => {
    try {
        const postId = req.params.id

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json({
            success: false,
            message: 'Invalid post ID format'
            });
        }

        const deletedPost = await Post.findByIdAndDelete({_id : postId, user : req.user.userId})

        if(!deletedPost){
            return res.status(400).json({success: false, message: `Post with id ${postId} not found`})
        }

        // publish post deleted method
        await publishEvent('post.deleted', {
            postId : post._id,
            userId: req.user.userId,
            mediaIds: post.mediaIds
        })

        await invalidatePostCache(req, postId)
        return res.status(200).json({success: true, message: `Post with ID ${postId} deleted successfully`})

    } catch (error) {
        logger.error(`Error while deleting post :: `, error)
        return res.status(500).json({
            success: false,
            message: `Error while deleting post :: `
        })
    }
}

// update post : later

export {
    createPost,
    getAllPost,
    getPost,
    deletePost
}