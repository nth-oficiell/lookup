import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { me } from '../brixhub.js';
import { errorText } from '../format.js';

export const data = new SlashCommandBuilder()
  .setName('quota')
  .setDescription('Affiche le plan et le quota Brixhub de la clé API');

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });
  try {
    const { body } = await me();
    const d = body?.data ?? {};
    const embed = new EmbedBuilder()
      .setTitle('Brixhub — clé API')
      .setColor(0x57f287)
      .addFields(
        { name: 'Plan', value: String(d.plan ?? '?'), inline: true },
        { name: 'Quota / jour', value: String(d.daily_quota ?? '?'), inline: true },
        { name: 'Utilisé', value: String(d.daily_used ?? '?'), inline: true },
        { name: 'Restant', value: String(d.daily_remaining ?? '?'), inline: true },
        { name: 'Total requêtes', value: String(d.total_requests ?? '?'), inline: true },
        { name: 'Pagination', value: d.pagination_enabled ? 'oui' : 'non', inline: true },
      )
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  } catch (err) {
    await interaction.editReply({ content: errorText(err) });
  }
}
