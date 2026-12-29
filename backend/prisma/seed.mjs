import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const password = process.env.SEED_PASSWORD;
if (!password) throw new Error('SEED_PASSWORD is required');
const passwordHash = await bcrypt.hash(password, 12);

async function user(email, role, organizationId = null) {
  await prisma.user.upsert({ where: { email }, update: {}, create: { email, role, organizationId, passwordHash } });
}

await user('admin@agrisense.test', 'PLATFORM_ADMIN');
for (const [name, slug] of [['Green Valley', 'green'], ['Oasis Farms', 'oasis']]) {
  const org = await prisma.organization.upsert({ where: { name }, update: {}, create: { name } });
  await user('manager@' + slug + '.test', 'FARM_MANAGER', org.id);
  await user('operator@' + slug + '.test', 'OPERATOR', org.id);
  await prisma.farm.upsert({
    where: { organizationId_name: { organizationId: org.id, name: name + ' Farm' } },
    update: {},
    create: { name: name + ' Farm', organizationId: org.id },
  });
}
console.log('Seed done');
await prisma.$disconnect();
