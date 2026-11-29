'use strict';

export async function up(queryInterface, Sequelize) {
  const tables = await queryInterface.showAllTables();
  const exists = tables.some((t) => (typeof t === 'string' ? t : t.tableName) === 'saved_majors');

  if (!exists) {
    await queryInterface.createTable('saved_majors', {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      student_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'student_profiles',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      major_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'majors',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('saved_majors', ['student_id'], {
      name: 'idx_saved_majors_student_id',
    });

    await queryInterface.addIndex('saved_majors', ['major_id'], {
      name: 'idx_saved_majors_major_id',
    });

    await queryInterface.addIndex('saved_majors', ['student_id', 'major_id'], {
      name: 'uniq_saved_majors_student_major',
      unique: true,
    });
  }
}

export async function down(queryInterface) {
  await queryInterface.dropTable('saved_majors');
}
