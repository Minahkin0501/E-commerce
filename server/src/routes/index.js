import { Router } from 'express';
import { requireAuth, requireAdmin, requireVerifiedEmail } from '../middleware/auth.js';
import { wrap } from '../middleware/error.js';
import { mailLimiter, orderLimiter, uploadLimiter } from '../middleware/rateLimit.js';
import * as products from '../controllers/products.js';
import * as orders from '../controllers/orders.js';
import * as misc from '../controllers/misc.js';
import { sendVerification } from '../controllers/verification.js';
import { upload, uploadImages } from '../controllers/upload.js';

const router = Router();

/* ---------- public ---------- */
router.get('/products', wrap(products.listProducts));
router.get('/products/:id', wrap(products.getProduct));

/* ---------- signed-in customers ---------- */
router.get('/auth/me', requireAuth, wrap(misc.me));
router.patch('/auth/me', requireAuth, wrap(misc.updateMe));
router.post('/auth/send-verification', requireAuth, mailLimiter, wrap(sendVerification));

router.post('/orders', requireAuth, requireVerifiedEmail, orderLimiter, wrap(orders.createOrder));
router.get('/orders/mine', requireAuth, wrap(orders.myOrders));
router.get('/orders/:id', requireAuth, wrap(orders.getOrder));
router.post('/orders/:id/paid', requireAuth, orderLimiter, wrap(orders.markPaid));
router.post('/orders/:id/cancel', requireAuth, orderLimiter, wrap(orders.cancelOrder));

// called daily by Vercel Cron; protected by CRON_SECRET
router.get('/cron/expire', wrap(orders.cronExpire));

router.get('/notifications', requireAuth, wrap(misc.listNotifications));
router.patch('/notifications/read-all', requireAuth, wrap(misc.readAll));
router.patch('/notifications/:id/read', requireAuth, wrap(misc.readOne));

router.get('/settings/payment', requireAuth, wrap(misc.getPayment));

/* ---------- admin only ---------- */
const admin = Router();
admin.use(requireAuth, requireAdmin);

admin.get('/stats', wrap(orders.adminStats));

admin.get('/products', wrap(products.adminListProducts));
admin.get('/products/:id', wrap(products.adminGetProduct));
admin.post('/products', wrap(products.createProduct));
admin.put('/products/:id', wrap(products.updateProduct));
admin.delete('/products/:id', wrap(products.deleteProduct));
admin.post('/upload', uploadLimiter, upload.array('images', 6), wrap(uploadImages));

admin.get('/orders', wrap(orders.adminListOrders));
admin.patch('/orders/:id/verify', wrap(orders.verifyPayment));

admin.put('/settings/payment', wrap(misc.updatePayment));

router.use('/admin', admin);

export default router;
