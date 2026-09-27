let prismaInstance: any;

try {
  const prismaModule: any = await import('@prisma/client');
  const PrismaClientClass = prismaModule.PrismaClient;
  if (PrismaClientClass) {
    prismaInstance = new PrismaClientClass();
  }
} catch (err) {
  // Graceful fallback when @prisma/client build artifacts are not present
  prismaInstance = null;
}

if (!prismaInstance) {
  prismaInstance = {
    recipient: {
      upsert: () => Promise.reject(new Error('Prisma DB not initialized')),
      findMany: () => Promise.reject(new Error('Prisma DB not initialized')),
      count: () => Promise.reject(new Error('Prisma DB not initialized')),
    },
    campaign: {
      create: () => Promise.reject(new Error('Prisma DB not initialized')),
      findUnique: () => Promise.reject(new Error('Prisma DB not initialized')),
      findMany: () => Promise.reject(new Error('Prisma DB not initialized')),
      update: () => Promise.reject(new Error('Prisma DB not initialized')),
      count: () => Promise.reject(new Error('Prisma DB not initialized')),
    },
    campaignRecipient: {
      update: () => Promise.reject(new Error('Prisma DB not initialized')),
      updateMany: () => Promise.reject(new Error('Prisma DB not initialized')),
      findMany: () => Promise.reject(new Error('Prisma DB not initialized')),
    },
    message: {
      create: () => Promise.reject(new Error('Prisma DB not initialized')),
      findMany: () => Promise.reject(new Error('Prisma DB not initialized')),
    },
    apiEvent: {
      create: () => Promise.reject(new Error('Prisma DB not initialized')),
    },
  };
}

export const prisma = prismaInstance;
