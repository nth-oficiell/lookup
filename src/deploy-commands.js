import { REST, Routes } from 'discord.js';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { config } from './config.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const commands = [];
const commandsDir = join(__dirname, 'commands');
for (const file of readdirSync(commandsDir).filter((f) => f.endsWith('.js'))) {
  const mod = await import(pathToFileURL(join(commandsDir, file)).href);
  if (mod.data) commands.push(mod.data.toJSON());
}

const rest = new REST().setToken(config.token);

try {
  const route = Routes.applicationCommands(config.appId); // global, up to ~1h to propagate

  const data = await rest.put(route, { body: commands });
  console.log(`✅ Registered ${data.length} command(s)${config.guildId ? ` to guild ${config.guildId}` : ' globally'}.`);
} catch (err) {
  console.error(err);
  process.exit(1);
}