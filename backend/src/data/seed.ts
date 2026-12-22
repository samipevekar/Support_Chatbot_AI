import { prisma } from '../config/db.js';

const users = [
  { id: 'u1', name: 'User One' },
  { id: 'u2', name: 'User Two' },
];

const orders = [
  { id: 'A1042', userId: 'u1', status: 'shipped', eta: '2026-12-18' },
  { id: 'A1043', userId: 'u2', status: 'processing', eta: '2026-12-22' },
  { id: 'A1044', userId: 'u1', status: 'processing', eta: '2026-12-24' },
];

async function main() {
  for (const u of users) {
    await prisma.user.upsert({ where: { id: u.id }, update: u, create: u });
  }
  for (const o of orders) {
    await prisma.order.upsert({ where: { id: o.id }, update: o, create: o });
  }
  console.log('seeded', users.length, 'users and', orders.length, 'orders');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());