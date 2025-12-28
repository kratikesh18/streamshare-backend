import express from "express";
import dotenv from 'dotenv'
import { userRouter } from "./routes/user.route";
import  errorHandler  from "./middlewares/errorHandler";
import cookieParser from 'cookie-parser'
import { membershipRouter } from "./routes/memberships.route";

const app = express();

dotenv.config({path:"./.env"})

app.use(express.json({limit:"16kb"}))
app.use(express.urlencoded({extended:true, limit:"16kb"}))
app.use(express.static("./public"))
app.use(cookieParser())


app.use("/api/v1/user", userRouter)
app.use("/api/v1/membership", membershipRouter)

app.use(errorHandler);

export {app}
