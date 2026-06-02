import User from '../model/courierUser.model.js'
import Shipment from '../model/shipment.model.js'
import Wallet from '../model/wallet.model.js'

// get all user 
 const getAllUser = async (req,res)=>{

  try{

    const users = await User.find()
      .select("-password")
      .sort({ createdAt:-1 });
      console.log(users)

    return res.status(200).json({

      success:true,

      totalUsers:users.length,

      users

    });

  }catch(err){

    return res.status(500).json({

      success:false,

      response:err.message

    });

  }

}


// search a user by name or email or phone number 

const searchUser = async (req,res)=>{
  try  {
    const {query} = req.query
    const user = await User.find({
      $or :[
        {name : {$regex : query , $options : 'i'}},
        {email : {$regex : query , $options : 'i'}},
        {phoneNumber : {$regex : query , $options : 'i'}}
      ]
    })
    res.status(200).json({
      "response" : user
    })
  }catch(err){
    res.status(500).json({
      "response" : err.message
    })
  }
}

// block the user 

const blockUser = async (req,res)=>{
  try{
    const phoneNumber = req.params.phoneNumber
    const {reason} = req.body
    const user = await User.findOneAndUpdate({phoneNumber :  phoneNumber},{
       isBlocked : true,
       reasonOfBlock : reason
    },{new : true})
    res.status(200).json({
      "response" : user
    })
  }catch(err){
    res.status(500).json({
      "response" : err.message
    })
  }
}


// unblock the user 

const unBlockedUser = async (req,res)=>{
  try{
    const phoneNumber = req.params.phoneNumber 
    const user = await User.findOneAndUpdate({phoneNumber : phoneNumber},{
      isBlocked : false
    },{
      new : true
    })

    res.status(200).json({
      "response" : user 
    })
  }catch(err){
    res.status(500).json({
      "response" : err.message
    })
  }
}


// delete the user 

const deleteUser = async (req,res)=>{
  try {
    const phoneNumber = req.params.phoneNumber
    const user = await User.findOneAndDelete({phoneNumber : phoneNumber},{
      new : true
    })

    res.status(200).json({
      "response"  : user 
    })
  }catch(err){
    res.status(500).json({
      "response" : err.message
    })
  }
}


// user shipments detail 

const userShipment = async (req,res)=>{
  try{
    const phoneNumber = req.params.phoneNumber
    const user = await User.findOne({phoneNumber : phoneNumber})
   const shipment = await Shipment.find({$or : [
    {"sender.phone" : phoneNumber},
    {"receiver.phone" : phoneNumber}
   ]})
    res.status(200).json({
      "response" : shipment
    })
  }catch(err){
    res.status(500).json({
      "response" : err.message
    })
  }
}


// view wallet detais  

const userWallet = async (req,res)=>{

  try{

    const { phoneNumber } = req.params;

    const user = await User.findOne({
      phoneNumber
    });

    if(!user){

      return res.status(404).json({
        response:"User not found"
      });

    }

    const wallet = await Wallet.findOne({
      userId:user._id
    });

    if(!wallet){

      return res.status(404).json({
        response:"Wallet not found"
      });

    }

    return res.status(200).json({

      response:"Wallet found",

      wallet

    });

  }catch(err){

    return res.status(500).json({
      response:err.message
    });

  }

};
export {getAllUser,searchUser,blockUser,unBlockedUser,deleteUser,userShipment,userWallet}


