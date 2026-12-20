
import { tool } from 'ai';
import { z } from 'zod';
import { orders } from '../../data/orders.js';

// userId is captured from the server; the model can never set it
export function makeGetOrderStatus(userId: string) {
  return tool({
    description:
      'Get the shipping status and delivery estimate of ONE order of the current customer. Needs an order id like A1042. Not for refund policy questions.',
    inputSchema: z.object({ orderId: z.string().describe('Order id like A1042') }),
    execute: async ({ orderId }) => {
      try {
        const id = orderId.toUpperCase();
        const order = orders[id];
        if (!order || order.userId !== userId) return { error: 'Order not found' };
        return { orderId: id, status: order.status, eta: order.eta };
      } catch (e) {
        console.error('[tool error] getOrderStatus:', e);
        return { error: 'Order service is temporarily unavailable.' };
      }
    },
  });
}