import mongoose from 'mongoose';

/** Ids con el mismo formato que Mongo para que el resto de las capas no note la diferencia */
export const newId = () => new mongoose.Types.ObjectId().toString();

export const clone = (value) => (value == null ? value : structuredClone(value));

export const now = () => new Date();
