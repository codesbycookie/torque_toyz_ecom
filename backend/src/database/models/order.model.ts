import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { getNextSequence } from "@core/utils/getsequence.util.ts";

// ── Sub-document interfaces ──────────────────────────────────────────

export interface IOrderItem {
  product: Types.ObjectId;
  name: string;
  image: string;
  price: number;
  weight: number;
  quantity: number;

}

export interface IShippingAddress {
  door?: string;
  street?: string;
  city?: string;
  state: Types.ObjectId;
  pincode: number;
}

export interface IPricing {
  subtotal: number;
  tax: number;
  platform_fee?: number;
  total_weight: number;
  shipping_cost: number;
  is_free_delivery?: boolean;
  total: number;
}

export interface IPayment {
  method: "cod" | "online";
  status: "pending" | "paid" | "failed" | "refunded" | "refund_pending" | "cancelled";
  transaction_id?: string;
  razorpay_order_id?: string;
}

export interface IStatusEntry {
  status: string;
  timestamp: Date;
  note?: string;
}

// ── Main order interface ─────────────────────────────────────────────

export type OrderStatus =
  | "placed"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface IOrder extends Document {
  code?: string;
  user?: Types.ObjectId;
  guest_id?: string;
  items: IOrderItem[];
  shipping_address?: IShippingAddress;
  pricing: IPricing;
  free_delivery: boolean;
  payment?: IPayment;
  status: OrderStatus;
  delivery_partner_url?: string;
  tracking_id?: string;
  status_history: IStatusEntry[];

  active: boolean;
  deleted: boolean;
  deletedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

export interface IOrderModel extends Model<IOrder> {
  createOrder(data: any): Promise<IOrder>;
  updateStatus(
    order_id: Types.ObjectId | string,
    status: OrderStatus,
    note?: string
  ): Promise<IOrder | null>;
  updateDeliveryPartnerUrl(id: string, url: string, trackingId?: string): Promise<IOrder | null>;
  removeOrder(id: string): Promise<IOrder | null>;
  retrieveOrder(id: string): Promise<IOrder | null>;
  eraseOrder(id: string): Promise<IOrder | null>;
}

// ── Sub-schemas ──────────────────────────────────────────────────────

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    image: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    weight: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const ShippingAddressSchema = new Schema<IShippingAddress>(
  {
    door: { type: String },
    street: { type: String },
    city: { type: String },
    state: { type: Schema.Types.ObjectId, ref: "location", required: true },
    pincode: { type: Number, required: true },
  },
  { _id: false }
);

const PricingSchema = new Schema<IPricing>(
  {
    subtotal: { type: Number, required: true, min: 0 },
    tax: { type: Number, required: true, min: 0, default: 0 },
    platform_fee: { type: Number, required: true, min: 0, default: 0 },
    total_weight: { type: Number, required: true, min: 0 },
    shipping_cost: { type: Number, required: true, min: 0 },
    is_free_delivery: { type: Boolean, default: false },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const PaymentSchema = new Schema<IPayment>(
  {
    method: {
      type: String,
      enum: ["cod", "online"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded", "refund_pending", "cancelled"],
      default: "pending",
    },
    transaction_id: { type: String },
    razorpay_order_id: { type: String },
  },
  { _id: false }
);

const StatusEntrySchema = new Schema<IStatusEntry>(
  {
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    note: { type: String },
  },
  { _id: false }
);

// ── Main schema ──────────────────────────────────────────────────────

const OrderSchema = new Schema<IOrder, IOrderModel>(
  {
    code: { type: String },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    guest_id: { type: String },
    delivery_partner_url: { type: String, trim: true },
    tracking_id: { type: String, trim: true },
    items: {
      type: [OrderItemSchema],
      default: [],
    },
    shipping_address: {
      type: ShippingAddressSchema,
    },
    pricing: {
      type: PricingSchema,
      default: { subtotal: 0, tax: 0, total_weight: 0, shipping_cost: 0, total: 0 },
    },
    free_delivery: {
      type: Boolean,
      default: false,
    },
    payment: {
      type: PaymentSchema,
    },
    status: {
      type: String,
      enum: ["placed", "confirmed", "shipped", "delivered", "cancelled"],
      default: "placed",
    },
    status_history: {
      type: [StatusEntrySchema],
      default: [],
    },

    active: { type: Boolean, default: true },
    deleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// ── Indexes ──────────────────────────────────────────────────────────

OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ code: 1 });
OrderSchema.index({ deleted: 1, createdAt: -1 });

// ── Hooks ────────────────────────────────────────────────────────────

OrderSchema.pre("save", async function (this: IOrder & mongoose.Document) {
  if (!this.code) {
    const next_seq = await getNextSequence("order");
    this.code = `ORD-${String(next_seq).padStart(3, "0")}`;
  }

  if (!this.user && !this.guest_id) throw new Error("User or Guest ID is required for checkout");
  if (!this.shipping_address || !this.shipping_address.state) throw new Error("Shipping address is required for checkout");
  if (this.items.length === 0) throw new Error("Order must contain at least one item");
  if (!this.payment) throw new Error("Payment method is required");

  // Keep top-level free_delivery and pricing.is_free_delivery/shipping_cost/total strictly consistent
  const isFree = Boolean(this.free_delivery || this.pricing?.is_free_delivery);
  this.free_delivery = isFree;
  if (this.pricing) {
    this.pricing.is_free_delivery = isFree;
    if (isFree) {
      this.pricing.shipping_cost = 0;
      this.pricing.total =
        Math.round(
          ((this.pricing.subtotal || 0) +
            (this.pricing.tax || 0) +
            (this.pricing.platform_fee || 0)) *
            100
        ) / 100;
    }
  }

  // seed status_history with the initial entry
  if (this.status_history.length === 0) {
    this.status_history.push({
      status: this.status,
      timestamp: new Date(),
    });
  } else if (this.isModified("status")) {
    this.status_history.push({
      status: this.status,
      timestamp: new Date(),
    });
  }
});

// ── Statics ──────────────────────────────────────────────────────────

OrderSchema.statics.createOrder = async function (data: any): Promise<IOrder> {
  return new this(data).save();
};

OrderSchema.statics.updateStatus = async function (
  order_id: Types.ObjectId | string,
  status: OrderStatus,
  note?: string
): Promise<IOrder | null> {
  return this.findOneAndUpdate(
    { _id: order_id, deleted: false },
    {
      $set: { status },
      $push: {
        status_history: {
          status,
          timestamp: new Date(),
          ...(note && { note }),
        },
      },
    },
    { new: true }
  );
};

OrderSchema.statics.updateDeliveryPartnerUrl = async function (
  id: string,
  url: string,
  trackingId?: string
): Promise<IOrder | null> {
  const isObjectId = Types.ObjectId.isValid(id);
  const filter = isObjectId
    ? { $or: [{ _id: id }, { code: id }], deleted: false }
    : { code: id, deleted: false };

  const updateFields: Record<string, string> = { delivery_partner_url: url };
  if (trackingId !== undefined) {
    updateFields.tracking_id = trackingId;
  }

  return this.findOneAndUpdate(
    filter,
    { $set: updateFields },
    { new: true }
  );
};

OrderSchema.statics.removeOrder = async function (id: string): Promise<IOrder | null> {
  return this.findByIdAndUpdate(
    id,
    { deleted: true, deletedAt: new Date() },
    { new: true }
  );
};

OrderSchema.statics.retrieveOrder = async function (id: string): Promise<IOrder | null> {
  return this.findByIdAndUpdate(
    id,
    { deleted: false, $unset: { deletedAt: 1 } },
    { new: true }
  );
};

OrderSchema.statics.eraseOrder = async function (id: string): Promise<IOrder | null> {
  return this.findByIdAndDelete(id);
};

export default mongoose.model<IOrder, IOrderModel>("Order", OrderSchema);
