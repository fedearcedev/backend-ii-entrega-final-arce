import mongoose from 'mongoose';

const cartCollection = 'carts';

const cartSchema = new mongoose.Schema(
  {
    products: {
      type: [
        {
          _id: false,
          // Referencia al modelo de products: se guarda solo el ObjectId
          product: { type: mongoose.Schema.Types.ObjectId, ref: 'products', required: true },
          quantity: { type: Number, required: true, min: 1, default: 1 },
        },
      ],
      default: [],
    },
  },
  { timestamps: true, versionKey: false }
);

// Populate automatico: al buscar un carrito se desglosan los productos completos
cartSchema.pre(['find', 'findOne', 'findOneAndUpdate'], function () {
  this.populate('products.product');
});

export const CartModel = mongoose.model(cartCollection, cartSchema);
