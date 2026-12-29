import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const defaults = [
  { metric: 'SOIL_MOISTURE', type: 'BELOW', threshold: 25, severity: 'WARNING' },
  { metric: 'AIR_TEMPERATURE', type: 'ABOVE', threshold: 38, severity: 'WARNING' },
  { metric: 'WATER_FLOW', type: 'ABOVE', threshold: 40, severity: 'CRITICAL' },
  { metric: 'RESERVOIR_LEVEL', type: 'BELOW', threshold: 20, severity: 'CRITICAL' },
  ...['SOIL_MOISTURE', 'AIR_TEMPERATURE', 'AIR_HUMIDITY', 'WATER_FLOW', 'RESERVOIR_LEVEL'].map((metric) => ({ metric, type: 'MISSING', threshold: 45, severity: 'WARNING' })),
];
for (const org of await prisma.organization.findMany()) {
  if (await prisma.rule.count({ where: { organizationId: org.id } })) continue;
  await prisma.rule.createMany({ data: defaults.map((rule) => ({ ...rule, organizationId: org.id })) });
}
console.log('Rules ready');
await prisma.$disconnect();
