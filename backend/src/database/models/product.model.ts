import mongoose, { Schema, Document, Types } from "mongoose";
import { Counter } from "./counter.model.ts";
import "./review.model.ts";

export interface IProductUI {
  slash_price?: number;
  actual_price?: number;
  badges?: string[];
  is_trending?: boolean;
}

export interface IProduct extends Document {
  code: string;
  name: string;
  slug: string;
  category: Types.ObjectId;
  images: string[];
  description?: string;
  weight: number;
  price: number;
  active: boolean;
  is_whatsapp: boolean;
  deleted: boolean;
  stock: number;
  ui?: IProductUI;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  reviews?: any[];
}

interface IProductModel extends mongoose.Model<IProduct> {
  getProductBySlug(slug: string): Promise<IProduct | null>;
  findBySlug(slug: string): Promise<IProduct | null>;
}

const ProductSchema = new Schema<IProduct, IProductModel>(
  {
    code: { type: String, unique: true },
    name: { type: String, required: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    slug: { type: String, unique: true, trim: true, lowercase: true },
    description: { type: String, trim: true },
    images: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],
      validate: [
        (val: string[]) => val.length <= 5,
        'Cannot have more than 5 images'
      ]
    },
    weight: {
      type: Number,
      required: true,
      min: 0,
    },
    stock: {
      type: Number,
      default: 0,
    },
    price: {
      type: Number,
      default: 0,
    },
    ui: {
      slash_price: { type: Number, min: 0, default: 0 },
      actual_price: { type: Number, min: 0, default: 0 },
      badges: { type: [String], default: [] },
      is_trending: { type: Boolean, default: false },
    },
    active: { type: Boolean, default: true },
    is_whatsapp: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

ProductSchema.index({ active: 1, deleted: 1, createdAt: -1 });
ProductSchema.index({ category: 1, active: 1, deleted: 1 });
ProductSchema.index({ price: 1, active: 1, deleted: 1 });
ProductSchema.index({ name: "text", description: "text" });

ProductSchema.virtual("reviews", {
  ref: "Review",
  localField: "_id",
  foreignField: "product",
  match: { deleted: false, active: true },
  options: { sort: { createdAt: -1 } },
});

ProductSchema.statics.getProductBySlug = function (slug: string) {
  return this.findOne({ slug, deleted: false }).populate("category").populate({
    path: "reviews",
    match: { deleted: false, active: true },
    options: { sort: { createdAt: -1 } },
    populate: { path: "user", select: "name profile" },
  });
};

ProductSchema.statics.findBySlug = function (slug: string) {
  return this.getProductBySlug(slug);
};

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

ProductSchema.pre("save", async function (this: IProduct & mongoose.Document) {
  if (this.isNew) {
    const counter = await Counter.findOneAndUpdate(
      { key: "product" },
      { $inc: { value: 1 } },
      { upsert: true, new: true },
    );
    this.code = `P-${String(counter!.value).padStart(3, "0")}`;
  }

  if (this.isNew || this.isModified("name")) {
    const base = slugify(this.name);
    let candidate = base;
    let suffix = 1;
    while (
      await mongoose.models.Product.findOne({
        slug: candidate,
        _id: { $ne: this._id },
      })
    ) {
      suffix++;
      candidate = `${base}-${suffix}`;
    }
    this.slug = candidate;
  }
});

export default mongoose.model<IProduct, IProductModel>(
  "Product",
  ProductSchema,
);
