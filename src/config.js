import 'dotenv/config';

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const config = {
  token: required('TOKEN'),
  appId: required('APP_ID'),
  guildId: process.env.GUILD_ID || null, // optional: register commands to one guild (instant)
  prefix: process.env.PREFIX || '!',
  brixhub: {
    apiKey: required('APIKEY_BRIXHUB'),
    baseUrl: process.env.BRIXHUB_BASE_URL || 'https://api.brixhub.cc/api/v1',
  },
};
