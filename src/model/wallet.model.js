import mongoose from 'mongoose'
import {userDb} from '../db/database.connect.js'
const walletSchema = new mongoose.Schema({
   userId : {
     type : mongoose.Schema.Types.ObjectId,
     ref : 'user'
   },
   balance : {
    type : Number,
    default : 0
   },
   currency :  {
    type : String,
    default : 'INR',
    enum : ['INR','DOLLAR'],
   }
},{
  timestamp : {
    type : Date,
    default : Date.now
  
  }
})

const Wallet = userDb.model('wallet',walletSchema)

export default Wallet

