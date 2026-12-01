const User =  require("../models/user")
const validate = require('../utils/validator');
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken');
const Submission = require("../models/submission")


const register = async (req,res)=>{
    
    try{
        // validate the data;

      validate(req.body); 
      const {firstName, emailId, password}  = req.body;

      req.body.password = await bcrypt.hash(password, 10);
      req.body.role = 'user';
      delete req.body.organisation;
      delete req.body.permissionTemplate;
    //
    
     const user =  await User.create(req.body);
     const token =  jwt.sign({_id:user._id , tokenVersion:user.tokenVersion},process.env.JWT_KEY,{expiresIn: 60*60});
     const reply = {
        firstName: user.firstName,
        emailId: user.emailId,
        _id: user._id,
        role:user.role,
    }
    
     res.cookie('token',token,{httpOnly:true,secure:process.env.NODE_ENV === 'production',sameSite:'lax',maxAge: 60*60*1000});
     res.status(201).json({
        user:reply,
        message:"Loggin Successfully"
    })
    }
    catch(err){
        res.status(400).send("Error: "+err);
    }
}


const login = async (req,res)=>{

    try{
        const {emailId, password} = req.body || {};

        if(typeof emailId !== 'string' || !emailId.trim())
            return res.status(401).json({ message:"Invalid email or password" });
        if(typeof password !== 'string' || !password)
            return res.status(401).json({ message:"Invalid email or password" });

        const user = await User.findOne({emailId:emailId.trim().toLowerCase()});
        if(!user)
            return res.status(401).json({ message:"Invalid email or password" });

        const match = await bcrypt.compare(password,user.password);

        if(!match)
            return res.status(401).json({ message:"Invalid email or password" });

        if(!process.env.JWT_KEY)
            return res.status(503).json({ message:"Authentication is not configured" });

        const reply = {
            firstName: user.firstName,
            emailId: user.emailId,
            _id: user._id,
            role:user.role,
        }

        const token =  jwt.sign({_id:user._id , tokenVersion:user.tokenVersion || 0},process.env.JWT_KEY,{expiresIn: 60*60});
        res.cookie('token',token,{httpOnly:true,secure:process.env.NODE_ENV === 'production',sameSite:'lax',maxAge: 60*60*1000});
        res.status(200).json({
            user:reply,
            message:"Loggin Successfully"
        })
    }
    catch(err){
        console.error('Login request failed:', err.message);
        res.status(500).json({ message:"Sign in is temporarily unavailable" });
    }
}


// logOut feature

const logout = async(req,res)=>{

    try{
        await User.updateOne({ _id: req.result._id }, { $inc: { tokenVersion: 1 } });
        res.clearCookie("token", { httpOnly:true, secure:process.env.NODE_ENV === 'production', sameSite:'lax' });
        res.status(200).json({ message:"Logged out successfully" });

    }
    catch(err){
       res.status(503).json({ message:err.message });
    }
}


const adminRegister = async(req,res)=>{
    try{
        // validate the data;
    //   if(req.result.role!='admin')
    //     throw new Error("Invalid Credentials");  
      validate(req.body); 
      const {firstName, emailId, password}  = req.body;

      req.body.password = await bcrypt.hash(password, 10);
    //
    
     const user =  await User.create(req.body);
     const token =  jwt.sign({_id:user._id , emailId:emailId, role:user.role},process.env.JWT_KEY,{expiresIn: 60*60});
     res.cookie('token',token,{maxAge: 60*60*1000});
     res.status(201).send("User Registered Successfully");
    }
    catch(err){
        res.status(400).send("Error: "+err);
    }
}

const deleteProfile = async(req,res)=>{
  
    try{
       const userId = req.result._id;
      
    // userSchema delete
    await User.findByIdAndDelete(userId);

    // Submission se bhi delete karo...
    
    // await Submission.deleteMany({userId});
    
    res.status(200).send("Deleted Successfully");

    }
    catch(err){
      
        res.status(500).send("Internal Server Error");
    }
}


module.exports = {register, login,logout,adminRegister,deleteProfile};