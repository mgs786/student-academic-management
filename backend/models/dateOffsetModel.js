import mongoose, { Schema } from 'mongoose';

const dateOffsetSchema = new Schema(
  {
    hour: {
      type: Number,
      required: true,
      default: 0,
    },
    day: {
      type: Number,
      required: true,
      default: 0,
    },
    month: {
      type: Number,
      required: true,
      default: 0,
    },
    year: {
      type: Number,
      required: true,
      default: 0,
    },
  }
);

export const DateOffsetModel = mongoose.model('DateOffset', dateOffsetSchema);
export default DateOffsetModel;
