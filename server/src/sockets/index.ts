import { Server, Socket } from "socket.io";
import { chatSocket } from "./chat";
import { verifyToken } from "../utils/jwt";

export const setupSockets = (io: Server) => {
  // Authentication middleware for sockets
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication error"));

    const decoded = verifyToken(token);
    if (!decoded) return next(new Error("Authentication error"));

    (socket as any).user = decoded;
    next();
  });

  io.on("connection", (socket: Socket) => {
    const userId = (socket as any).user.id;
    console.log("User connected:", socket.id, "UserId:", userId);

    // Join a room specifically for this user to receive personal notifications (like matches)
    socket.join(userId);

    chatSocket(io, socket);

    // Video Call Signaling
    socket.on("call_user", (data: { to: string; signal: any }) => {
      io.to(data.to).emit("incoming_call", { from: userId, signal: data.signal });
    });

    socket.on("answer_call", (data: { to: string; signal: any }) => {
      io.to(data.to).emit("call_accepted", { signal: data.signal });
    });

    socket.on("end_call", (data: { to: string }) => {
      io.to(data.to).emit("call_ended");
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });
};
