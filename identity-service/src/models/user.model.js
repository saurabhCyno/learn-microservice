import mongoose from "mongoose"
import argon2 from "argon2"

const userSchema = new mongoose.Schema({
    username : {
        type : String,
        required : true,
        unique : true,
        trim : true
    },
    email : {
        type : String,
        required : true,
        unique : true,
        trim : true,
        lowercase : true
    },
    password : {
        type : String,
        required : true
    }
}, 
{
    timestamps: true
})

// hash the password using argon2 before saving the document
// userSchema.pre('save', async function(next){
//     if(this.isModified('password')){
//         try {
//             this.password = await argon2.hash(this.password)
//             next()
//         } catch (error) {
//             return next(error)
//         }
//     } else {
//         next()
//     }
// })

userSchema.pre('save', async function() {
    if (this.isModified('password')) {
        this.password = await argon2.hash(this.password);
    }
});

// add compare password method to the user schema
userSchema.methods.comparePassword = async function(candidatePassword){
    try {
        return await argon2.verify(this.password, candidatePassword)
    } catch (error) {
        throw new error 
    }
}

// indexing the username for better searching
userSchema.index({username : 'text'})

export const User = mongoose.model('User', userSchema)