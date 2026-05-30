import { Router } from 'express'
import { adminRegister,adminLogin } from '../controller/admin.auth.js'

const authRoute = Router()

authRoute.post('/register',adminRegister)
authRoute.post('/login',adminLogin)

export default authRoute
