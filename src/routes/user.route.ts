import { Router } from "express";
import { getProfile, login, logout, register } from "../controllers/user.controller";
import { verifyJWT } from "../middlewares/auth.middleware";

const router = Router();

router.route("/").post(register)
router.route("/login").post(login)
router.route("/").get(verifyJWT, getProfile)
router.route("/logout").post(verifyJWT, logout)

export  { router as userRouter}
