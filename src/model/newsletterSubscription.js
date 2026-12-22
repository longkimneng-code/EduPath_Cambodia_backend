import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

export default sequelize.define('NewsletterSubscription', {
  email: { type: DataTypes.STRING(254), primaryKey: true, allowNull: false },
  subscribedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { tableName: 'newsletter_subscriptions', timestamps: false });
