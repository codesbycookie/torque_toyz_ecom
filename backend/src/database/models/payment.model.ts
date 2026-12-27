import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type PaymentStatus = "created" | "paid" | "failed" | "refunded" | "cancelled";

export interface ICheckoutSnapshot {
  user: Types.ObjectId;
  items: {
    product: Types.ObjectId;
    name: string;
    image: string;
    price: number;
    weight: number;
    quantity: number;
  }[];
  shipping_address: {
    door?: string;
    street?: string;
    city?: string;
    state: Types.ObjectId;
    pincode: number;
  };
  pricing: {
    subtotal: number;
    tax: number;
    platform_fee?: number;
    total_weight: number;
    shipping_cost: number;
    is_free_delivery?: boolean;
    total: number;
  };
  free_delivery: boolean;
  clear_cart?: boolean;
}

export interface IPayment extends Document {
  order?: Types.ObjectId;
  user?: Types.ObjectId;
  razorpay_order_id: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  failure_reason?: string;
  checkout_snapshot?: ICheckoutSnapshot;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPaymentModel extends Model<IPayment> {
  findByRazorpayOrderId(razorpay_order_id: string): Promise<IPayment | null>;
}

const PaymentSchema = new Schema<IPayment, IPaymentModel>(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: false },
    user: { type: Schema.Types.ObjectId, ref: "User", required: false },
    razorpay_order_id: { type: String, required: true, unique: true },
    razorpay_payment_id: { type: String },
    razorpay_signature: { type: String },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["created", "paid", "failed", "refunded", "cancelled"],
      default: "created",
    },
    failure_reason: { type: String },
    checkout_snapshot: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true },
);

PaymentSchema.index({ order: 1 });
PaymentSchema.index({ user: 1, createdAt: -1 });

PaymentSchema.statics.findByRazorpayOrderId = async function (
  razorpay_order_id: string,
): Promise<IPayment | null> {
  return this.findOne({ razorpay_order_id });
};

export default mongoose.model<IPayment, IPaymentModel>(
  "Payment",
  PaymentSchema,
);
