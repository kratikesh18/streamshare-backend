import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware";
import { getUnreadNotification } from "../controllers/notification.controller";

const router = Router();
router.route("/").get(verifyJWT, getUnreadNotification);

export { router as notificationRouter };
