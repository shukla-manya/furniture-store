import { io } from "socket.io-client";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "http://localhost:4000";

let socket: ReturnType<typeof io> | null = null;

export function getSocket() {
  if (typeof window === "undefined") return null;
  if (!socket) socket = io(WS_URL, { path: "/socket.io", autoConnect: true });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
