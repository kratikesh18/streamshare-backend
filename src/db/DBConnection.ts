import mongoose from "mongoose";
// import { confs } from "../confs/conf.js";


const dbConnect = async () => {
  // console.log("printing url " , process.env.DB_URI)
  try {
    const connection = await mongoose.connect(process.env.DB_URI!);
    console.log("Connection Established:", connection.connection.host, connection.model);
  } catch (error) {
    console.log("connection failed", error);
    process.exit(1);
  }
};

export { dbConnect };
