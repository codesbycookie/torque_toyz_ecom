import { describe, it, beforeAll, afterAll, expect } from 'vitest';
import { bootstrap } from '../app.ts';
import User from '@db/models/user.model.ts';
import Order from '@db/models/order.model.ts';
import Product from '@db/models/product.model.ts';
import Category from '@db/models/category.model.ts';
import Location from '@db/models/location.model.ts';
import { generateToken } from '@lib/jwt.ts';
import { tester } from '@core/constants/tester.constant.ts';

let adminToken: string;
let adminId: string;
let cleanupAdmin: () => Promise<void>;

let regularUserToken: string;
let regularUserId: string;

let otherUserOrderId: string;
let testProductId: string;
let testCategoryId: string;
let testLocationId: string;

beforeAll(async () => {
  await bootstrap();
  const setup = await tester.setupAdmin();
  adminToken = setup.token;
  adminId = setup.user._id.toString();
  cleanupAdmin = setup.cleanup;

  const ts = Date.now();

  const regularUser = await new User({
    name: `RBAC User ${ts}`,
    email: `rbac_user_${ts}@test.com`,
    phone: '9876543210',
    password: 'Password123!',
    role: 'user',
  }).save();
  regularUserId = regularUser._id.toString();
  regularUserToken = generateToken({ id: regularUserId, role: 'user' });

  const category = await new Category({
    name: `RBAC Cat ${ts}`,
    images: ['https://example.com/cat.jpg'],
  }).save();
  testCategoryId = category._id.toString();

  const product = await new Product({
    name: `RBAC Prod ${ts}`,
    stock: 10,
    weight: 1,
    price: 500,
    category: testCategoryId,
    images: ['https://example.com/prod.jpg'],
  }).save();
  testProductId = product._id.toString();

  const location = await new Location({
    state: `RBAC State ${ts}`,
    code: `RB${ts.toString().slice(-3)}`,
    slabs: [{ min: 0, max: 5, rate: 40 }],
  }).save();
  testLocationId = location._id.toString();

  const otherOrder = await new Order({
    user: setup.user._id,
    items: [
      {
        product: product._id,
        name: product.name,
        image: product.images[0],
        price: product.price,
        weight: product.weight,
        quantity: 1,
      },
    ],
    shipping_address: { state: location._id, pincode: 600001 },
    pricing: { subtotal: 500, total_weight: 1, shipping_cost: 40, total: 540 },
    payment: { method: 'online', status: 'pending' },
  }).save();
  otherUserOrderId = otherOrder._id.toString();
});

afterAll(async () => {
  if (cleanupAdmin) await cleanupAdmin();
  if (regularUserId) await User.findByIdAndDelete(regularUserId);
  if (otherUserOrderId) await Order.findByIdAndDelete(otherUserOrderId);
  if (testProductId) await Product.findByIdAndDelete(testProductId);
  if (testCategoryId) await Category.findByIdAndDelete(testCategoryId);
  if (testLocationId) await Location.findByIdAndDelete(testLocationId);
});

describe('RBAC & IDOR Enforcement (1.1)', () => {
  it('blocks regular users from settings admin endpoints & DB dump', async () => {
    const dumpRes = await tester.get('/api/v1/settings/dump', regularUserToken);
    expect(dumpRes.status).toBe(403);

    const bulkRes = await tester.put(
      '/api/v1/settings/bulk',
      { settings: [{ key: 'gst_percentage', value: 0 }] },
      regularUserToken
    );
    expect(bulkRes.status).toBe(403);

    const keyRes = await tester.put(
      '/api/v1/settings/platform_fee',
      { value: 0 },
      regularUserToken
    );
    expect(keyRes.status).toBe(403);
  });

  it('blocks regular users from admin password reset', async () => {
    const res = await tester.post(
      '/api/v1/auths/admin/reset-password',
      { targetId: adminId, newPassword: 'HackedPassword123!' },
      regularUserToken
    );
    expect(res.status).toBe(403);
  });

  it('blocks regular users from viewing all payments, refunding, or paying for another user order', async () => {
    const listRes = await tester.get('/api/v1/payments', regularUserToken);
    expect(listRes.status).toBe(403);

    const refundRes = await tester.post(
      '/api/v1/payments/refund',
      { orderId: otherUserOrderId, reason: 'test' },
      regularUserToken
    );
    expect(refundRes.status).toBe(403);

    const createPayRes = await tester.post(
      '/api/v1/payments/create-order',
      { orderId: otherUserOrderId },
      regularUserToken
    );
    expect(createPayRes.status).toBe(403);
  });

  it('blocks regular users from listing all orders, mutating orders, or accessing another user order/invoice', async () => {
    const allRes = await tester.get('/api/v1/orders', regularUserToken);
    expect(allRes.status).toBe(403);

    const getOtherRes = await tester.get(`/api/v1/orders/${otherUserOrderId}`, regularUserToken);
    expect(getOtherRes.status).toBe(403);

    const invRes = await tester.get(`/api/v1/orders/${otherUserOrderId}/invoice`, regularUserToken);
    expect(invRes.status).toBe(403);

    const payStatusRes = await tester.patch(
      `/api/v1/orders/${otherUserOrderId}/payment-status`,
      { status: 'paid' },
      regularUserToken
    );
    expect(payStatusRes.status).toBe(403);

    const delRes = await tester.delete(`/api/v1/orders/${otherUserOrderId}`, regularUserToken);
    expect(delRes.status).toBe(403);

    // Admin can still access the order
    const adminOrderRes = await tester.get(`/api/v1/orders/${otherUserOrderId}`, adminToken);
    expect(adminOrderRes.status).toBe(200);
  });

  it('enforces self-or-admin on user routes and blocks regular users from analytics/products/categories mutations', async () => {
    const listUsersRes = await tester.get('/api/v1/users', regularUserToken);
    expect(listUsersRes.status).toBe(403);

    const otherUserRes = await tester.get(`/api/v1/users/${adminId}`, regularUserToken);
    expect(otherUserRes.status).toBe(403);

    const ownUserRes = await tester.get(`/api/v1/users/${regularUserId}`, regularUserToken);
    expect(ownUserRes.status).toBe(200);

    const analyticsRes = await tester.get('/api/v1/analytics/revenue-summary', regularUserToken);
    expect(analyticsRes.status).toBe(403);

    const prodDeleteRes = await tester.delete(`/api/v1/products/${testProductId}`, regularUserToken);
    expect(prodDeleteRes.status).toBe(403);

    const catDeleteRes = await tester.delete(`/api/v1/categories/${testCategoryId}`, regularUserToken);
    expect(catDeleteRes.status).toBe(403);
  });
});
