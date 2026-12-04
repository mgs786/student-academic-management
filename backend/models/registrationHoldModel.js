import mongoose, { Schema } from "mongoose";
import { userNameSchema } from "./shared/userNameSchema.js";

const registrationHoldSchema = new Schema(
  {
    /**
     * Student who the registration hold was applied to.
     */
    blockedStudent: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    /**
     * Advising holds are placed by academic advisors, and financial holds are placed by registrars.
     */
    type: {
      type: String,
      enum: ["advising", "financial"],
      required: true,
    },
    /**
     * The academic advisor or registrar who placed the registration hold.
     */
    placedBy: {
      type: new Schema(
        {
          userRef: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          name: {
            type: userNameSchema,
            required: true,
          },
        },
        { _id: false }
      ),
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// A student can have only up to one advising hold and one financial hold at a time
registrationHoldSchema.index({ blockedStudent: 1, type: 1 }, { unique: true });

const RegistrationHold = mongoose.model("RegistrationHold", registrationHoldSchema);

export default RegistrationHold;
