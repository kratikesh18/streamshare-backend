import { ErrorRequestHandler } from "express";

const errorHandler:ErrorRequestHandler = (
  err,
  req,
  res,
  next
) => {

  // console.log("Error" , err)


  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal server Error",
    stack: process.env.NODE_ENV == "DEVELOPMENT" ? err.stack : undefined,
  });
};


export default errorHandler;
