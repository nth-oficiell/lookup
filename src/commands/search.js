import { SlashCommandBuilder } from 'discord.js';
import { search } from '../brixhub.js';
import { resultEmbeds, errorText } from '../format.js';

// Map of slash option name -> Brixhub search criteria key.
const CRITERIA = [
  ['nom', 'nom_famille', 'Nom de famille'],
  ['prenom', 'prenom', 'Prénom'],
  ['ville', 'ville', 'Ville'],
  ['code_postal', 'code_postal', 'Code postal'],
  ['email', 'email', 'Email'],
  ['telephone', 'telephone', 'Téléphone'],
  ['nom_utilisateur', 'nom_utilisateur', "Nom d'utilisateur"],
  ['date_naissance', 'date_naissance', 'Date de naissance (YYYY-MM-DD)'],
  ['discord_id', 'discord_id', 'Identifiant Discord'],
];

const builder = new SlashCommandBuilder()
  .setName('search')
  .setDescription('Recherche multi-critères Brixhub (profils fusionnés)');

for (const [opt, , desc] of CRITERIA) {
  builder.addStringOption((o) => o.setName(opt).setDescription(desc));
}
builder.addBooleanOption((o) =>
  o.setName('flexible').setDescription('Recherche approximative (contient) au lieu d\'exacte'),
);

export const data = builder;

export async function execute(interaction) {
  const criteria = {};
  for (const [opt, key] of CRITERIA) {
    const v = interaction.options.getString(opt);
    if (v) criteria[key] = v;
  }
  const flexible = interaction.options.getBoolean('flexible');
  if (flexible !== null) criteria.flexible = flexible;

  if (Object.keys(criteria).filter((k) => k !== 'flexible').length === 0) {
    await interaction.reply({
      content: '❌ Fournis au moins un critère de recherche.',
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  try {
    const { body, remainingDay } = await search(criteria);
    const embeds = resultEmbeds('Recherche', body, remainingDay);
    await interaction.editReply({ embeds });
  } catch (err) {
    await interaction.editReply({ content: errorText(err) });
  }
}
