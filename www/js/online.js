import { io } from "https://cdn.socket.io/4.7.5/socket.io.esm.min.js";

export function initOnlineSystem({ serverUrl, getState, onRemoteSync, onRemoteRemove, onChatMessage, onConnectionChange }) {
  if (!serverUrl || serverUrl.includes("YOUR-SERVER-URL")) return null;

  const socket = io(serverUrl, { transports: ["websocket", "polling"] });

  socket.on("connect", () => onConnectionChange(true));
  socket.on("disconnect", () => onConnectionChange(false));

  socket.on("currentPlayers", (players) => {
    Object.values(players).forEach((p) => onRemoteSync(p));
  });
  socket.on("playerJoined", (p) => onRemoteSync(p));
  socket.on("playerMoved", (p) => onRemoteSync(p));
  socket.on("playerDisconnected", (id) => onRemoteRemove(id));
  socket.on("worldChat", (msgObj) => onChatMessage(msgObj));

  setInterval(() => {
    if (!socket.connected) return;
    const st = getState();
    if (st.inLobby) return;
    socket.emit("playerMove", {
      cityId: st.cityId,
      x: st.x,
      z: st.z,
      angle: st.angle,
      color: st.color,
      inCar: st.inCar,
      coins: st.coins
    });
  }, 85);

  return {
    sendChat(text) {
      if (!socket.connected || !text.trim()) return;
      const st = getState();
      socket.emit("worldChat", { cityId: st.cityId, text: text.trim() });
    }
  };
}
