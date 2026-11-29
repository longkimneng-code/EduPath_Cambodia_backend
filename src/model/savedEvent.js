import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const SavedEvent = sequelize.define(
  'SavedEvent',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    student_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'student_profiles',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    event_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'events',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
  },
  {
    tableName: 'saved_events',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [
      {
        name: 'idx_saved_events_student_id',
        fields: ['student_id'],
      },
      {
        name: 'idx_saved_events_event_id',
        fields: ['event_id'],
      },
      {
        name: 'uniq_saved_events_student_event',
        unique: true,
        fields: ['student_id', 'event_id'],
      },
    ],
  }
);

export default SavedEvent;
