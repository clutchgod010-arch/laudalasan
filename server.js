const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true } });
const PORT = process.env.PORT || 3000;
app.use(express.static("public"));
app.get("/health", (_, res) => res.json({ ok: true, game: "Kanpur Streets" }));

const rooms = new Map();
const makeCode = () => crypto.randomBytes(3).toString("hex").toUpperCase();

function roomSnapshot(code) {
  const room = rooms.get(code);
  return room ? [...room.players.values()] : [];
}

io.on("connection", socket => {
  socket.on("room:create", ({ name }, cb = () => {}) => {
    let code = makeCode();
    while (rooms.has(code)) code = makeCode();
    rooms.set(code, { players: new Map() });
    joinRoom(socket, code, name, cb);
  });

  socket.on("room:join", ({ code, name }, cb = () => {}) => {
    code = String(code || "").trim().toUpperCase();
    if (!rooms.has(code)) return cb({ ok: false, error: "Room not found. Check the code." });
    if (rooms.get(code).players.size >= 12) return cb({ ok: false, error: "Room is full (12 players max)." });
    joinRoom(socket, code, name, cb);
  });

  function joinRoom(sock, code, name, cb) {
    if (sock.data.room) leaveRoom(sock);
    const player = {
      id: sock.id,
      name: String(name || "Player").trim().slice(0, 16) || "Player",
      x: Math.random() * 8 - 4, y: 0, z: Math.random() * 8 - 4,
      rot: 0, vehicle: false, points: 0, color: Math.floor(Math.random() * 0xffffff)
    };
    sock.data.room = code;
    rooms.get(code).players.set(sock.id, player);
    sock.join(code);
    cb({ ok: true, code, id: sock.id, players: roomSnapshot(code) });
    sock.to(code).emit("player:joined", player);
    io.to(code).emit("room:players", roomSnapshot(code));
  }

  socket.on("player:update", state => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room || !room.players.has(socket.id)) return;
    const p = room.players.get(socket.id);
    p.x = clamp(state.x, -2000, 2000);
    p.y = clamp(state.y, -5, 100);
    p.z = clamp(state.z, -2000, 2000);
    p.rot = clamp(state.rot, -1000, 1000);
    p.vehicle = !!state.vehicle;
    socket.to(code).emit("player:moved", p);
  });

  socket.on("points:add", amount => {
    const code = socket.data.room, room = rooms.get(code);
    if (!room || !room.players.has(socket.id)) return;
    const p = room.players.get(socket.id);
    p.points += Math.max(0, Math.min(100, Number(amount) || 0));
    io.to(code).emit("room:players", roomSnapshot(code));
  });

  socket.on("room:leave", () => leaveRoom(socket));
  socket.on("disconnect", () => leaveRoom(socket));

  function leaveRoom(sock) {
    const code = sock.data.room;
    if (!code || !rooms.has(code)) return;
    const room = rooms.get(code);
    room.players.delete(sock.id);
    sock.to(code).emit("player:left", sock.id);
    sock.leave(code);
    sock.data.room = null;
    if (room.players.size === 0) rooms.delete(code);
    else io.to(code).emit("room:players", roomSnapshot(code));
  }
});

function clamp(v, min, max) {
  v = Number(v);
  return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : 0;
}

server.listen(PORT, "0.0.0.0", () => console.log(`Kanpur Streets running on ${PORT}`));
