import  dotenv from 'dotenv'
dotenv.config()


const credential = {
  mongourl : process.env.MONGO_URL,
  jwtSecret : process.env.JWT_KEY
}
export default credential 


