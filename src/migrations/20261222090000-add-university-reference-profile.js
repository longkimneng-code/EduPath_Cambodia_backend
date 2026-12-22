export async function up(queryInterface, Sequelize) {
  const columns = await queryInterface.describeTable('universities');
  if (!columns.referenceProfile) {
    await queryInterface.addColumn('universities', 'referenceProfile', {
      type: Sequelize.JSON,
      allowNull: true,
    });
  }
}

export async function down(queryInterface) {
  const columns = await queryInterface.describeTable('universities');
  if (columns.referenceProfile) {
    await queryInterface.removeColumn('universities', 'referenceProfile');
  }
}
