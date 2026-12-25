import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    telegram_id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      default: null,
      maxlength: 100,
    },
    language: {
      type: String,
      enum: ['ru', 'uz', 'en'],
      default: 'ru',
    },
    default_currency: {
      type: String,
      enum: ['UZS', 'RUB', 'EUR', 'USD'],
      default: 'USD',
    },
    notifications_enabled: {
      type: Boolean,
      default: false,
      index: true,
    },
    registration_step: {
      type: String,
      default: 'language',
    },
    session_state: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  }
);

export const User = mongoose.model('User', userSchema);
