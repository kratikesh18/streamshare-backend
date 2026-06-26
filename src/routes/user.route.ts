import { Router } from "express";
import {
  getProfile,
  getUserById,
  login,
  logout,
  regenerateTokens,
  register,
} from "../controllers/user.controller";
import { verifyJWT } from "../middlewares/auth.middleware";

const router = Router();

router.route("/").post(register);
router.route("/login").post(login);
router.route("/regenerateTokens").post(regenerateTokens);
router.route("/").get(verifyJWT, getProfile);
router.route("/logout").post(verifyJWT, logout);

router.route("/:id").get(verifyJWT, getUserById);
export { router as userRouter };
