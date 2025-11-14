const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../src/utils/crypto');

const prisma = new PrismaClient();

const seed = async () => {
  const adminEmail = 'admin@geledek888.com';
  const passwordHash = await hashPassword('Admin123!');
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      username: 'admin',
      email: adminEmail,
      passwordHash,
      role: 'admin',
      emailVerified: true
    }
  });

  await prisma.slotGame.upsert({
    where: { slug: 'electric-storm' },
    update: {},
    create: {
      name: 'Electric Storm',
      slug: 'electric-storm',
      description: 'High-voltage 5x3 slot with medium volatility',
      theme: 'electric',
      rtpPercentage: 96.5,
      minBet: 1,
      maxBet: 100,
      reels: 5,
      paylines: 20,
      symbols: [
        { key: 'wild', label: 'Wild', multiplier: 10, weight: 1 },
        { key: 'seven', label: 'Seven', multiplier: 6, weight: 2 },
        { key: 'star', label: 'Star', multiplier: 4, weight: 3 },
        { key: 'fruit', label: 'Fruit', multiplier: 2, weight: 5 }
      ]
    }
  });

  await prisma.lotteryDraw.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Weekly Jackpot',
      description: 'Pick 6 numbers between 1 and 50',
      ticketPrice: 5,
      jackpotAmount: 5000,
      numberRangeMin: 1,
      numberRangeMax: 50,
      numbersToPick: 6,
      drawDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'open'
    }
  });
};

seed()
  .then(() => {
    console.log('Database seeded');
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
