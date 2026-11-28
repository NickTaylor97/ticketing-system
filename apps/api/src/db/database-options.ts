import type { DataSourceOptions } from "typeorm";
import { databaseEntities } from "./entities";
import { InitialSchema1795824000000 } from "./migrations/1795824000000-initial-schema";
import { SeedTestData1795824000002 } from "./migrations/1795824000002-seed-test-data";

// Application-owned database configuration; pending migrations run at startup.
export const databaseOptions = {
  type: "postgres",
  host: process.env.PGHOST ?? "localhost",
  port: Number(process.env.PGPORT ?? 5432),
  username: process.env.PGUSER ?? "ticketing",
  password: process.env.PGPASSWORD ?? "ticketing_local_only",
  database: process.env.PGDATABASE ?? "ticketing",
  entities: databaseEntities,
  uuidExtension: "pgcrypto",
  installExtensions: false,
  synchronize: false,
  migrationsRun: true,
  migrationsTableName: "typeorm_migrations",
  migrations: [InitialSchema1795824000000, SeedTestData1795824000002],
} satisfies DataSourceOptions;
