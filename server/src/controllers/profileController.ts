import { Request, Response } from "express";
import { db } from "../db";
import { profiles, users } from "../db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

// Middleware should populate req.user (I need to define type for Request with user)
// For now I assume req.body or a middleware does it.

export const createProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id; // From Auth Middleware
    const { name, age, gender, bio, photos } = req.body;

    const id = uuidv4();
    await db.insert(profiles).values({
      id,
      userId,
      name,
      age: parseInt(age),
      gender,
      bio,
      photos,
    });

    const profile = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
    res.status(201).json(profile[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create profile" });
  }
};

export const getMyProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const profile = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);

    if (profile.length === 0) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }
    res.json(profile[0]);
  } catch (e) {
    res.status(500).json({ error: "Error fetching profile" });
  }
};
