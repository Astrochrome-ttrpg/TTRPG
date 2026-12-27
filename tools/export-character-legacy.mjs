import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

const source = execFileSync("git", ["show", "0b51c7e:js/characters.js"], { encoding: "utf8" });
const sandbox = { window: {} };
runInNewContext(source, sandbox, { timeout: 1000 });
const roster = sandbox.window.characterRoster;
if (!Array.isArray(roster) || roster.length !== 7 || !roster.every(({ id, treePasswordHash }) =>
    /^[a-z0-9-]{1,64}$/.test(id) && /^[a-f0-9]{64}$/.test(treePasswordHash))) {
    throw new Error("The original character password records could not be read.");
}

const records = roster.map(({ id, treePasswordHash }) => `    ('${id}', '${id}', '${treePasswordHash}')`);
const sql = `insert into astrochrome_private.credentials (login_id, character_id, legacy_hash) values
${records.join(",\n")}
on conflict (login_id) do nothing;\n`;
const directory = mkdtempSync(join(tmpdir(), "astrochrome-credentials-"));
const output = join(directory, "legacy-credentials.sql");
writeFileSync(output, sql, { mode: 0o600, flag: "wx" });
console.log(output);
