import credential  from '../config/config.js'
import mongoose from 'mongoose'

import {adminDb} from '../db/database.connect.js'

const  adminSchema = new mongoose.Schema({
  name : {
    type :String,
    required : true
  },
  email : {
    type :String,
    required :true 
    
   } ,
    password : {
      type :String ,
      required : true
    } ,
    role : {
     type : String,
     enum : ['ADMIN','USER']
    }
  })

  const admin = adminDb.model('admin',adminSchema)

  export default admin 
