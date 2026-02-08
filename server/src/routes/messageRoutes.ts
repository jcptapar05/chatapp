import { Router } from "express";
import { getMessages, markAsRead } from "../controllers/messageController";
import { authCommon } from "../middlewares/auth";

const router = Router();

router.use(authCommon);
router.get("/:matchId", getMessages);
router.post("/:matchId/read", markAsRead);

export default router;
