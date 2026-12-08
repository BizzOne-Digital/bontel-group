import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const AddressSchema = new Schema(
  {
    fullName: String,
    phone: String,
    line1: String,
    line2: String,
    city: String,
    province: String,
    postalCode: String,
    country: String,
  },
  { _id: false }
);

const OrderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    sku: String,
    slug: String,
    image: String,
    condition: String,
    unitPriceCents: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotalCents: { type: Number, required: true },
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customer: { type: Schema.Types.ObjectId, ref: "User", index: true },
    email: { type: String, required: true, lowercase: true, index: true },
    contact: { name: String, phone: String },
    shippingAddress: AddressSchema,
    billingAddress: AddressSchema,
    items: { type: [OrderItemSchema], validate: (v: unknown[]) => v.length > 0 },
    currency: { type: String, default: "CAD" },
    subtotalCents: { type: Number, required: true },
    shippingCents: { type: Number, default: 0 },
    taxCents: { type: Number, default: 0 },
    totalCents: { type: Number, required: true },
    refundedCents: { type: Number, default: 0 },
    shippingMethod: { id: String, label: String },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded", "partially_refunded"],
      default: "pending",
      index: true,
    },
    fulfillmentStatus: {
      type: String,
      enum: ["unfulfilled", "processing", "shipped", "delivered", "cancelled"],
      default: "unfulfilled",
      index: true,
    },
    accessTokenHash: { type: String, select: false, index: true },
    reservationExpiresAt: Date,
    stripeSessionId: { type: String, index: true, sparse: true },
    stripePaymentIntentId: { type: String, index: true, sparse: true },
    paidAt: Date,
    trackingNumber: String,
    trackingCarrier: String,
    internalNotes: String,
    inventoryCommitted: { type: Boolean, default: false },
    inventoryReleased: { type: Boolean, default: false },
    history: [{ at: { type: Date, default: Date.now }, by: String, message: String, _id: false }],
  },
  { timestamps: true }
);
OrderSchema.index({ createdAt: -1 });

export type OrderDoc = InferSchemaType<typeof OrderSchema>;
export const Order: Model<OrderDoc> = (models.Order as Model<OrderDoc>) || model<OrderDoc>("Order", OrderSchema);

/** Time-limited stock hold created at checkout; released on expiry, failure or cancellation. */
const InventoryReservationSchema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["active", "committed", "released"], default: "active", index: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

export type InventoryReservationDoc = InferSchemaType<typeof InventoryReservationSchema>;
export const InventoryReservation: Model<InventoryReservationDoc> =
  (models.InventoryReservation as Model<InventoryReservationDoc>) ||
  model<InventoryReservationDoc>("InventoryReservation", InventoryReservationSchema);

const PaymentEventSchema = new Schema(
  {
    provider: { type: String, default: "stripe" },
    eventId: { type: String, required: true, unique: true },
    type: String,
    processedAt: Date,
    status: { type: String, enum: ["processing", "processed", "failed"], default: "processing" },
    error: String,
  },
  { timestamps: true }
);

export type PaymentEventDoc = InferSchemaType<typeof PaymentEventSchema>;
export const PaymentEvent: Model<PaymentEventDoc> =
  (models.PaymentEvent as Model<PaymentEventDoc>) || model<PaymentEventDoc>("PaymentEvent", PaymentEventSchema);

const CounterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } });
export const Counter: Model<{ _id: string; seq: number }> =
  (models.Counter as Model<{ _id: string; seq: number }>) || model("Counter", CounterSchema);
