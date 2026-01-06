import mongoose from "mongoose"

const postSchema = new mongoose.Schema({
    user : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User',
        required: true
    },
    content : {
        type: String,
        required : true,
        trim: true
    },
    // later : edit mediaUrls
    mediaIds : [
        {
            type : String
        }
    ]
}, {timestamps: true})

postSchema.index({content : 'text'})

export const Post = mongoose.model('Post', postSchema)