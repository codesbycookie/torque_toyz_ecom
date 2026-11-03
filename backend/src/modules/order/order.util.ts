import { enhanceDoc } from '@core/constants/enhancedoc.constant.ts';
import OrderModel, { IOrder } from '@db/models/order.model.ts';

export const enhanceOrder = async (order: IOrder) => {
    order = await order.populate([
        { path: 'user', select: 'name email phone login_id username profile role' },
        { path: 'shipping_address.state', select: 'state code name' },
        { path: 'items.product', select: 'name images price weight stock' }
    ]);
    const enhanced = await enhanceDoc(OrderModel, order, []);
    const orderObj = typeof (enhanced as any).toObject === 'function' ? (enhanced as any).toObject() : enhanced;

    if (orderObj?.payment?.method === 'online' && process.env.RAZORPAY_KEY_ID) {
      const amount = Math.max(Math.round((orderObj.pricing?.total || 0) * 100), 100);
      orderObj.payment = {
        ...orderObj.payment,
        key_id: process.env.RAZORPAY_KEY_ID,
        amount,
        currency: 'INR',
        order_code: orderObj.code,
      };
      orderObj.razorpay = {
        key_id: process.env.RAZORPAY_KEY_ID,
        razorpay_order_id: orderObj.payment?.razorpay_order_id,
        amount,
        currency: 'INR',
        order_code: orderObj.code,
      };
    }

    return orderObj;
};
