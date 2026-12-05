const { PrismaClient } = require("@prisma/client");
const crypto = require("crypto");

const db = new PrismaClient();

async function main() {
  const apiKey = "vak_" + crypto.randomBytes(24).toString("hex");
  
  const account = await db.account.create({
    data: { email: "dev@voidauth.local", apiKey, plan: "r" },
  });

  const project = await db.project.create({
    data: { ownerId: account.id, name: "Main Hub" },
  });

  const script = await db.script.create({
    data: { projectId: project.id, name: "Demo Script" },
  });

  console.log("── seeded ──");
  console.log("api_key:    ", apiKey);
  console.log("project_id: ", project.id);
  console.log("script_id:  ", script.id);
  console.log("────────────");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());