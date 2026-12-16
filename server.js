const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 3000;
const players = {};

io.on("connection", (socket) => {
  players[socket.id] = {
    id: socket.id,
    cityId: "ain_el_aouda",
    x: 0, z: 0, angle: 0,
    color: 0xdc2626, inCar: true, coins: 200
  };

  socket.emit("currentPlayers", players);
  socket.broadcast.emit("playerJoined", players[socket.id]);

  socket.on("playerMove", (data) => {
    const p = players[socket.id];
    if (!p) return;
    p.cityId = data.cityId ?? p.cityId;
    p.x = Number(data.x) || 0;
    p.z = Number(data.z) || 0;
    p.angle = Number(data.angle) || 0;
    p.color = data.color ?? p.color;
    p.inCar = Boolean(data.inCar);
    p.coins = Number(data.coins) ?? p.coins;
    socket.broadcast.emit("playerMoved", p);
  });

  socket.on("worldChat", (payload) => {
    const p = players[socket.id];
    if (!p || !payload || !payload.text) return;
    io.emit("worldChat", {
      senderId: socket.id.slice(0, 5),
      cityId: payload.cityId || p.cityId,
      text: String(payload.text).slice(0, 140)
    });
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
    io.emit("playerDisconnected", socket.id);
  });
});

app.get("/", (_, res) => res.send("Morocco Open 3D Multiplayer Server Online"));
server.listen(PORT, () => console.log("Listening on", PORT));
