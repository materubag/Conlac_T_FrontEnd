// Link one explicitly selected existing Supabase account to the local database.
// No remote writes and no export of the team's account list.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const localDir = fileURLToPath(new URL('.', import.meta.url));
const email = (process.argv[2] || '').trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('Indica el correo de la cuenta de gestion existente.');
const role = process.argv[3];
if (!['admin', 'editor'].includes(role)) throw Error('Indica explicitamente el rol local: admin o editor.');
const env = {};
for (const line of fs.readFileSync(new URL('.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const match = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(line);
  if (match) env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
}
const base = env.SUPABASE_URL.replace(/\/$/, '');
const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
async function read(url) {
  const response = await fetch(base + url, { headers, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw Error(`El proveedor no permitio la consulta (HTTP ${response.status}).`);
  return response.json();
}
let account;
for (let page = 1; page <= 20; page++) {
  const result = await read(`/auth/v1/admin/users?page=${page}&per_page=100`);
  account = result.users?.find(user => user.email?.toLowerCase() === email);
  if (account || !result.users || result.users.length < 100) break;
}
if (!account) throw Error('La cuenta indicada no existe en Supabase. No se creo ni modifico ninguna cuenta remota.');
if (!account.email_confirmed_at) throw Error('La cuenta existe, pero su correo todavia no esta confirmado en Supabase.');
if (!/^[a-f0-9-]{36}$/i.test(account.id)) throw Error('Identificador de cuenta invalido.');
// Roles belong to the isolated local database. Never export remote staff profiles.
const name = String(account.user_metadata?.full_name || 'Administracion local').slice(0,150);
const sqlString = value => "'" + String(value).replace(/'/g, "''") + "'";
const sql = `BEGIN;
INSERT INTO public.profiles(id,full_name,email,role,is_active)
VALUES (${sqlString(account.id)},${sqlString(name)},${sqlString(email)},${sqlString(role)},true)
ON CONFLICT(id) DO NOTHING;
COMMIT;`;
const result = spawnSync('docker', ['compose','--env-file',localDir+'.env','-p','conlact-local',
  '-f',localDir+'../debian/compose.yaml','-f',localDir+'override.yaml',
  'exec','-T','postgres','psql','-v','ON_ERROR_STOP=1','-U',env.POSTGRES_USER,'-d',env.POSTGRES_DB],
  { input: sql, encoding:'utf8', windowsHide:true });
if (result.status !== 0) throw Error('No se pudo vincular el perfil a PostgreSQL local. Verifica que el servicio este iniciado.');
console.log(`Cuenta seleccionada vinculada en local (${role}); no se cambio su contrasena ni ningun dato remoto.`);
