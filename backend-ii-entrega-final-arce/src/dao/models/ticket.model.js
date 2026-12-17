import mongoose from 'mongoose';
import crypto from 'crypto';

const ticketCollection = 'tickets';

/** Codigo unico y legible, ej: TCK-20261217-4F9A2C1B */
export const generateTicketCode = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `TCK-${date}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
};

const ticketSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true, required: true, default: generateTicketCode },
    purchase_datetime: { type: Date, required: true, default: Date.now },
    amount: { type: Number, required: true, min: 0 },
    purchaser: { type: String, required: true, lowercase: true, trim: true }, // email del comprador

    // Detalle de lo comprado (precio congelado al momento de la compra)
    products: {
      type: [
        {
          _id: false,
          product: { type: mongoose.Schema.Types.ObjectId, ref: 'products', required: true },
          title: { type: String, required: true },
          price: { type: Number, required: true },
          quantity: { type: Number, required: true, min: 1 },
          subtotal: { type: Number, required: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true, versionKey: false }
);

export const TicketModel = mongoose.model(ticketCollection, ticketSchema);
