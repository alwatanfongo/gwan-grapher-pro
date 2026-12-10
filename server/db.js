import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import { hashPassword } from "./auth.js";

const { Pool } = pg;
const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "postgres", "schema.sql");

export const state = {
  pool: null,
  ready: false,
  lastError: ""
};

export function configured() {
  return Boolean(state.ready && state.pool);
}

export async function query(text, params) {
  if (!state.pool) throw Object.assign(new Error("The database is not connected."), { status: 503 });
  return state.pool.query(text, params);
}

async function ensureOwner() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");
  const reset = String(process.env.ADMIN_RESET_PASSWORD || "").toLowerCase() === "true";
  const existing = await state.pool.query("select email from admins where id = 1");
  if (!existing.rows[0]) {
    if (!email || password.length < 10) {
      console.warn("No owner account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters), then restart.");
      return;
    }
    await state.pool.query(
      "insert into admins (id, email, password_hash) values (1, $1, $2)",
      [email, await hashPassword(password)]
    );
    console.log("Owner account created for " + email + ". Remove ADMIN_PASSWORD from Coolify after you sign in.");
    return;
  }
  if (reset) {
    if (password.length < 10) {
      console.warn("ADMIN_RESET_PASSWORD is true, but ADMIN_PASSWORD is missing or shorter than 10 characters. The password was not changed.");
      return;
    }
    const nextEmail = email || existing.rows[0].email;
    await state.pool.query("update admins set email = $1, password_hash = $2 where id = 1", [nextEmail, await hashPassword(password)]);
    await state.pool.query("delete from sessions");
    console.warn("Owner password was reset. Set ADMIN_RESET_PASSWORD=false and remove ADMIN_PASSWORD, then redeploy.");
    return;
  }
  if (process.env.ADMIN_PASSWORD) {
    console.warn("ADMIN_PASSWORD is set, but the owner already exists, so it was ignored. Remove it from the Coolify environment.");
  }
}

export async function connectDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    state.ready = false;
    state.lastError = "DATABASE_URL is not set.";
    return false;
  }
  const pool = new Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 8000 });
  try {
    await pool.query("select 1");
    const schema = fs.readFileSync(schemaPath, "utf8");
    await pool.query(schema);
    await pool.query("alter table media add column if not exists subcategory text");
    await pool.query(`
      do $$
      begin
        if not exists (select 1 from pg_constraint where conname = 'media_subcategory_check') then
          alter table media add constraint media_subcategory_check
            check (subcategory is null or subcategory in ('moments', 'portrait', 'ceremony'));
        end if;
      end $$;
    `);
    state.pool = pool;
    await ensureOwner();
    state.ready = true;
    state.lastError = "";
    return true;
  } catch (error) {
    state.ready = false;
    state.lastError = error.message || "Database connection failed.";
    console.error("Database is not ready:", state.lastError);
    await pool.end().catch(() => {});
    if (state.pool === pool) state.pool = null;
    return false;
  }
}

export function watchDatabase() {
  connectDatabase().catch((error) => console.error(error));
  setInterval(() => {
    if (!state.ready) connectDatabase().catch((error) => console.error(error));
  }, 30000).unref();
}
