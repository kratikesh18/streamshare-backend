
import { confs } from "./confs/conf";
import { dbConnect } from "./db/DBConnection";
import { app } from "./server";
import dotenv from 'dotenv'


dotenv.config({ path: "./.env" });

dbConnect()
  .then(() => {
    app.listen(confs.port, () => {
      console.log("StreamShare started on http://localhost:" + confs.port);
    });
  })
  .catch((error) => {
    console.log("Cannot start app : ", error);
  });
    