import { tool } from 'ai';
import { z } from 'zod';
import { prisma } from '../../config/db.js';

export function makeGetOrderStatus(userId: string) {
  return tool({
    description:
      'Get the shipping status and delivery estimate of ONE order of the current customer. Needs an order id like A1042. Not for refund policy questions.',
    inputSchema: z.object({ orderId: z.string().describe('Order id like A1042') }),
    execute: async ({ orderId }) => {
      try {
        const id = orderId.trim().toUpperCase();
        // the user check is part of the query itself
        const order = await prisma.order.findFirst({ where: { id, userId } });
        if (!order) return { error: 'Order not found' };
        return { orderId: order.id, status: order.status, eta: order.eta };
      } catch (e) {
        console.error('[tool error] getOrderStatus:', e);
        return { error: 'Order service is temporarily unavailable.' };
      }
    },
  });
}