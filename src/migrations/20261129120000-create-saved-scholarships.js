'use strict';

export async function up(queryInterface, Sequelize) {
  const tables = await queryInterface.showAllTables();
  const exists = tables.some((t) => (typeof t === 'string' ? t : t.tableName) === 'saved_scholarships');

  if (!exists) {
    await queryInterface.createTable('saved_scholarships', {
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
      scholarship_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'scholarships',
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

    await queryInterface.addIndex('saved_scholarships', ['student_id'], {
      name: 'idx_saved_scholarships_student_id',
    });

    await queryInterface.addIndex('saved_scholarships', ['scholarship_id'], {
      name: 'idx_saved_scholarships_scholarship_id',
    });

    await queryInterface.addIndex('saved_scholarships', ['student_id', 'scholarship_id'], {
      name: 'uniq_saved_scholarships_student_scholarship',
      unique: true,
    });
  }
}

export async function down(queryInterface) {
  await queryInterface.dropTable('saved_scholarships');
}
