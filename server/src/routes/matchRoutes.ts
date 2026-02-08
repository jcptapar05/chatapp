import { Router } from "express";
import { getFeed, swipe, getMatches } from "../controllers/matchController";
import { authCommon } from "../middlewares/auth";

const router = Router();

router.use(authCommon);

router.get("/feed", getFeed);
router.post("/swipe", swipe);
router.get("/", getMatches);

export default router;
