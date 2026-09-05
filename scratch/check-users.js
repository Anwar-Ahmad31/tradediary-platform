const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.user.count();
  console.log('Total users in DB:', count);

  let demoUser = await prisma.user.findFirst({
    where: { email: 'demo@tradediary.com' }
  });

  if (!demoUser) {
    const passwordHash = await bcrypt.hash('password123', 10);
    demoUser = await prisma.user.create({
      data: {
        name: 'Demo Trader',
        email: 'demo@tradediary.com',
        passwordHash,
        baseCurrency: 'INR',
        plan: 'PRO',
      }
    });
    console.log('Created Demo Account: demo@tradediary.com / password123');
  } else {
    console.log('Demo Account exists: demo@tradediary.com');
  }
}

main()
  .catch(err => console.error(err))
  .finally(() => prisma.$disconnect());
