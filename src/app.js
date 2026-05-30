import express from 'express'
import connect from './db/db.js'
import cookies from 'cookie-parser'
import authRoute from './routes/auth.route.js'
import data from './routes/uses.route.js'
const app = express()

app.use(cookies())

app.use(express.json())

app.use(express.urlencoded({ extended: true }))

app.use('/api/auth',authRoute)
app.use('/api/data',data)

export default app