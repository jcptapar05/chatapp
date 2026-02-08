import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { db } from "../db";
import { users, profiles } from "../db/schema";
import { eq } from "drizzle-orm";
import { signToken } from "../utils/jwt";
import { v4 as uuidv4 } from "uuid";

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "User already exists" });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = uuidv4();

    await db.insert(users).values({
      id,
      email,
      passwordHash: hashedPassword,
    });

    const token = signToken({ id, email });

    res.status(201).json({
      user: { id, email, token },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const userRecords = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (userRecords.length === 0) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const user = userRecords[0];
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = signToken({ id: user.id, email: user.email });

    // Get profile if exists
    const profileRecords = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
    const profile = profileRecords.length > 0 ? profileRecords[0] : null;

    res.json({
      user: { id: user.id, email: user.email, token },
      profile,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
};
