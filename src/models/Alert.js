import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    currency: {
      type: String,
      enum: ['UZS', 'USD', 'EUR', 'RUB'],
      required: true,
    },
    quote_currency: {
      type: String,
      enum: ['UZS', 'USD', 'EUR', 'RUB'],
      default: 'UZS',
      required: true,
    },
    alert_type: {
      type: String,
      enum: ['increase', 'decrease', 'any', 'target'],
      required: true,
    },
    target_rate: {
      type: Number,
      default: null,
    },
    condition: {
      type: String,
      enum: ['gte', 'lte', null],
      default: null,
    },
    frequency: {
      type: String,
      enum: ['on_change', 'daily', 'threshold_only'],
      default: 'on_change',
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    last_triggered_at: {
      type: Date,
      default: null,
    },
    last_processed_rate: {
      type: Number,
      default: null,
    },
    last_processed_date: {
      type: String,
      default: null,
    },
    target_crossed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: false,
    },
  }
);

alertSchema.index({ currency: 1, quote_currency: 1, enabled: 1 });

export const Alert = mongoose.model('Alert', alertSchema);
