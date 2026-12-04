import mongoose from 'mongoose';

export const ORDER_STATUS = ['pending_payment', 'awaiting_verification', 'paid', 'failed', 'cancelled'];

const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 1000 } });
const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

export async function nextOrderNumber() {
  const c = await Counter.findOneAndUpdate({ _id: 'order' }, { $inc: { seq: 1 } }, { returnDocument: 'after', upsert: true });
  return `ORD-${c.seq}`;
}

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String,
    price: Number, // price at the time of ordering
    qty: Number,
    image: String,
    size: String,
    color: String,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    subtotal: Number,
    deliveryFee: Number,
    total: Number,
    shipping: {
      name: String,
      phone: String,
      email: String,
      address: String,
      city: String,
      state: String,
      note: String,
    },
    status: { type: String, enum: ORDER_STATUS, default: 'pending_payment', index: true },
    cancelReason: { type: String, enum: ['customer', 'expired'] },
    cancelledAt: Date,
    payment: {
      senderName: String,
      reference: String,
      submittedAt: Date,
      verifiedAt: Date,
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      adminNote: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
