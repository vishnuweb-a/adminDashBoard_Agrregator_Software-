import mongoose from 'mongoose'
import {userDb} from '../db/database.connect.js'

const shipmentSchema = new mongoose.Schema({

senderId:{
type:mongoose.Schema.Types.ObjectId,
ref:"user"
},

parcelId:{
type:mongoose.Schema.Types.ObjectId,
ref:"parcel"
},

courierId:{
type:mongoose.Schema.Types.ObjectId,
ref:"courier"
},

courierPartner:String,

price:Number,

eta:Number,

awb:String,

paymentStatus:{
type:String,
enum:[
"PENDING",
"PAID",
"FAILED"
],
default:"PENDING"
},

shipmentStatus:{
type:String,
enum:[
"PAYMENT_PENDING",
"BOOKED",
"IN_TRANSIT",
"DELIVERED"
],
default:"PAYMENT_PENDING"
},

utr:String,

paymentScreenshot:String,

upiUrl:String,

receiver:{
name:String,
phone:String,
address:{
fullAddress:String,
landmark:String,
city:String,
state:String,
pincode:String
}
},

sender:{
name:String,
phone:String,
address:{
fullAddress:String,
landmark:String,
city:String,
state:String,
pincode:String
}
},
mode :{
  type : String,
  required : true
},

trackingHistory:[

{

status:String,

title:String,

description:String,

location:String,

timestamp:Date

}

]

},{timestamps:true});


     const Shipment = userDb.model('shipment',shipmentSchema)
     export default Shipment
     
