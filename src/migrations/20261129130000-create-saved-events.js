'use strict';

export async function up(queryInterface, Sequelize) {
  const tables = await queryInterface.showAllTables();
  const exists = tables.some((t) => (typeof t === 'string' ? t : t.tableName) === 'saved_events');

  if (!exists) {
    await queryInterface.createTable('saved_events', {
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
      event_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'events',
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

    await queryInterface.addIndex('saved_events', ['student_id'], {
      name: 'idx_saved_events_student_id',
    });

    await queryInterface.addIndex('saved_events', ['event_id'], {
      name: 'idx_saved_events_event_id',
    });

    await queryInterface.addIndex('saved_events', ['student_id', 'event_id'], {
      name: 'uniq_saved_events_student_event',
      unique: true,
    });
  }
}

export async function down(queryInterface) {
  await queryInterface.dropTable('saved_events');
}
