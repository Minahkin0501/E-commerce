import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, default: {} },
});

const Setting = mongoose.model('Setting', settingSchema);
export default Setting;

export const PAYMENT_DEFAULTS = {
  bankName: '',
  accountName: '',
  accountNumber: '',
  instructions: '',
};

export async function getPaymentSettings() {
  const doc = await Setting.findOne({ key: 'payment' });
  return { ...PAYMENT_DEFAULTS, ...(doc?.value || {}) };
}
