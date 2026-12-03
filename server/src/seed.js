import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import Setting from './models/Setting.js';

// The sample illustrations live in client/public/seed, so the website serves them itself (works locally and on Vercel).
const img = (file) => `/seed/${file}`;

const products = [
  { name: 'Satin Wrap Dress', category: 'Clothing', price: 48000, stock: 17, images: [img('satin-wrap-dress.svg')], description: 'A flowing wrap dress in soft satin. [Replace with your own description.]' },
  { name: 'Linen Overshirt', category: 'Clothing', price: 64000, stock: 12, images: [img('linen-overshirt.svg')], description: 'Relaxed linen overshirt that works over anything.' },
  { name: 'Pleated Midi Skirt', category: 'Clothing', price: 39000, stock: 8, images: [img('pleated-midi-skirt.svg')], description: 'Pleated midi skirt with an elastic waist.' },
  { name: 'Wide-Leg Trousers', category: 'Clothing', price: 45000, stock: 10, images: [img('wide-leg-trousers.svg')], description: 'High-waisted cotton wide-leg trousers.' },
  { name: 'Everyday Canvas Tote', category: 'Bags', price: 32000, stock: 42, images: [img('canvas-tote.svg')], description: 'A roomy canvas tote for everyday use.' },
  { name: 'Leather Clutch', category: 'Bags', price: 24000, stock: 30, images: [img('leather-clutch.svg')], description: 'Slim leather clutch for evenings out.' },
  { name: 'Gold Hoop Earrings', category: 'Accessories', price: 18000, stock: 25, images: [img('gold-hoop-earrings.svg')], description: 'Lightweight gold-tone hoops.' },
  { name: 'Silk Scarf', category: 'Accessories', price: 22000, stock: 20, images: [img('silk-scarf.svg')], description: 'Printed silk scarf, wear it as a headband or around your neck.' },
  { name: 'Block Heel Sandals', category: 'Shoes', price: 58000, stock: 14, images: [img('block-heel-sandals.svg')], description: 'Comfortable block-heel sandals.' },
];

await connectDB();

// Upsert by name: existing products keep their ids (so old orders still point at them)
for (const p of products) {
  await Product.findOneAndUpdate({ name: p.name }, { $set: p, $setOnInsert: { active: true } }, { upsert: true });
}

// only set placeholder bank details if none have been saved yet
await Setting.findOneAndUpdate(
  { key: 'payment' },
  {
    $setOnInsert: {
      value: { bankName: '[BANK NAME]', accountName: '[ACCOUNT NAME]', accountNumber: '[0000000000]', instructions: 'Use your order number as the transfer reference.' },
    },
  },
  { upsert: true }
);

console.log(`Seeded ${products.length} products with images. Existing bank details were left untouched.`);
await mongoose.disconnect();
