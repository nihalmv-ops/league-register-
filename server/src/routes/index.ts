import { Router } from 'express';
import healthRoutes from './health.routes';
import dashboardRoutes from './dashboard.routes';
import authRoutes from './auth.routes';
import playerRoutes from './player.routes';
import auctionRoutes from './auction.routes';
import posterRoutes from './poster.routes';
import teamRoutes from './team.routes';
import { adminLeagueRouter, publicLeagueRouter } from './league.routes';

const router = Router();

// Modular endpoints
router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/players', playerRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/', auctionRoutes);
router.use('/', teamRoutes);
router.use('/admin', posterRoutes);
router.use('/admin', adminLeagueRouter);
router.use('/public', publicLeagueRouter);

export default router;
