import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ComponentType,
  MessageFlags,
} from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('delete')
  .setDescription('⚠️ Supprime TOUS les salons du serveur et crée un salon #chat (admin uniquement)')
  // Slash command visible/utilisable seulement par les Administrateurs
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .setDMPermission(false);

// Types de salons à supprimer (texte, vocal, annonces, stage, forum, catégories)
const DELETABLE = new Set([
  ChannelType.GuildText,
  ChannelType.GuildVoice,
  ChannelType.GuildAnnouncement,
  ChannelType.GuildStageVoice,
  ChannelType.GuildForum,
  ChannelType.GuildCategory,
]);

export async function execute(interaction) {
  const { guild, member } = interaction;

  // Double garde: seul un Administrateur peut lancer
  if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ content: '❌ Réservé aux administrateurs.', flags: MessageFlags.Ephemeral });
  }

  // Le bot doit pouvoir gérer les salons
  const me = await guild.members.fetchMe();
  if (!me.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return interaction.reply({ content: '❌ Le bot n\'a pas la permission « Gérer les salons ».', flags: MessageFlags.Ephemeral });
  }

  const confirm = new ButtonBuilder().setCustomId('delete_confirm').setLabel('Tout supprimer').setStyle(ButtonStyle.Danger);
  const cancel = new ButtonBuilder().setCustomId('delete_cancel').setLabel('Annuler').setStyle(ButtonStyle.Secondary);
  const row = new ActionRowBuilder().addComponents(cancel, confirm);

  const count = guild.channels.cache.filter((c) => DELETABLE.has(c.type)).size;

  await interaction.reply({
    content: `⚠️ **Action irréversible.**\nTu vas supprimer **${count} salon(s)** du serveur **${guild.name}**, puis créer un salon \`#chat\` réservé aux admins.\n\nConfirme dans les 15 s.`,
    components: [row],
    flags: MessageFlags.Ephemeral,
  });

  let click;
  try {
    click = await interaction.channel.awaitMessageComponent({
      filter: (i) => i.user.id === interaction.user.id && ['delete_confirm', 'delete_cancel'].includes(i.customId),
      componentType: ComponentType.Button,
      time: 15_000,
    });
  } catch {
    return interaction.editReply({ content: '⏱️ Temps écoulé, rien supprimé.', components: [] });
  }

  if (click.customId === 'delete_cancel') {
    return click.update({ content: '✅ Annulé, rien supprimé.', components: [] });
  }

  await click.update({ content: '⏳ Suppression en cours…', components: [] });

  // Supprimer tous les salons ciblés
  let deleted = 0;
  let failed = 0;
  const targets = guild.channels.cache.filter((c) => DELETABLE.has(c.type));
  for (const channel of targets.values()) {
    try {
      await channel.delete('Commande /delete');
      deleted++;
    } catch {
      failed++;
    }
  }

  // Créer le salon #chat verrouillé (admins uniquement via bypass des overwrites)
  let chat;
  try {
    chat = await guild.channels.create({
      name: 'chat',
      type: ChannelType.GuildText,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      ],
      reason: 'Commande /delete',
    });
    await chat.send(`🧹 Serveur réinitialisé par <@${interaction.user.id}> — ${deleted} salon(s) supprimé(s)${failed ? `, ${failed} échec(s)` : ''}.`);
  } catch (err) {
    console.error('Création #chat échouée:', err);
  }

  // La réponse d'origine peut avoir disparu (salon supprimé) — best effort
  try {
    await interaction.editReply({
      content: `✅ Terminé : ${deleted} supprimé(s)${failed ? `, ${failed} échec(s)` : ''}.${chat ? ` Salon ${chat} créé.` : ''}`,
      components: [],
    });
  } catch {
    /* salon d'origine supprimé, on ignore */
  }
}
