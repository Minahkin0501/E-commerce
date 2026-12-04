import Order, { nextOrderNumber } from '../models/Order.js';
import Product from '../models/Product.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { HttpError } from '../middleware/error.js';
import { emailAdminsPaymentSubmitted, emailCustomerPaymentResult } from '../services/orderEmails.js';

const money = (n) => `₦${Number(n).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

async function notify(order, { type, title, body }) {
  await Notification.create({ user: order.user, order: order._id, type, status: order.status, title, body });
}

/** Puts stock back for every line of an order (used when a payment fails). */
async function restock(order) {
  await Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));
}

/**
 * Cancels an order that is still waiting for payment and puts its stock back.
 * The status change is a single atomic update, so stock can never be returned twice
 * (for example if the customer cancels at the same moment the expiry sweep runs).
 */
async function cancelPending(filter, reason) {
  const order = await Order.findOneAndUpdate(
    { ...filter, status: 'pending_payment' },
    { $set: { status: 'cancelled', cancelReason: reason, cancelledAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!order) return null;
  await restock(order);
  await notify(order, {
    type: 'order_cancelled',
    title: `Order ${order.orderNumber} cancelled`,
    body:
      reason === 'expired'
        ? 'It was not paid in time, so the items were released. You are welcome to order again.'
        : 'You cancelled this order. The items have been released.',
  });
  return order;
}

/** Cancels every unpaid order older than ORDER_EXPIRY_HOURS (default 24). Returns how many. */
export async function expireStaleOrders() {
  const hours = Number(process.env.ORDER_EXPIRY_HOURS ?? 24);
  if (!(hours > 0)) return 0;
  const cutoff = new Date(Date.now() - hours * 3600 * 1000);
  const stale = await Order.find({ status: 'pending_payment', createdAt: { $lt: cutoff } }).select('_id').limit(100);
  let n = 0;
  for (const o of stale) if (await cancelPending({ _id: o._id }, 'expired')) n++;
  return n;
}

// Serverless hosts have no always-on process, so we also sweep lazily (at most once a minute per instance).
let lastSweep = 0;
export async function sweepIfDue() {
  if (Date.now() - lastSweep < 60_000) return;
  lastSweep = Date.now();
  try {
    await expireStaleOrders();
  } catch (err) {
    console.error('Expiry sweep failed:', err.message);
  }
}

// GET /api/cron/expire — called daily by Vercel Cron (see vercel.json). Needs CRON_SECRET.
export async function cronExpire(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) throw new HttpError(403, 'Forbidden.');
  res.json({ cancelled: await expireStaleOrders() });
}

// POST /api/orders/:id/cancel — customers can cancel while the order is still unpaid
export async function cancelOrder(req, res) {
  const order = await cancelPending({ _id: req.params.id, user: req.user._id }, 'customer');
  if (!order) {
    const exists = await Order.exists({ _id: req.params.id, user: req.user._id });
    throw new HttpError(exists ? 409 : 404, exists ? 'Only orders that are still unpaid can be cancelled.' : 'Order not found.');
  }
  res.json(order);
}

// POST /api/orders — prices and totals are ALWAYS computed here, never trusted from the client
export async function createOrder(req, res) {
  await sweepIfDue(); // free up stock from expired orders before checking availability
  const { items, shipping = {} } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'Your cart is empty.');

  for (const f of ['name', 'phone', 'address', 'city', 'state']) {
    if (!String(shipping[f] || '').trim()) throw new HttpError(400, `Please fill in your ${f}.`);
  }

  // merge identical lines (same product, size and colour) and validate quantities
  const lines = new Map();
  for (const line of items) {
    const qty = parseInt(line.qty, 10);
    if (!line.productId || !Number.isInteger(qty) || qty < 1 || qty > 99) throw new HttpError(400, 'Invalid cart item.');
    const want = { productId: String(line.productId), size: String(line.size || ''), color: String(line.color || ''), qty };
    const key = JSON.stringify([want.productId, want.size, want.color]);
    if (lines.has(key)) lines.get(key).qty += qty;
    else lines.set(key, want);
  }

  // stock is counted per product, across all its sizes and colours
  const wanted = new Map();
  for (const l of lines.values()) wanted.set(l.productId, (wanted.get(l.productId) || 0) + l.qty);

  const products = await Product.find({ _id: { $in: [...wanted.keys()] }, active: true });
  if (products.length !== wanted.size) throw new HttpError(400, 'Some items in your cart are no longer available.');
  const byId = new Map(products.map((p) => [String(p._id), p]));

  // every choice must be one the product actually offers
  const orderItems = [...lines.values()].map((l) => {
    const p = byId.get(l.productId);
    for (const [field, list, word] of [['size', p.sizes, 'size'], ['color', p.colors, 'colour']]) {
      if (list.length && !list.includes(l[field])) {
        throw new HttpError(400, `Please choose an available ${word} for "${p.name}": remove it from your cart and add it again.`);
      }
    }
    return {
      product: p._id,
      name: p.name,
      price: p.price,
      qty: l.qty,
      image: p.images?.[0] || '',
      size: p.sizes.length ? l.size : '',
      color: p.colors.length ? l.color : '',
    };
  });

  // reserve stock atomically; roll back if any product cannot be fulfilled
  const reserved = [];
  try {
    for (const p of products) {
      const qty = wanted.get(String(p._id));
      const r = await Product.updateOne({ _id: p._id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
      if (r.modifiedCount !== 1) throw new HttpError(409, `Sorry, only limited stock left for "${p.name}".`);
      reserved.push({ id: p._id, qty });
    }
  } catch (err) {
    await Promise.all(reserved.map((r) => Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } })));
    throw err;
  }

  const subtotal = orderItems.reduce((s, i) => s + i.price * i.qty, 0);
  const deliveryFee = Number(process.env.DELIVERY_FEE ?? 0);

  const order = await Order.create({
    orderNumber: await nextOrderNumber(),
    user: req.user._id,
    items: orderItems,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    shipping: {
      name: shipping.name.trim(),
      phone: shipping.phone.trim(),
      email: (shipping.email || req.user.email || '').trim(),
      address: shipping.address.trim(),
      city: shipping.city.trim(),
      state: shipping.state.trim(),
      note: (shipping.note || '').trim(),
    },
  });

  await notify(order, {
    type: 'order_placed',
    title: `Order ${order.orderNumber} placed`,
    body: `Transfer ${money(order.total)} to our account, then tap "I have paid".`,
  });
  res.status(201).json(order);
}

// GET /api/orders/mine
export async function myOrders(req, res) {
  await sweepIfDue();
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const items = await Order.find(filter).sort({ createdAt: -1 });
  res.json({ items });
}

// GET /api/orders/:id — owner or admin
export async function getOrder(req, res) {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) throw new HttpError(404, 'Order not found.');
  const ownerId = order.user._id ? order.user._id : order.user;
  if (req.user.role !== 'admin' && String(ownerId) !== String(req.user._id)) throw new HttpError(404, 'Order not found.');
  res.json(order);
}

// POST /api/orders/:id/paid — the customer says they have made the transfer
export async function markPaid(req, res) {
  // atomic: only succeeds if the order is still unpaid (not cancelled or already submitted)
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: 'pending_payment' },
    {
      $set: {
        status: 'awaiting_verification',
        payment: {
          senderName: String(req.body.senderName || '').trim(),
          reference: String(req.body.reference || '').trim(),
          submittedAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' }
  );
  if (!order) {
    const exists = await Order.exists({ _id: req.params.id, user: req.user._id });
    throw new HttpError(exists ? 409 : 404, exists ? 'This order is no longer waiting for payment.' : 'Order not found.');
  }

  await notify(order, {
    type: 'payment_submitted',
    title: `Payment submitted for ${order.orderNumber}`,
    body: 'Thanks. An admin is verifying your payment now.',
  });

  // tell every admin there is a payment to check
  const admins = await User.find({ role: 'admin' }).select('_id email');
  if (admins.length) {
    await Notification.insertMany(
      admins.map((a) => ({
        user: a._id,
        order: order._id,
        type: 'admin_payment_submitted',
        status: order.status,
        title: `Payment to verify: ${order.orderNumber}`,
        body: `${order.shipping.name} says they paid ${money(order.total)}.`,
      }))
    );
  }
  await emailAdminsPaymentSubmitted(order, admins.map((a) => a.email));
  res.json(order);
}

/* ---------------------------- admin ---------------------------- */

// GET /api/admin/orders?status=&q=
export async function adminListOrders(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const users = await User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id');
    filter.$or = [{ orderNumber: rx }, { user: { $in: users.map((u) => u._id) } }];
  }
  const items = await Order.find(filter).sort({ createdAt: -1 }).populate('user', 'name email phone');
  const counts = await Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]);
  res.json({ items, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
}

// PATCH /api/admin/orders/:id/verify  { result: 'paid' | 'failed', note }
export async function verifyPayment(req, res) {
  const { result, note = '' } = req.body;
  if (!['paid', 'failed'].includes(result)) throw new HttpError(400, 'Result must be "paid" or "failed".');

  // atomic: only an order that is still awaiting verification can be decided (and only once)
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: 'awaiting_verification' },
    {
      $set: {
        status: result,
        'payment.verifiedAt': new Date(),
        'payment.verifiedBy': req.user._id,
        'payment.adminNote': String(note).trim(),
      },
    },
    { returnDocument: 'after' }
  );
  if (!order) {
    const exists = await Order.exists({ _id: req.params.id });
    throw new HttpError(exists ? 409 : 404, exists ? 'Only orders that are awaiting verification can be marked.' : 'Order not found.');
  }

  // the "payment to verify" alerts for this order are done
  await Notification.updateMany({ order: order._id, type: 'admin_payment_submitted', read: false }, { read: true });

  if (result === 'failed') await restock(order);

  await notify(
    order,
    result === 'paid'
      ? {
          type: 'payment_paid',
          title: `Payment confirmed for ${order.orderNumber}`,
          body: 'We received your payment. Your order is being prepared.',
        }
      : {
          type: 'payment_failed',
          title: `We could not verify payment for ${order.orderNumber}`,
          body: order.payment.adminNote || "We couldn't find a matching transfer. Please contact us or place the order again.",
        }
  );
  // the account's own address, not the one typed at checkout
  const customer = await User.findById(order.user).select('email');
  await emailCustomerPaymentResult(order, customer?.email);
  res.json(order);
}

// GET /api/admin/stats
export async function adminStats(req, res) {
  const [byStatus, revenue, productCount, lowStock, queue, recent] = await Promise.all([
    Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Product.countDocuments(),
    Product.find({ active: true, stock: { $lte: 5 } }).sort({ stock: 1 }).limit(5).select('name stock'),
    Order.find({ status: 'awaiting_verification' }).sort({ 'payment.submittedAt': 1 }).limit(10).populate('user', 'name email'),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email'),
  ]);
  res.json({
    counts: Object.fromEntries(byStatus.map((c) => [c._id, c.n])),
    revenue: revenue[0]?.total || 0,
    productCount,
    lowStock,
    queue,
    recent,
  });
}
