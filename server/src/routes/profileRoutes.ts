import { Router } from "express";
import { createProfile, getMyProfile } from "../controllers/profileController";
import { authCommon } from "../middlewares/auth";

const router = Router();

router.use(authCommon); // Protect all routes
router.post("/", createProfile);
router.get("/me", getMyProfile);

export default router;
