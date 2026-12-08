#!/usr/bin/env node
/**
 * CampusCare — Secure IT / Developer Initial Admin Provisioning Script
 *
 * SECURITY RULES:
 * - Run ONLY locally or in a secured server/CI terminal by IT / Developer.
 * - NEVER expose this script or SUPABASE_SERVICE_ROLE_KEY to the browser or frontend.
 * - NEVER commit .env.local or actual credentials to Git.
 *
 * Usage:
 *   node scripts/provision-admin.mjs --email admin@campus.ac.id --name "CampusCare Admin"
 *   node scripts/provision-admin.mjs --check     (verify config & existing Admin count without creating anything)
 *   node scripts/provision-admin.mjs --email ... --name ... --allow-additional   (explicitly allow >1 Admin)
 *
 * Password input:
 *   Pass via ADMIN_INITIAL_PASSWORD environment variable, OR leave unset to be prompted interactively.
 *   Never pass raw passwords as CLI flags so they do not appear in shell history or process lists.
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { createRequire } from "node:module";

if (typeof window !== "undefined") {
  throw new Error("provision-admin.mjs must only be executed in Node.js by IT/Developer.");
}

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const content = fs.readFileSync(filePath, "utf8");
  const parsed = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    parsed[key] = val;
  }
  return parsed;
}

function getEnvValue(key, fileEnv) {
  const raw = (process.env[key] ?? fileEnv[key] ?? "").trim();
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    return raw.slice(1, -1).trim();
  }
  return raw;
}

function parseArgs(argv) {
  const args = {
    email: "",
    name: "",
    checkOnly: false,
    allowAdditional: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else if (arg === "--check") {
      args.checkOnly = true;
    } else if (arg === "--allow-additional") {
      args.allowAdditional = true;
    } else if (arg === "--email" && argv[i + 1]) {
      args.email = argv[++i];
    } else if (arg === "--name" && argv[i + 1]) {
      args.name = argv[++i];
    } else if (arg === "--password") {
      console.error(
        "ERROR: Do not pass passwords via CLI flags (visible in shell history/process list).\n" +
          "Set ADMIN_INITIAL_PASSWORD in your terminal environment or enter it interactively when prompted."
      );
      process.exit(1);
    }
  }
  return args;
}

function validateEmail(raw) {
  const value = raw.trim().toLowerCase();
  if (!value) return { ok: false, error: "Email address is required." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  return { ok: true, value };
}

function validateStrongPassword(password) {
  const missing = [];
  if (password.length < 8) missing.push("at least 8 characters");
  if (!/[A-Z]/.test(password)) missing.push("an uppercase letter");
  if (!/[a-z]/.test(password)) missing.push("a lowercase letter");
  if (!/[0-9]/.test(password)) missing.push("a number");
  if (!/[^A-Za-z0-9\s]/.test(password)) missing.push("a special character");
  if (missing.length > 0) {
    return { ok: false, error: `Password must contain ${missing.join(", ")}.` };
  }
  return { ok: true };
}

function promptQuestion(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function promptHiddenPassword(query) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(
        new Error(
          "Non-interactive terminal detected. Provide ADMIN_INITIAL_PASSWORD in the environment."
        )
      );
      return;
    }
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(query);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let password = "";
    const onData = (ch) => {
      if (ch === "\r" || ch === "\n" || ch === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(password);
      } else if (ch === "\u0003") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\nAborted.\n");
        process.exit(130);
      } else if (ch === "\u007f" || ch === "\b") {
        if (password.length > 0) {
          password = password.slice(0, -1);
          stdout.write("\b \b");
        }
      } else {
        password += ch;
        stdout.write("*");
      }
    };
    stdin.on("data", onData);
  });
}

function printUsage() {
  console.log(`CampusCare — IT / Developer Admin Provisioning Tool

Usage:
  node scripts/provision-admin.mjs --check
  node scripts/provision-admin.mjs --email admin@campus.ac.id --name "IT Administrator"
  node scripts/provision-admin.mjs --email admin@campus.ac.id --name "IT Administrator" --allow-additional

Required server environment variables (process env or .env.local):
  NEXT_PUBLIC_SUPABASE_URL
  SUPABASE_SERVICE_ROLE_KEY   (server-only; NEVER expose with NEXT_PUBLIC_)

Optional environment variable:
  ADMIN_INITIAL_PASSWORD      (if unset, prompts interactively with hidden input)
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
  const fileEnv = loadEnvFile(path.join(repoRoot, ".env.local"));

  const supabaseUrl = getEnvValue("NEXT_PUBLIC_SUPABASE_URL", fileEnv);
  const serviceRoleKey = getEnvValue("SUPABASE_SERVICE_ROLE_KEY", fileEnv);

  if (!supabaseUrl || supabaseUrl.includes("your-project-id")) {
    console.error("ERROR: NEXT_PUBLIC_SUPABASE_URL is missing or uses a placeholder value.");
    process.exit(1);
  }

  if (!serviceRoleKey || serviceRoleKey.includes("your-service-role-key")) {
    console.error(
      "ERROR: SUPABASE_SERVICE_ROLE_KEY is missing in your server environment / .env.local.\n" +
        "Set SUPABASE_SERVICE_ROLE_KEY in your terminal or server-only .env.local (never NEXT_PUBLIC_*)."
    );
    process.exit(1);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Dynamically resolve the 'admin' role ID from public.roles (never hardcode role IDs).
  const { data: roles, error: roleError } = await adminClient
    .from("roles")
    .select("id, role_name");
  if (roleError || !roles) {
    console.error(`ERROR: Failed to query public.roles: ${roleError?.message || "Unknown error"}`);
    process.exit(1);
  }

  const adminRole = roles.find(
    (r) => String(r.role_name ?? "").trim().toLowerCase() === "admin"
  );
  if (!adminRole) {
    console.error("ERROR: Role 'admin' was not found in public.roles.");
    process.exit(1);
  }
  const adminRoleId = Number(adminRole.id);

  // 2. Check how many Admin accounts currently exist.
  const { data: existingAdmins, error: existingErr } = await adminClient
    .from("profiles")
    .select("id, full_name, created_at")
    .eq("role_id", adminRoleId);

  if (existingErr) {
    console.error(`ERROR: Failed to check existing Admins: ${existingErr.message}`);
    process.exit(1);
  }

  const adminCount = (existingAdmins ?? []).length;

  if (args.checkOnly) {
    console.log("CampusCare Admin Provisioning Check:");
    console.log(`  - Supabase URL configured: YES`);
    console.log(`  - Service role key configured: YES (server-only)`);
    console.log(`  - Resolved 'admin' role ID: ${adminRoleId}`);
    console.log(`  - Existing Admin accounts: ${adminCount}`);
    process.exit(0);
  }

  if (adminCount > 0 && !args.allowAdditional) {
    console.error(
      `BLOCKED: ${adminCount} Admin account(s) already exist in public.profiles.\n` +
        "This tool defaults to initial Admin provisioning only.\n" +
        "If IT intentionally needs to provision an additional Admin, re-run with --allow-additional."
    );
    process.exit(1);
  }

  // 3. Collect and validate inputs.
  const rawName = args.name || (await promptQuestion("Admin Full Name: "));
  const fullName = rawName.trim();
  if (fullName.length < 2) {
    console.error("ERROR: Admin Full Name must be at least 2 characters.");
    process.exit(1);
  }

  const rawEmail = args.email || (await promptQuestion("Admin Email: "));
  const emailCheck = validateEmail(rawEmail);
  if (!emailCheck.ok) {
    console.error(`ERROR: ${emailCheck.error}`);
    process.exit(1);
  }

  const password =
    (process.env.ADMIN_INITIAL_PASSWORD ?? "").trim() ||
    (await promptHiddenPassword("Admin Password (min 8 chars, upper, lower, number, symbol): "));

  const pwCheck = validateStrongPassword(password);
  if (!pwCheck.ok) {
    console.error(`ERROR: ${pwCheck.error}`);
    process.exit(1);
  }

  // 4. Create confirmed Auth user via Supabase Admin API.
  const { data: created, error: createErr } =
    await adminClient.auth.admin.createUser({
      email: emailCheck.value,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
      },
    });

  if (createErr || !created.user) {
    console.error(
      `ERROR: Failed to create Admin Auth user: ${createErr?.message || "Unknown error"}`
    );
    process.exit(1);
  }

  const newUserId = created.user.id;

  // 5. Promote the newly created profile row (created by on_auth_user_created as Student) to Admin.
  const { data: updatedProfile, error: updateErr } = await adminClient
    .from("profiles")
    .update({
      full_name: fullName,
      role_id: adminRoleId,
      student_nim: null,
      faculty: null,
      study_program: null,
      staff_title: null,
      department: null,
    })
    .eq("id", newUserId)
    .select("id, full_name, role_id")
    .maybeSingle();

  if (updateErr || !updatedProfile) {
    // Roll back ONLY the brand-new Auth user so no misroled account is left behind.
    await adminClient.auth.admin.deleteUser(newUserId);
    console.error(
      `ERROR: Auth user created but assigning Admin role failed (${updateErr?.message || "profile not found"}). Rolled back new user.`
    );
    process.exit(1);
  }

  console.log("\nSUCCESS: Initial Admin account provisioned securely.");
  console.log(`  - User ID   : ${updatedProfile.id}`);
  console.log(`  - Full Name : ${updatedProfile.full_name}`);
  console.log(`  - Email     : ${emailCheck.value}`);
  console.log(`  - Role ID   : ${updatedProfile.role_id} (admin)`);
  console.log("\nNext steps: Hand over credentials securely to the Administrator and instruct them to change their password after first login.");
}

main().catch((err) => {
  console.error("ERROR:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
