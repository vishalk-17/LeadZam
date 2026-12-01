const jwt = require("jsonwebtoken");
const User = require("../models/user");

const adminMiddleware = async (req,res,next)=>{

    try{
       
        const {token} = req.cookies || {};
        if(!token)
            return res.status(401).json({ message: "Authentication required" });

        const payload = jwt.verify(token,process.env.JWT_KEY);

        const {_id} = payload;

        if(!_id){
            throw new Error("Invalid token");
        }

        const result = await User.findById(_id);

        if(!result){
            return res.status(401).json({ message: "User no longer exists" });
        }
        if (result.role !== 'admin' || (payload.tokenVersion || 0) !== (result.tokenVersion || 0)) {
            return res.status(403).json({ message: "Admin permission required" });
        }

        req.result = result;


        next();
    }
    catch(err){
        res.status(401).json({ message: "Invalid or expired session" });
    }

}


module.exports = adminMiddleware;
