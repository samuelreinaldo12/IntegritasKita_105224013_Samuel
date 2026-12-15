import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const email = process.argv[2]?.trim();
if (!email) {
  throw new Error("Gunakan: npx tsx prisma/jadikan-admin.ts <email>");
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL belum diatur.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  const user = await prisma.user.update({
    where: { email },
    data: { role: "ADMIN" },
    select: { email: true },
  });
  console.log(`Peran ADMIN diberikan kepada ${user.email}.`);
} finally {
  await prisma.$disconnect();
}
