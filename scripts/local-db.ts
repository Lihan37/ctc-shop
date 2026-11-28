import EmbeddedPostgres from 'embedded-postgres';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root = path.join(process.cwd(), '.local-db');
await mkdir(root, { recursive: true });
const statePath = path.join(root, 'connection.json');
const state = existsSync(statePath)
  ? JSON.parse(await readFile(statePath, 'utf8'))
  : { password: randomBytes(32).toString('hex'), port: 55432, user: 'ctc_dev' };
await writeFile(statePath, JSON.stringify(state), { mode: 0o600 });
const url = `postgresql://${state.user}:${state.password}@127.0.0.1:${state.port}/ctc`;
if (!existsSync('.env'))
  await writeFile(
    '.env',
    `DATABASE_URL=${url}\nSITE_URL=http://127.0.0.1:3000\nSTORAGE_PROVIDER=local\nBACKEND_URL=http://127.0.0.1:4000\nFRONTEND_URL=http://127.0.0.1:3000\nCORS_ORIGIN=http://127.0.0.1:3000\nAPI_PROXY_SECRET=${randomBytes(32).toString('hex')}\n`,
    { mode: 0o600 },
  );
const pg = new EmbeddedPostgres({
  databaseDir: path.join(root, 'data'),
  user: state.user,
  password: state.password,
  port: state.port,
  persistent: true,
  authMethod: 'scram-sha-256',
  postgresFlags: ['-h', '127.0.0.1'],
  onLog: () => {},
  onError: (message) => {
    if (String(message).includes('ERROR')) console.error('Local PostgreSQL reported an error.');
  },
});
if (!existsSync(path.join(root, 'data', 'PG_VERSION'))) await pg.initialise();
await pg.start();
const client = pg.getPgClient();
await client.connect();
const exists = await client.query("SELECT 1 FROM pg_database WHERE datname='ctc'");
if (!exists.rowCount) await pg.createDatabase('ctc');
await client.end();
console.log(
  'Local PostgreSQL ready on 127.0.0.1:55432. Connection saved in ignored .env. Keep this terminal open.',
);
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await pg.stop();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 60000);
