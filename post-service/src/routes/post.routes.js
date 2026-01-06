import express from 'express'
import { createPost, deletePost, getAllPost, getPost } from '../controllers/post.controller.js'
import { authenticateUser } from '../middlewares/auth.middleware.js'

const router = express.Router()

// middleware : whether the user is auth one or not
router.use(authenticateUser)

// router.post('/post', createPost)
router.route('/create-post').post(createPost)
router.route('/all-posts').get(getAllPost)
router.route('/post/:id').get(getPost)
router.route('/delete/:id').post(deletePost)

export default router