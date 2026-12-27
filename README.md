# Kanpur Streets — multiplayer browser game

An original, self-contained multiplayer open-world driving prototype. It does not reuse Bhaukaal's proprietary code or bundled assets. The city is procedurally assembled from original geometry.

## Run locally
1. Install Node.js 18+.
2. Extract this ZIP.
3. In this folder run `npm install`
4. Run `npm start`
5. Open `http://localhost:3000` in a browser.

To play with friends over the internet, deploy this folder to a Node.js host that supports persistent WebSocket connections (for example Render, Railway, Fly.io, or a VPS). Set the service start command to `npm start`; the app listens on `process.env.PORT`.

## Current features
- Private room creation and 6-character room codes
- Shareable invite URL (`?room=CODE`)
- Up to 12 players per room
- Live player position and facing synchronisation
- Switch between walking and a simple drivable car with E
- Floating player-name labels
- Player list with points
- Click a player in the list to follow them
- Procedurally generated city blocks, roads and buildings

## Controls
- WASD / arrow keys: move or drive
- E: enter/exit vehicle
- Shift: sprint on foot
- Click a player in the crew list: follow/unfollow

## Important status / limitations
This is a working starter game, not a finished GTA-scale recreation. The world, character and vehicle are original placeholder geometry. Current movement sync is client-driven and suitable for a small prototype, not a cheat-resistant production server. It does not yet include detailed vehicle physics, collision, missions, combat, persistence, voice chat, mobile controls, or a high-detail Kanpur map. Those require iterative development and testing. No public deployment has been performed by this ZIP.
