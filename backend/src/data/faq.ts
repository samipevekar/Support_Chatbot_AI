export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export const faq: FaqEntry[] = [
  { id: 'delivery-time', question: 'How long does delivery take?', answer: 'Standard delivery takes 3-5 business days.' },
  { id: 'refund-policy', question: 'What is your refund and return policy?', answer: 'Returns are accepted within 30 days of delivery. Refunds go back to the original payment method in 5-7 business days.' },
  { id: 'cancel-order', question: 'How do I cancel my order?', answer: 'You can cancel before the order is shipped from the My Orders page.' },
  { id: 'track-order', question: 'How can I track my order?', answer: 'Open My Orders and click Track on the order.' },
  { id: 'payment-methods', question: 'Which payment methods do you accept?', answer: 'We accept UPI, cards, net banking and cash on delivery.' },
  { id: 'return-shipping', question: 'Who pays for return shipping?', answer: 'Return shipping is free for damaged or wrong items. For other returns, a flat fee applies.' },
  { id: 'support-hours', question: 'What are your support hours?', answer: 'Support is available 9am to 6pm IST, Monday to Saturday.' },
  { id: 'international', question: 'Do you ship internationally?', answer: 'Currently we ship only within India.' },
  { id: 'change-address', question: 'Can I change my delivery address?', answer: 'The address can be changed before the order ships, from the My Orders page.' },
  { id: 'damaged-item', question: 'What if my item arrives damaged?', answer: 'Report it within 7 days of delivery with a photo and we will send a replacement or refund.' },
];