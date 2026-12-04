import Product from '../models/Product.js';
import { HttpError } from '../middleware/error.js';
import { sweepIfDue } from './orders.js';

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

// GET /api/products  (public) — only active products
export async function listProducts(req, res) {
  await sweepIfDue(); // release stock held by expired unpaid orders
  const { q, category, minPrice, maxPrice, inStock, sort = 'newest' } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, 60);

  const filter = { active: true };
  if (q) filter.name = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (category && category !== 'All') filter.category = { $in: String(category).split(',') };
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (inStock === 'true') filter.stock = { $gt: 0 };

  const [items, total] = await Promise.all([
    Product.find(filter).sort(SORTS[sort] || SORTS.newest).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
}

// GET /api/products/:id (public)
export async function getProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product || !product.active) throw new HttpError(404, 'Product not found.');
  res.json(product);
}

// GET /api/admin/products (admin) — includes drafts
export async function adminListProducts(req, res) {
  const { q } = req.query;
  const filter = {};
  if (q) filter.name = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const items = await Product.find(filter).sort({ createdAt: -1 });
  res.json({ items });
}

export async function adminGetProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json(product);
}

/** Trimmed, non-empty, without repeats. */
const optionList = (list) => [...new Set(list.filter((s) => typeof s === 'string').map((s) => s.trim().slice(0, 30)).filter(Boolean))].slice(0, 20);

function pickProductFields(body) {
  const out = {};
  for (const k of ['name', 'description', 'category']) if (body[k] !== undefined) out[k] = String(body[k]).trim();
  if (body.price !== undefined) out.price = Number(body.price);
  if (body.stock !== undefined) out.stock = parseInt(body.stock, 10);
  if (body.active !== undefined) out.active = Boolean(body.active);
  if (Array.isArray(body.images)) out.images = body.images.filter((s) => typeof s === 'string').slice(0, 8);
  for (const k of ['sizes', 'colors']) if (Array.isArray(body[k])) out[k] = optionList(body[k]);
  return out;
}

function validate(fields, creating) {
  if (creating && !fields.name) throw new HttpError(400, 'Product name is required.');
  if (fields.price !== undefined && (!Number.isFinite(fields.price) || fields.price < 0))
    throw new HttpError(400, 'Price must be a positive number.');
  if (fields.stock !== undefined && (!Number.isInteger(fields.stock) || fields.stock < 0))
    throw new HttpError(400, 'Stock must be a whole number, 0 or more.');
  if (creating && fields.price === undefined) throw new HttpError(400, 'Price is required.');
}

export async function createProduct(req, res) {
  const fields = pickProductFields(req.body);
  validate(fields, true);
  const product = await Product.create(fields);
  res.status(201).json(product);
}

export async function updateProduct(req, res) {
  const fields = pickProductFields(req.body);
  validate(fields, false);
  const product = await Product.findByIdAndUpdate(req.params.id, fields, { returnDocument: 'after', runValidators: true });
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json(product);
}

export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true });
}
