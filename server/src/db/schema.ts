import { mysqlTable, varchar, text, int, timestamp, mysqlEnum, json, uniqueIndex, index } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(), // We'll use UUIDs generated in app
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const profiles = mysqlTable("profiles", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => users.id),
  name: varchar("name", { length: 100 }).notNull(),
  bio: text("bio"),
  age: int("age").notNull(),
  gender: mysqlEnum("gender", ["male", "female", "other"]).notNull(),
  photos: json("photos"), // Array of URL strings
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const swipes = mysqlTable(
  "swipes",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    swiperId: varchar("swiper_id", { length: 36 })
      .notNull()
      .references(() => users.id),
    targetId: varchar("target_id", { length: 36 })
      .notNull()
      .references(() => users.id),
    direction: mysqlEnum("direction", ["left", "right"]).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => ({
    uniqueSwipe: uniqueIndex("unique_swipe").on(table.swiperId, table.targetId),
  }),
);

export const matches = mysqlTable(
  "matches",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userA: varchar("user_a", { length: 36 })
      .notNull()
      .references(() => users.id),
    userB: varchar("user_b", { length: 36 })
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => ({
    usersIndex: index("users_idx").on(table.userA, table.userB),
  }),
);

export const messages = mysqlTable(
  "messages",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    matchId: varchar("match_id", { length: 36 })
      .notNull()
      .references(() => matches.id),
    senderId: varchar("sender_id", { length: 36 })
      .notNull()
      .references(() => users.id),
    content: text("content"),
    type: mysqlEnum("type", ["text", "image", "emoji"]).default("text"),
    status: mysqlEnum("status", ["sent", "delivered", "seen"]).default("sent"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => ({
    matchIndex: index("match_idx").on(table.matchId),
  }),
);

export const messageAttachments = mysqlTable("message_attachments", {
  id: varchar("id", { length: 36 }).primaryKey(),
  messageId: varchar("message_id", { length: 36 })
    .notNull()
    .references(() => messages.id),
  url: varchar("url", { length: 500 }).notNull(),
  fileType: varchar("file_type", { length: 50 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});
