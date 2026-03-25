import { Router } from "express";
import { createMembership, deleteMembership, getAllMemberships, getMembershipById, getMyMemberships, joinMembership, leaveMembership } from "../controllers/memberships.controller";
import { verifyJWT } from "../middlewares/auth.middleware";


const router = Router()

router.route("/").post( verifyJWT ,createMembership)
router.route("/myMemberships").get(verifyJWT, getMyMemberships)

router.route("/:id").get(getMembershipById)
router.route("/").get(getAllMemberships)

router.route("/:id").delete(verifyJWT, deleteMembership)
router.route("/join/:id").post(verifyJWT, joinMembership)
router.route("/leave/:id").post(verifyJWT, leaveMembership)

export {router as membershipRouter}
