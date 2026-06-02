import {Router}  from 'express'
import  {getAllUser,searchUser,blockUser,unBlockedUser,deleteUser,userShipment,userWallet} from '../controller/user.controller.js'

const portalUser = Router()

portalUser.get('/getAllPortalUsers',getAllUser)
portalUser.put('/blockPortalUser/:phoneNumber',blockUser)
portalUser.put('/unBlockPortalUser/:phoneNumber',unBlockedUser)
portalUser.get('/searchPortalUser',searchUser)
portalUser.delete('/deletePortalUser/:phoneNumber',deleteUser) 

portalUser.get('/userShipment/:phoneNumber',userShipment)
portalUser.get('/userWallet/:phoneNumber',userWallet)

export default portalUser