/**
 * Auth Routes
 *
 * Phone OTP authentication flow:
 * 1. Client requests OTP → send via WhatsApp
 * 2. Client submits OTP → verify → return JWT
 * 3. Client uses JWT for all subsequent API calls
 */

import type { FastifyPluginAsync } from 'fastify';
import { RequestOtpSchema, VerifyOtpSchema } from '@replai/shared';

// In-memory OTP store for development. Use Redis in production.
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

export const authRoutes: FastifyPluginAsync = async (app) => {
  /** POST /auth/request-otp — Send OTP to phone via WhatsApp */
  app.post('/request-otp', async (request, reply) => {
    try {
      const body = RequestOtpSchema.parse(request.body);

      // Check if user exists
      const user = await app.prisma.user.findFirst({
        where: { phone: body.phone, isActive: true },
      });

      if (!user) {
        return reply.code(404).send({ error: 'Phone number not registered' });
      }

      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = Date.now() + (app.env.OTP_EXPIRY_SECONDS * 1000);

      // Store OTP (in-memory for dev, Redis for prod)
      otpStore.set(body.phone, { otp, expiresAt });

      // TODO: Send OTP via WhatsApp template message
      // For development, log it
      app.log.info({ phone: body.phone, otp }, '🔑 OTP generated (dev mode)');

      return { success: true, message: 'OTP sent to your WhatsApp' };
    } catch (error) {
      app.log.error(error, 'Error requesting OTP');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** POST /auth/verify-otp — Verify OTP and return JWT */
  app.post('/verify-otp', async (request, reply) => {
    try {
      const body = VerifyOtpSchema.parse(request.body);

      // Check stored OTP
      const stored = otpStore.get(body.phone);
      if (!stored || stored.otp !== body.otp) {
        return reply.code(401).send({ error: 'Invalid OTP' });
      }

      if (Date.now() > stored.expiresAt) {
        otpStore.delete(body.phone);
        return reply.code(401).send({ error: 'OTP expired' });
      }

      // Clear used OTP
      otpStore.delete(body.phone);

      // Find user
      const user = await app.prisma.user.findFirst({
        where: { phone: body.phone, isActive: true },
        include: { tenant: true },
      });

      if (!user) {
        return reply.code(404).send({ error: 'User not found' });
      }

      // Update last login
      await app.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      // Generate JWT
      // TODO: Use @fastify/jwt for proper JWT management
      const token = Buffer.from(
        JSON.stringify({
          userId: user.id,
          tenantId: user.tenantId,
          role: user.role,
          exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60, // 7 days
        }),
      ).toString('base64');

      return {
        token,
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          tenantId: user.tenantId,
          tenantName: user.tenant.name,
        },
      };
    } catch (error) {
      app.log.error(error, 'Error verifying OTP');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** POST /auth/refresh — Refresh JWT token */
  app.post('/refresh', async (request, reply) => {
    // TODO: Implement JWT refresh
    return reply.code(501).send({ error: 'Token refresh not yet implemented' });
  });
};
