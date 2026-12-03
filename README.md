# Bot LookUp

Discord bot (discord.js v14) exposing a `/lookup` slash command backed by the Brixhub API.

## Setup

```bash
npm install
```

`.env` (already present):

```
TOKEN=<discord bot token>
APP_ID=<discord application id>
GUILD_ID=<optional: guild id for instant command registration>
PREFIX=!
APIKEY_BRIXHUB=brix_...                          # clé Brixhub
BRIXHUB_BASE_URL=https://api.brixhub.cc/api/v1   # override optionnel
```

## Run

```bash
npm run deploy   # register the slash command(s)
npm start        # start the bot
```

- With `GUILD_ID` set, commands register instantly to that guild.
- Without it, commands register globally (can take up to ~1h to appear).

## Commandes

- `/lookup type:<email|phone|iban> valeur:<…>` — reverse lookup (`GET /lookup/{type}/{valeur}`), enregistrements bruts par source.
- `/search nom: prenom: ville: … flexible:` — recherche multi-critères (`POST /search`), profils fusionnés avec score de confiance.
- `/quota` — plan, quota journalier et consommation (`GET /me`).

Toutes les réponses sont **ephemeral** (visibles uniquement du demandeur).

## Structure

- `src/index.js` — bootstrap client, chargement des commandes, handler d'interactions
- `src/deploy-commands.js` — enregistre les slash commands auprès de Discord
- `src/commands/*.js` — commandes `lookup`, `search`, `quota`
- `src/brixhub.js` — client API Brixhub (auth `X-API-Key`, endpoints v1)
- `src/format.js` — mise en forme des résultats en embeds
- `src/config.js` — chargement + validation des variables d'env

## API Brixhub v1

- Base : `https://api.brixhub.cc/api/v1` — auth via header `X-API-Key: brix_...`
- Endpoints utilisés : `POST /search`, `GET /lookup/{email|phone|iban}/{valeur}`, `GET /me`, `GET /health`
- Format de réponse commun : `{ status, message, data, meta, timestamp }`

> Note : la doc mentionne `api.brixhub.ch` mais seul `api.brixhub.cc` résout (le
> `.ch` est une coquille). Ajustable via `BRIXHUB_BASE_URL`.

## Note RGPD

Un bot de lookup peut renvoyer des données personnelles. Réponses en `ephemeral`
(visibles seulement du demandeur). Ne pas logger les résultats ni les requêtes
contenant des données personnelles réelles.

## Source

Code repris de [Amolyy25/lookup-bot](https://github.com/Amolyy25/lookup-bot) (aucune licence déclarée à ce jour).
