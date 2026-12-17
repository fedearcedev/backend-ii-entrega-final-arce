import { Server } from 'socket.io';

import config from './config/config.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { registerRealtimeSocket } from './sockets/realtime.socket.js';
import { bootstrapMemory } from './utils/bootstrapMemory.js';

await connectDB();
await bootstrapMemory();

const app = createApp();

const httpServer = app.listen(config.port, () => {
  console.log(`Servidor escuchando en ${config.baseUrl} (persistencia: ${config.persistence})`);
});

// Websockets para la vista /realtimeproducts
const io = new Server(httpServer);
app.set('io', io);
registerRealtimeSocket(io);
