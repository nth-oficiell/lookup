import { EmbedBuilder } from 'discord.js';

/**
 * Sober, grouped rendering of Brixhub records.
 * Any key starting with "_" is internal (never shown as a field; some feed the footer).
 */

// Nice French labels for known keys.
const LABELS = {
  civilite: 'Civilité',
  prenom: 'Prénom',
  nom_famille: 'Nom',
  nom_naissance: 'Nom de naissance',
  nom_affichage: 'Nom affiché',
  nom_utilisateur: "Nom d'utilisateur",
  date_naissance: 'Naissance',
  annee_naissance: 'Année naissance',
  genre: 'Genre',
  email: 'Email',
  telephone: 'Téléphone',
  mobile: 'Mobile',
  adresse_ip: 'Adresse IP',
  adresse: 'Adresse',
  complement_adresse: "Complément",
  code_postal: 'Code postal',
  ville: 'Ville',
  ville_naissance: 'Ville naissance',
  lieu_naissance: 'Lieu naissance',
  pays: 'Pays',
  region: 'Région',
  departement: 'Département',
  nir: 'NIR',
  iban: 'IBAN',
  bic: 'BIC',
  siret: 'SIRET',
  siren: 'SIREN',
  immatriculation: 'Immatriculation',
  vin_plaque: 'VIN / Plaque',
  numero_serie: 'N° série',
  marque: 'Marque',
  modele: 'Modèle',
  societe: 'Société',
  profession: 'Profession',
  fonction: 'Fonction',
  steam_id: 'Steam',
  fivem_license: 'FiveM',
  fivem_license2: 'FiveM 2',
  fivem_id: 'FiveM ID',
  xbox_live_id: 'Xbox Live',
  live_id: 'Live',
  discord_id: 'Discord',
};

// Ordered sections; each lists the keys that belong to it.
const SECTIONS = [
  ['🪪 Identité', ['civilite', 'prenom', 'nom_famille', 'nom_naissance', 'nom_utilisateur', 'date_naissance', 'annee_naissance', 'genre']],
  ['📇 Contact', ['email', 'telephone', 'mobile', 'adresse_ip']],
  ['📍 Adresse', ['adresse', 'complement_adresse', 'code_postal', 'ville', 'departement', 'region', 'pays', 'ville_naissance', 'lieu_naissance']],
  ['🏦 Identifiants', ['nir', 'iban', 'bic', 'siret', 'siren']],
  ['🚗 Véhicule', ['immatriculation', 'vin_plaque', 'numero_serie', 'marque', 'modele']],
  ['💼 Professionnel', ['societe', 'profession', 'fonction']],
  ['🎮 Gaming', ['steam_id', 'fivem_license', 'fivem_license2', 'fivem_id', 'xbox_live_id', 'live_id', 'discord_id']],
];

function formatPhone(v) {
  const d = String(v).replace(/\D/g, '');
  if (d.length === 10 && d.startsWith('0')) return d.replace(/(\d{2})(?=\d)/g, '$1 ').trim();
  return v;
}

function formatValue(key, v) {
  if (key === 'telephone' || key === 'mobile') return formatPhone(v);
  return String(v);
}

function has(record, key) {
  const v = record[key];
  return v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);
}

function displayName(r) {
  return (
    r.nom_affichage ||
    [r.prenom, r.nom_famille].filter(Boolean).join(' ') ||
    r.email ||
    (r.telephone && formatPhone(r.telephone)) ||
    r.nom_utilisateur ||
    'Résultat'
  );
}

// Confidence -> subtle color.
function colorFor(r) {
  const c = r._confidence;
  if (typeof c !== 'number') return 0x2b2d31; // neutral dark
  if (c >= 75) return 0x57f287; // green
  if (c >= 50) return 0xfee75c; // yellow
  return 0xed4245; // red
}

function bar(c) {
  if (typeof c !== 'number') return '';
  const filled = Math.round(c / 10);
  return `\`${'█'.repeat(filled)}${'░'.repeat(10 - filled)}\` ${c}%`;
}

function recordEmbed(record, index, total) {
  const embed = new EmbedBuilder()
    .setTitle(displayName(record))
    .setColor(colorFor(record));

  for (const [title, keys] of SECTIONS) {
    const lines = keys
      .filter((k) => has(record, k))
      .map((k) => `**${LABELS[k] ?? k}** · ${formatValue(k, record[k])}`);
    if (lines.length) embed.addFields({ name: title, value: lines.join('\n') });
  }

  // Any unknown, non-internal keys we didn't map — append so nothing is silently lost.
  // nom_affichage is the title, so don't repeat it as a field.
  const known = new Set([...SECTIONS.flatMap(([, ks]) => ks), 'nom_affichage']);
  const extras = Object.keys(record)
    .filter((k) => !k.startsWith('_') && !known.has(k) && has(record, k))
    .map((k) => `**${k}** · ${record[k]}`);
  if (extras.length) embed.addFields({ name: '📎 Autres', value: extras.join('\n').slice(0, 1024) });

  // Footer: confidence bar + sources.
  const foot = [];
  if (typeof record._confidence === 'number') foot.push(bar(record._confidence));
  const sources = record._sources ?? (record._source_db ? [record._source_db] : null);
  if (Array.isArray(sources) && sources.length) foot.push(`Sources : ${sources.join(', ')}`);
  if (total > 1) foot.push(`Résultat ${index + 1}/${total}`);
  if (foot.length) embed.setFooter({ text: foot.join('   •   ') });

  return embed;
}

/**
 * Build embeds for a Brixhub response body (search or reverse lookup).
 * @param {string} title
 * @param {object} body  parsed { status, data, meta }
 * @param {string} [remainingDay]
 */
export function resultEmbeds(title, body, remainingDay) {
  const results = body?.data?.results ?? [];
  const meta = body?.meta ?? {};

  if (results.length === 0) {
    return [
      new EmbedBuilder()
        .setAuthor({ name: title })
        .setDescription('*Aucun résultat.*')
        .setColor(0x2b2d31)
        .setTimestamp(),
    ];
  }

  const shown = results.slice(0, 10); // Discord: max 10 embeds/message
  const embeds = shown.map((r, i) => recordEmbed(r, i, results.length));

  const total = meta.total ?? results.length;
  const cap = meta.total_is_capped ? '+' : '';
  const parts = [`${total}${cap} résultat(s)`];
  if (results.length > shown.length) parts.push(`${shown.length} affichés`);
  if (meta.took_ms != null) parts.push(`${meta.took_ms} ms`);
  if (remainingDay) parts.push(`quota ${remainingDay}`);

  embeds[0].setAuthor({ name: `${title}  —  ${parts.join('  •  ')}` });
  embeds[embeds.length - 1].setTimestamp();

  return embeds;
}

/** Format an API error into a user-facing string. */
export function errorText(err) {
  const type = err.type ? ` [${err.type}]` : '';
  return `❌ Erreur ${err.statusCode ?? ''}${type} : ${err.message}`;
}
