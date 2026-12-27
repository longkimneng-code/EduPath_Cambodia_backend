import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

export const AiGuestSession = sequelize.define('AiGuestSession', {
  id: { type: DataTypes.STRING(36), primaryKey: true },
  used: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  reservationId: { type: DataTypes.STRING(36), allowNull: true },
  reservationExpiresAt: { type: DataTypes.DATE, allowNull: true },
  ownerId: { type: DataTypes.INTEGER, allowNull: true },
  transcript: { type: DataTypes.JSON, allowNull: true },
}, { tableName: 'ai_guest_sessions', timestamps: false });
