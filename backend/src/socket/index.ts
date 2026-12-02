import { type Server as HttpServer } from "http";
import { Server } from "socket.io";
import { env } from "../config/env.js";

let ioInstance: Server | null = null;

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: env.frontendUrl },
    path: "/socket.io",
  });

  io.on("connection", (socket) => {
    socket.on("join", (room: string) => {
      socket.join(room);
    });
    socket.on("leave", (room: string) => {
      socket.leave(room);
    });
  });

  ioInstance = io;
  return io;
}

export function getIO(): Server | null {
  return ioInstance ?? null;
}

export function emitOrderUpdated(orderId: string, payload: { orderId: string; status: string; [key: string]: unknown }): void {
  getIO()?.to(`order:${orderId}`).emit("order:updated", payload);
}

export function emitAdminNotification(event: string, payload: Record<string, unknown>): void {
  getIO()?.to("admin").emit(event, payload);
}

export type SocketApp = ReturnType<typeof createSocketServer>;
