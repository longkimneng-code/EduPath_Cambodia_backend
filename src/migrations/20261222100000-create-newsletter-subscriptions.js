export async function up(queryInterface, Sequelize) {
  const tables = await queryInterface.showAllTables();
  if (tables.includes('newsletter_subscriptions')) return;
  await queryInterface.createTable('newsletter_subscriptions', {
    email: { type: Sequelize.STRING(254), primaryKey: true, allowNull: false },
    subscribedAt: { type: Sequelize.DATE, allowNull: false },
  });
}

export async function down(queryInterface) {
  await queryInterface.dropTable('newsletter_subscriptions');
}
