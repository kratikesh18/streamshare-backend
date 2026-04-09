import dotenv from 'dotenv'
dotenv.config({ path: "./.env" });

const confs = {
  db_uri : process.env.DB_URI!,
  port : process.env.PORT!

}
export {confs}
