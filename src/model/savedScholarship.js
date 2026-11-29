import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const SavedScholarship = sequelize.define(
  'SavedScholarship',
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
    scholarship_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'scholarships',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
  },
  {
    tableName: 'saved_scholarships',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [
      {
        name: 'idx_saved_scholarships_student_id',
        fields: ['student_id'],
      },
      {
        name: 'idx_saved_scholarships_scholarship_id',
        fields: ['scholarship_id'],
      },
      {
        name: 'uniq_saved_scholarships_student_scholarship',
        unique: true,
        fields: ['student_id', 'scholarship_id'],
      },
    ],
  }
);

export default SavedScholarship;
