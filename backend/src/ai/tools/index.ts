import type { Intent } from '../classifier.js';
import { makeGetOrderStatus } from './getOrderStatus.tool.js';
import { searchFaq } from './searchFaq.tool.js';
import type { ToolSet } from "ai";


export function toolsForIntent(intent: Intent, userId: string): ToolSet {
  switch (intent) {
    case 'order_status':
    case 'refund':
    case 'complaint':
      return { getOrderStatus: makeGetOrderStatus(userId), searchFaq };
    case 'product_question':
      return { searchFaq };
    default:
      return {};
  }
}