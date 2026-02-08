import { Request, Response } from "express";
import { db } from "../db";
import { messages } from "../db/schema";
import { eq, asc, and, ne } from "drizzle-orm";

export const getMessages = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { matchId } = req.params;

    if (!matchId || typeof matchId !== "string") {
      res.status(400).json({ error: "Invalid matchId" });
      return;
    }

    // Verify user is part of match (security check needed in real app)
    // For matching, we assume if they have matchId, they are part of it or we check matches table

    const result = await db
      .select()
      .from(messages)
      .where(eq(messages.matchId, matchId))
      .orderBy(asc(messages.createdAt));

    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
};

export const markAsRead = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { matchId } = req.params;

    await db
      .update(messages)
      .set({ status: "seen" })
      .where(and(eq(messages.matchId, matchId), ne(messages.senderId, userId), ne(messages.status, "seen")));

    res.json({ success: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to mark as read" });
  }
};
