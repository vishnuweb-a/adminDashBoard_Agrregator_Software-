import Shipment from '../model/shipment.model.js'

// get all shipment 
const  getAllParcel = async (req,res)=>{
  try{
     const detail = await Shipment.find()
     if(detail.length === 0){
      return res.status(404).json({
        "response" : "error in finding detail of shipment ."
      })
     }
     return res.status(200).json({
      "response" : detail 
     })
     
    
  }catch(err){
            return res.status(500).json({
              "response" :  err.message
            })
  }
}



 //  search by awb 

 const searchByAwb = async (req , res)=>{
    const  _awb = req.params.awb
    try {
      const detail =  await Shipment.findOne({awb:_awb})
      if(!detail){
        return res.status(404).json({
          "response  ": " detail not found .  "
        })

      }
      return res.status(200).json({
        "response" : detail
      })
    }catch(err){
      return res.status(500).json({
        "response" : err.message
      })
    }
 }

 // get_by_status

 const getByStatus = async (req,res)=>{
      const status =  req.params.status
      try{
        const detail = await Shipment.find({shipmentStatus:status})
        if(!detail){
          return res.status(404).json({
            "response" : "no booked parcel found ."
          })
        }
        return res.status(200).json({
          "response" : detail 
        })
      }catch(err){
        return res.status(500).json({
          "response" : err.message
        })
      }
 }

 // update shipment status 

 const updateShipmentStatus = async (req,res)=>{
     const shipmentId = req.params.shipmentId
     const newStatus = req.body.newStatus

     try {
       const shipment = await Shipment.findById(shipmentId)
       if(!shipment){
        return res.status(404).json({
          "response" : '  shipment detail not found .'
        })
       }
       shipment.shipmentStatus  = newStatus
       await shipment.save()

       res.status(200).json({
        "response ": "shipment sttaus updateed successfully .",
        "new status " : newStatus,
        shipment
       })
     }catch(err){
      return res.status(500).json({
        "response" : err.message
      })
     }

 }

 // view tracking and update tracking 

 const viewTracing  = async (req,res)=>{
  const shipmentId = req.params.shipmentId
  try{
    const shipment = await Shipment.findById(shipmentId)
    if(!shipmentId){
      return res.status(404).json({
        "response"  : "shipment not found ."
      })
    }
    // console.log(shipment)
    const tracking = shipment.trackingHistory
   // console.log(tracking[1])
       
    res.status(200).json({
      "response" : tracking[1]
    })
  }catch(err){
    return res.status(500).json({
      "response"  : err.message 
    })
  }
 }

 //  updateTracking 

 const updateTracking = async (req,res)=>{
    const   shipmentId = req.params.shipmentId
    const  {
       status , title ,description ,location
    } = req.body 

    try {
    
   await Shipment.findByIdAndUpdate(

  shipmentId,

  {
    $push: {

      trackingHistory: {

        status: status,

        title: title,

        description: description,


        location: location,

        time: new Date()

      }

    }
  }

);

   res.status(200).json({
    "response"  : "tracking updated successfully ."
   })
        
    }catch(err){
      return res.status(500).json({
        "response" : err.message
      })
    }
 }

 export {getAllParcel,searchByAwb,getByStatus,updateShipmentStatus,viewTracing,updateTracking}



 