import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const SavedMajor = sequelize.define(
  'SavedMajor',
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
    major_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'majors',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
  },
  {
    tableName: 'saved_majors',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [
      {
        name: 'idx_saved_majors_student_id',
        fields: ['student_id'],
      },
      {
        name: 'idx_saved_majors_major_id',
        fields: ['major_id'],
      },
      {
        name: 'uniq_saved_majors_student_major',
        unique: true,
        fields: ['student_id', 'major_id'],
      },
    ],
  }
);

export default SavedMajor;
