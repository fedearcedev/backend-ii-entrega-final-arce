import mongoose from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

const productCollection = 'products';

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    status: { type: Boolean, default: true },
    stock: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true, index: true },
    thumbnails: { type: [String], default: [] },
  },
  { timestamps: true, versionKey: false }
);

// Plugin que habilita Product.paginate() con limit, page, sort, docs, totalPages, etc.
productSchema.plugin(mongoosePaginate);

export const ProductModel = mongoose.model(productCollection, productSchema);
