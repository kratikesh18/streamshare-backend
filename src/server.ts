import express from "express";
import { userRouter } from "./routes/user.route";
import errorHandler from "./middlewares/errorHandler";
import cookieParser from "cookie-parser";
import { membershipRouter } from "./routes/memberships.route";
import cors from "cors";
import { followRouter } from "./routes/follow.routes";

const app = express();

// console.log(process.env.CORS_ORIGIN)
app.use(
  cors({
    origin: process.env.CORS_ORIGIN!,
    credentials: true,
  }),
);

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("./public"));
app.use(cookieParser());

//routes

app.use("/api/v1/user", userRouter);
app.use("/api/v1/membership", membershipRouter);
app.use("/api/v1/follow", followRouter);

//errorHandler
app.use(errorHandler);

export { app };
