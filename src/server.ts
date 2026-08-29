import http from 'http';
import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';
import { initSocket } from './realtime/socket';

async function startServer() {
  await connectDB();

  // Express's app.listen() is really just http.createServer(app).listen() under the hood.
  // We create the http.Server explicitly here so Socket.IO can attach to the same server
  // and share the same port, rather than needing a second listener/port.
  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`Server is running on port ${env.port}`);
  });
}

startServer();