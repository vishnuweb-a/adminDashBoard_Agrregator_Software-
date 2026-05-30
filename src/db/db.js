import mongoose from 'mongoose'
import credential from '../config/config.js'

try {
  await mongoose.connect(credential.mongourl)
  console.log("connection : SUCCESS ")
} catch (error) {
  console.error("connection : FAILED")
  console.error(error.message)
  process.exit(1)
}

const connection = mongoose.connection 

export default connection 
