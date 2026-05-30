import admin from '../model/user.model.js'
import bcrypt from 'bcrypt'
import jwt from "jsonwebtoken"
import credential from '../config/config.js'


// adminRegister  
const adminRegister = async (req,res)=>{
  try {
    const {name,email,password} = req.body 
    if(!name || !email || !password){
      return res.status(400).json({
        "response" : "fields not filled  ."
      })
    }

    const hashedPassword = await bcrypt.hash(password,10)
    
    const adminCreation = await admin.create({
        name,
        email,
        password : hashedPassword
    })

    if(!adminCreation) {
            return res.status(400).json({
       "response" : "admin creation failed "
      })
    }
    console.log(adminCreation)
     const token = jwt.sign({id : adminCreation._id},credential.jwtSecret,{
      expiresIn : '1h'
     })
     
    res.cookie('token',token,{
         
    })

    return res.status(201).json({
      "response" : "admin created successfully "
    })


  }catch(err){
    return res.status(500).json({
      "response"  : err.message
    })
  }
}


 // login 

 const adminLogin = async (req,res)=>{
    const {email,password} = req.body
    try{
      const checkEmail = await admin.findOne({email})
      if(!checkEmail){
        return res.status(404).json({
          "response"  :  " credential  not found ."
        })
      }
      const checkPassword = await bcrypt.compare(password,checkEmail.password)
        if (!checkPassword){
              return res.status(401).json({
                "response" : "password not matched .."
              }) 
        }

         const token = jwt.sign({id : checkEmail._id},credential.jwtSecret,{
          expiresIn : '1h'
         })
         
        res.cookie('token',token,{
             
        })
        res.status(201).json({
          "response " : " admin loggin successfully ."
        })
    }catch(err){
      return res.status(500).json({
        "response" : err.message
      })
    
    }
 }

 export {adminRegister,adminLogin}
