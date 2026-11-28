import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const envPath = fileURLToPath(new URL(".env.local", root));

let envContents;
try {
  envContents = readFileSync(envPath, "utf8");
} catch {
  console.error("Arquivo .env.local não encontrado. Configure VITE_SUPABASE_URL primeiro.");
  process.exit(1);
}

const urlLine = envContents.match(/^VITE_SUPABASE_URL=(.+)$/m);
if (!urlLine) {
  console.error("VITE_SUPABASE_URL não está definido em .env.local.");
  process.exit(1);
}

const projectUrl = urlLine[1].trim().replace(/^["']|["']$/g, "");
let projectRef;
try {
  const hostname = new URL(projectUrl).hostname;
  const match = hostname.match(/^([a-z0-9]+)\.supabase\.co$/i);
  if (!match) throw new Error("URL fora do formato esperado.");
  projectRef = match[1];
} catch {
  console.error("VITE_SUPABASE_URL deve ser a URL API do projeto, no formato https://<ref>.supabase.co.");
  process.exit(1);
}

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const runSupabase = (args) => {
  const result = spawnSync(npx, ["--yes", "supabase", ...args], {
    cwd: fileURLToPath(root),
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error) {
    console.error(`Não foi possível executar Supabase CLI: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
};

console.log(`Vinculando ao projeto Supabase ${projectRef}. O CLI solicitará a senha do banco, se necessário.`);
runSupabase(["link", "--project-ref", projectRef]);
runSupabase(["db", "push", "--remote", "--yes"]);
