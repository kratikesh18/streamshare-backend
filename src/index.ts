import { app } from "./server";
import { dbConnect } from "./db/DBConnection";
import { confs } from "./confs/conf";




dbConnect().then(() => {
  app.listen(confs.port, () => {
    console.log("StreamShare started on http://localhost:"+confs.port);
  });
}).catch((error)=>{
  console.log("Cannot start app : ", error)
});
