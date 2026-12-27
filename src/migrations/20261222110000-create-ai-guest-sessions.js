export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('ai_guest_sessions', {
    id: { type: Sequelize.STRING(36), primaryKey: true, allowNull: false },
    used: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
    reservationId: { type: Sequelize.STRING(36), allowNull: true },
    reservationExpiresAt: { type: Sequelize.DATE, allowNull: true },
    ownerId: { type: Sequelize.INTEGER, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
    transcript: { type: Sequelize.JSON, allowNull: true },
  });
  await queryInterface.addIndex('ai_guest_sessions', ['ownerId']);
}

export async function down(queryInterface) {
  await queryInterface.dropTable('ai_guest_sessions');
}
