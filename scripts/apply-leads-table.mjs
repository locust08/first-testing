#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Client } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sqlFilePath = path.join(__dirname, "create-leads-table.sql");

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }

  return value;
}

function normalizeConnectionString(rawConnectionString) {
  try {
    // Already valid, return unchanged.
    new URL(rawConnectionString);
    return rawConnectionString;
  } catch {
    const protocolSeparator = rawConnectionString.indexOf("://");
    if (protocolSeparator === -1) {
      throw new Error("Invalid Supabase DB connection string");
    }

    const protocol = rawConnectionString.slice(0, protocolSeparator + 3);
    const remainder = rawConnectionString.slice(protocolSeparator + 3);
    const atIndex = remainder.lastIndexOf("@");
    if (atIndex === -1) {
      throw new Error("Invalid Supabase DB connection string");
    }

    const auth = remainder.slice(0, atIndex);
    const hostAndPath = remainder.slice(atIndex + 1);
    const authSeparator = auth.indexOf(":");
    if (authSeparator === -1) {
      throw new Error("Invalid Supabase DB connection string");
    }

    const username = auth.slice(0, authSeparator);
    const password = auth.slice(authSeparator + 1);
    const hostSeparator = hostAndPath.indexOf("/");
    if (hostSeparator === -1) {
      throw new Error("Invalid Supabase DB connection string");
    }

    const host = hostAndPath.slice(0, hostSeparator);
    const pathAndQuery = hostAndPath.slice(hostSeparator);
    return `${protocol}${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}${pathAndQuery}`;
  }
}

async function main() {
  const connectionString = normalizeConnectionString(requireEnv("SUPABASE_DB_URL"));
  const sql = await fs.readFile(sqlFilePath, "utf8");
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  try {
    await client.query("begin");
    await client.query(sql);

    const verification = await client.query(
      `select exists (
        select 1
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relname = 'leads_<PROJECT_SLUG>'
          and c.relkind = 'r'
      ) as table_exists`,
    );
    const tableExists = verification.rows[0]?.table_exists === true;

    if (!tableExists) {
      throw new Error("Supabase table verification failed after applying SQL");
    }

    await client.query("commit");
    console.log(JSON.stringify({
      applied: true,
      tableName: 'public."leads_<PROJECT_SLUG>"',
      sqlFilePath,
    }, null, 2));
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
