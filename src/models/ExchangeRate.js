import mongoose from 'mongoose';

const exchangeRateSchema = new mongoose.Schema({
  currency: {
    type: String,
    enum: ['USD', 'EUR', 'RUB'],
    required: true,
  },
  rate: {
    type: Number,
    required: true,
    min: 0.0001,
  },
  rate_date: {
    type: String, // ISO формат YYYY-MM-DD
    required: true,
  },
  fetched_at: {
    type: Date,
    default: Date.now,
  },
});

exchangeRateSchema.index({ currency: 1, rate_date: -1 }, { unique: true });

export const ExchangeRate = mongoose.model('ExchangeRate', exchangeRateSchema);
