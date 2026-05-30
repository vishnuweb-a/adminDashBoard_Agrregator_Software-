import {Router }  from 'express' 
import {getAllParcel,searchByAwb,getByStatus,updateShipmentStatus,viewTracing,updateTracking } from '../controller/shipment.controller.js'

const data = Router()

data.get('/allParcel',getAllParcel)
data.get('/search/:awb',searchByAwb )
data.get('/status/:status',getByStatus)
data.patch('/updateStatus/:shipmentId',updateShipmentStatus)
data.get('/viewTracking/:shipmentId',viewTracing)
data.post('/updateTracking/:shipmentId',updateTracking)


export default  data 



