import { Server, Socket } from "socket.io";
import { db } from "../db";
import { messages, matches } from "../db/schema";
import { v4 as uuidv4 } from "uuid";
import { eq } from "drizzle-orm";

export const chatSocket = (io: Server, socket: Socket) => {
  socket.on("join_chat", (matchId: string) => {
    socket.join(matchId);
    console.log(`User ${socket.id} joined room ${matchId}`);
  });

  socket.on("leave_chat", (matchId: string) => {
    socket.leave(matchId);
  });

  socket.on(
    "send_message",
    async (payload: { matchId: string; content: string; senderId: string; type: "text" | "image" | "emoji" }) => {
      try {
        const { matchId, content, senderId, type } = payload;

        // Save to DB
        const id = uuidv4();
        await db.insert(messages).values({
          id,
          matchId,
          senderId,
          content,
          type,
          status: "sent",
        });

        // Emit to room
        const msg = {
          id,
          matchId,
          senderId,
          content,
          type,
          status: "sent",
          createdAt: new Date(),
        };

        io.to(matchId).emit("receive_message", msg);

        // Also notify the receiver specifically for unread count updates
        const match = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
        if (match.length > 0) {
          const receiverId = match[0].userA === senderId ? match[0].userB : match[0].userA;
          io.to(receiverId).emit("message_notification", { matchId });
        }
      } catch (error) {
        console.error("Error in send_message:", error);
      }
    },
  );
};
