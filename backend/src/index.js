const express = require('express')
const app = express();
require('dotenv').config();
const main =  require('./config/db')
const cookieParser =  require('cookie-parser');
const authRouter = require("./routes/userAuth");
const problemRouter = require("./routes/problemCreator");
const submitRouter = require("./routes/submit")
const aiRouter = require("./routes/aiChatting")
const videoRouter = require("./routes/videoCreator");
const cors = require('cors')
const crmRouter = require('./routes/crm');

// console.log("Hello")

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true 
}))

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.use('/user',authRouter);
app.use('/problem',problemRouter);
app.use('/submission',submitRouter);
app.use('/ai',aiRouter);
app.use("/video",videoRouter);
app.use('/crm', crmRouter);

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.name === 'ValidationError' || err.name === 'CastError' || err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Invalid request data' });
    }
    if (err.code === 11000) {
        return res.status(409).json({ message: 'A record with these details already exists' });
    }
    console.error('Unhandled API error:', err.message);
    return res.status(500).json({ message: 'An unexpected server error occurred' });
});

const InitalizeConnection = async ()=>{
    try{

        await main();
        console.log("DB Connected");
        
        app.listen(process.env.PORT || 3000, ()=>{
            console.log("Server listening at port number: "+ (process.env.PORT || 3000));
        })

    }
    catch(err){
        console.log("Error: "+err);
    }
}


InitalizeConnection();

