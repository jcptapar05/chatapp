import { Request, Response } from "express";
import { db } from "../db";
import { users, profiles, swipes, matches, messages } from "../db/schema";
import { eq, and, ne, notInArray, sql, inArray } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

export const getFeed = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    // Get IDs user has already swiped
    const userSwipes = await db.select({ targetId: swipes.targetId }).from(swipes).where(eq(swipes.swiperId, userId));

    const swipedIds = userSwipes.map((s) => s.targetId);
    swipedIds.push(userId); // Exclude self

    // Fetch profiles not in swipedIds
    // Drizzle `notInArray` requires non-empty array
    const results = await db
      .select()
      .from(profiles)
      .where(swipedIds.length > 0 ? notInArray(profiles.userId, swipedIds) : ne(profiles.userId, userId))
      .limit(20);

    res.json(results);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch feed" });
  }
};

export const swipe = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { targetId, direction } = req.body;

    if (!targetId || !direction) {
      res.status(400).json({ error: "Missing targetId or direction" });
      return;
    }

    const id = uuidv4();
    await db.insert(swipes).values({
      id,
      swiperId: userId,
      targetId,
      direction,
    });

    let isMatch = false;

    if (direction === "right") {
      // Check if target matches me
      const mutual = await db
        .select()
        .from(swipes)
        .where(and(eq(swipes.swiperId, targetId), eq(swipes.targetId, userId), eq(swipes.direction, "right")))
        .limit(1);

      if (mutual.length > 0) {
        isMatch = true;
        const matchId = uuidv4();
        await db.insert(matches).values({
          id: matchId,
          userA: userId,
          userB: targetId,
        });

        // Emit socket event for "New Match" to both users
        const io = req.app.locals.io;
        if (io) {
          io.to(userId).emit("new_match", { partnerId: targetId });
          io.to(targetId).emit("new_match", { partnerId: userId });
        }
      }
    }

    res.json({ success: true, isMatch });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Swipe failed" });
  }
};

export const getMatches = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    // Find matches where user is A or B
    const myMatches = await db
      .select()
      .from(matches)
      .where(sql`${matches.userA} = ${userId} OR ${matches.userB} = ${userId}`);

    const otherUserIds = myMatches.map((m) => (m.userA === userId ? m.userB : m.userA));
    const matchIds = myMatches.map((m) => m.id);

    if (otherUserIds.length === 0) {
      res.json([]);
      return;
    }

    const matchProfiles = await db
      .select()
      .from(profiles)
      .where(
        sql`${profiles.userId} IN (${sql.join(
          otherUserIds.map((id) => sql`${id}`),
          sql`, `,
        )})`,
      );

    // Fetch unread counts
    const unreadCounts = await db
      .select({
        matchId: messages.matchId,
        count: sql<number>`count(*)`,
      })
      .from(messages)
      .where(and(inArray(messages.matchId, matchIds), ne(messages.senderId, userId), ne(messages.status, "seen")))
      .groupBy(messages.matchId);

    // Map back to match structure
    const result = myMatches.map((m) => {
      const otherId = m.userA === userId ? m.userB : m.userA;
      const profile = matchProfiles.find((p) => p.userId === otherId);
      const unreadCount = unreadCounts.find((u) => u.matchId === m.id)?.count || 0;
      return {
        id: m.id,
        user: profile,
        unreadCount: Number(unreadCount),
      };
    });

    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch matches" });
  }
};
