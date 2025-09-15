import mongoose from "mongoose";

const AuctionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    start_price: { type: Number, required: true, min: 0 },
    reserve_price: {
      type: Number,
      required: true,
      validate: {
        validator: function (v) {
          return typeof this.start_price === "number" && v >= this.start_price;
        },
        message: "reserve_price must be >= start_price",
      },
    },
  },
  { timestamps: true }
);

AuctionSchema.index(
  { title: "text", description: "text" },
  { name: "text_idx" }
);
AuctionSchema.index({ start_price: 1 });
AuctionSchema.index({ reserve_price: 1 });

export default mongoose.model("Auction", AuctionSchema);
