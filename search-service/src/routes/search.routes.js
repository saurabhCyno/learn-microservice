import express from 'express'
import { authenticateUser } from '../middlewares/auth.middleware.js'
import { searchPostController } from '../controllers/search.controller.js'

const router = express.Router()

router.use(authenticateUser())

// routes
router.route('/posts').get(searchPostController)

export default router