import dotenv from "dotenv";
dotenv.config();

import { UserFactory } from "./factories/user.factory";

async function seed() {
  console.log("Iniciando seed de usuarios...\n");

  const results = await UserFactory.seedAll();

  for (const result of results) {
    if (result.error) {
      console.log(`  ✗ ${result.email} — Error: ${result.error}`);
    } else {
      console.log(`  ✓ ${result.email} (${result.user?.id})`);
    }
  }

  console.log(`\nSeed completado: ${results.filter((r) => !r.error).length}/${results.length} usuarios creados`);

  const users = UserFactory.getDefaultUsers();
  console.log("\nCredenciales de prueba:");
  console.log("─".repeat(50));
  for (const u of users) {
    console.log(`  ${u.role.padEnd(12)} | ${u.email} | ${u.password}`);
  }
}

seed().catch(console.error);
