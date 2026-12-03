import Notification from '../models/Notification.js';
import Setting, { getPaymentSettings } from '../models/Setting.js';
import { HttpError } from '../middleware/error.js';

/* ---------- auth / profile ---------- */

// GET /api/auth/me
export async function me(req, res) {
  res.json(req.user);
}

// PATCH /api/auth/me
export async function updateMe(req, res) {
  if (req.body.name !== undefined) req.user.name = String(req.body.name).trim();
  if (req.body.phone !== undefined) req.user.phone = String(req.body.phone).trim();
  await req.user.save();
  res.json(req.user);
}

/* ---------- notifications ---------- */

// GET /api/notifications
export async function listNotifications(req, res) {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ items, unread });
}

// PATCH /api/notifications/read-all
export async function readAll(req, res) {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ ok: true });
}

// PATCH /api/notifications/:id/read
export async function readOne(req, res) {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { returnDocument: 'after' });
  if (!n) throw new HttpError(404, 'Notification not found.');
  res.json(n);
}

/* ---------- payment account settings ---------- */

// GET /api/settings/payment (any signed-in user — shown on the pay page)
export async function getPayment(req, res) {
  res.json(await getPaymentSettings());
}

// PUT /api/admin/settings/payment
export async function updatePayment(req, res) {
  const value = {};
  for (const k of ['bankName', 'accountName', 'accountNumber', 'instructions']) {
    value[k] = String(req.body[k] ?? '').trim();
  }
  if (!value.bankName || !value.accountName || !value.accountNumber)
    throw new HttpError(400, 'Bank name, account name and account number are required.');
  await Setting.findOneAndUpdate({ key: 'payment' }, { value }, { upsert: true });
  res.json(value);
}
