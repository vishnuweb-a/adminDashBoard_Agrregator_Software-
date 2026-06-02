import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import connect from './db/db.js'
import cookies from 'cookie-parser'
import authRoute from './routes/auth.route.js'
import data from './routes/uses.route.js'
import portalUser from './routes/portalUser.routes.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()

app.use(cookies())

app.use(express.json())

app.use(express.urlencoded({ extended: true }))

// Serve admin dashboard frontend
app.use(express.static(path.join(__dirname, '..', 'public')))

app.use('/api/auth',authRoute)
app.use('/api/data',data)
app.use('/api/portalUser',portalUser)
export default app