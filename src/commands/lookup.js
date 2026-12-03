import { SlashCommandBuilder } from 'discord.js';
import { lookupEmail, lookupPhone, lookupIban } from '../brixhub.js';
import { resultEmbeds, errorText } from '../format.js';

export const data = new SlashCommandBuilder()
  .setName('lookup')
  .setDescription('Reverse lookup Brixhub par identifiant unique')
  .addStringOption((o) =>
    o
      .setName('type')
      .setDescription('Type d\'identifiant')
      .setRequired(true)
      .addChoices(
        { name: 'email', value: 'email' },
        { name: 'phone', value: 'phone' },
        { name: 'iban', value: 'iban' },
      ),
  )
  .addStringOption((o) =>
    o.setName('valeur').setDescription('Valeur à rechercher').setRequired(true),
  );

const handlers = { email: lookupEmail, phone: lookupPhone, iban: lookupIban };

export async function execute(interaction) {
  const type = interaction.options.getString('type');
  const valeur = interaction.options.getString('valeur');

  await interaction.deferReply({ ephemeral: true });
  try {
    const { body, remainingDay } = await handlers[type](valeur);
    const embeds = resultEmbeds(`Lookup ${type}`, body, remainingDay);
    await interaction.editReply({ embeds });
  } catch (err) {
    await interaction.editReply({ content: errorText(err) });
  }
}
