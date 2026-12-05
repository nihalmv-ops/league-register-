import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from './config/env';
import { auctionEngine } from './services/auctionEngine';
import { ManagerPayload } from './middleware/auth';
import { logger } from './utils/logger';

export const setupSocketServer = (httpServer: HttpServer): SocketIOServer => {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: config.allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 30000,
    pingInterval: 10000,
  });

  // Attach io to the engine
  auctionEngine.setSocketServer(io);

  // Track per-socket bid cooldown to guard against duplicate/rapid-fire spam
  const lastBidTimestamp = new Map<string, number>();

  io.on('connection', (socket: Socket) => {
    logger.info(`🔌 Socket connected: ${socket.id}`);

    // Optional handshake token identification (projector stays public/unauthenticated)
    const handshakeToken = socket.handshake.auth?.token as string | undefined;
    if (handshakeToken) {
      try {
        const decoded = jwt.verify(handshakeToken, config.jwtSecret) as any;
        (socket.data as any).user = decoded;
      } catch {
        // Invalid optional token: client may still view public projector feed, bids require valid manager token
      }
    }

    // Join specific auction room (strictly public sanitized snapshot, never admin PII)
    socket.on('join:auction', async (data: { auctionId: string }) => {
      const auctionId = data?.auctionId || 'auc-2026';
      socket.join(`auction:${auctionId}`);
      logger.info(`📺 Socket ${socket.id} joined room auction:${auctionId}`);

      // Send immediate state snapshot
      try {
        const state = await auctionEngine.getAuctionState(auctionId, false);
        socket.emit('auction:state', state);
      } catch (err) {
        logger.warn('Failed to send initial socket state:', err);
      }
    });

    // Leave room
    socket.on('leave:auction', (data: { auctionId: string }) => {
      const auctionId = data?.auctionId;
      if (auctionId) {
        socket.leave(`auction:${auctionId}`);
      }
    });

    // Handle real-time Bid submission from Manager
    socket.on(
      'bid:place',
      async (data: { auctionId: string; amount: number; token: string }) => {
        try {
          if (!data || !data.auctionId || !data.amount || !data.token) {
            socket.emit('bid:rejected', {
              message: 'Invalid bid payload. Auction ID, amount, and manager token are required.',
            });
            return;
          }

          // Verify Manager JWT
          let decoded: ManagerPayload;
          try {
            decoded = jwt.verify(data.token, config.jwtSecret) as ManagerPayload;
            if (decoded.role !== 'manager' || !decoded.id) {
              socket.emit('bid:rejected', {
                message: 'Unauthorized: Only team managers can place bids.',
              });
              return;
            }
          } catch {
            socket.emit('bid:rejected', {
              message: 'Authentication failed: Invalid or expired manager token.',
            });
            return;
          }

          const now = Date.now();
          const prev = lastBidTimestamp.get(socket.id) || 0;
          if (now - prev < 200) {
            socket.emit('bid:rejected', {
              message: 'Please wait a moment before placing another bid.',
            });
            return;
          }
          lastBidTimestamp.set(socket.id, now);

          const numericAmount = Number(data.amount);
          if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            socket.emit('bid:rejected', {
              message: 'Invalid bid amount.',
            });
            return;
          }

          // Execute bid through auction engine
          const result = await auctionEngine.placeBid(
            data.auctionId,
            decoded.id,
            numericAmount
          );

          socket.emit('bid:accepted', {
            message: `Bid of $${numericAmount.toLocaleString()} accepted!`,
            bid: result.bid,
          });
        } catch (err: any) {
          logger.warn(`Bid rejection for socket ${socket.id}:`, err.message);
          socket.emit('bid:rejected', {
            message: err.message || 'Bid could not be accepted.',
          });
        }
      }
    );

    socket.on('disconnect', () => {
      lastBidTimestamp.delete(socket.id);
      logger.info(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};
