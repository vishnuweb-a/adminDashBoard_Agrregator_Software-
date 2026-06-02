import mongoose from 'mongoose'
import {userDb} from '../db/database.connect.js'
const userSchema = new mongoose.Schema({
  name :  {
    type :String,
    required : true,
    index : true
  },
  email : {
    type : String,
    required :true,
    unique :  true
  },
  password : {
    type : String,
    required :  true,
      minlength : 6
  },
  phoneNumber : {
    type  : Number,
    required : true,
    unique : true,
  },
  isBlocked : {
    type : Boolean,
    default : false
  },
   reasonOfBlock : {
     type : String,
     default : "access the account ."
  },
  status : {
    type : String,
    enum : ["unverified","verified"],
    default : "unverified"
  }
},{
  timestamps :  true
})


const User =  userDb.model('user',userSchema)

export  default  User 
