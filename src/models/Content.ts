import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Single-document site settings: branding, header, hero, contact, footer, SEO, commerce. */
const SiteSettingsSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false }
);
export type SiteSettingsDoc = InferSchemaType<typeof SiteSettingsSchema>;
export const SiteSettings: Model<SiteSettingsDoc> =
  (models.SiteSettings as Model<SiteSettingsDoc>) || model<SiteSettingsDoc>("SiteSettings", SiteSettingsSchema);

/** Homepage sections: enabled flag, order and editable content per section key. */
const HomepageContentSchema = new Schema(
  {
    key: { type: String, default: "home", unique: true },
    sections: [
      {
        key: { type: String, required: true },
        enabled: { type: Boolean, default: true },
        order: { type: Number, default: 0 },
        content: { type: Schema.Types.Mixed, default: {} },
        _id: false,
      },
    ],
  },
  { timestamps: true, minimize: false }
);
export type HomepageContentDoc = InferSchemaType<typeof HomepageContentSchema>;
export const HomepageContent: Model<HomepageContentDoc> =
  (models.HomepageContent as Model<HomepageContentDoc>) ||
  model<HomepageContentDoc>("HomepageContent", HomepageContentSchema);

const PageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    intro: String,
    body: String, // sanitized HTML
    bannerImage: String,
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    seoTitle: String,
    seoDescription: String,
  },
  { timestamps: true }
);
export type PageDoc = InferSchemaType<typeof PageSchema>;
export const Page: Model<PageDoc> = (models.Page as Model<PageDoc>) || model<PageDoc>("Page", PageSchema);

const ServiceSchema = new Schema(
  {
    title: { type: String, required: true },
    summary: String,
    body: String,
    icon: { type: String, default: "wrench" },
    image: String,
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export type ServiceDoc = InferSchemaType<typeof ServiceSchema>;
export const Service: Model<ServiceDoc> =
  (models.Service as Model<ServiceDoc>) || model<ServiceDoc>("Service", ServiceSchema);

const TestimonialSchema = new Schema(
  {
    name: { type: String, required: true },
    role: String,
    quote: { type: String, required: true },
    image: String,
    verified: { type: Boolean, default: false },
    visible: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);
export type TestimonialDoc = InferSchemaType<typeof TestimonialSchema>;
export const Testimonial: Model<TestimonialDoc> =
  (models.Testimonial as Model<TestimonialDoc>) || model<TestimonialDoc>("Testimonial", TestimonialSchema);

const FAQSchema = new Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    group: { type: String, default: "General" },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export type FAQDoc = InferSchemaType<typeof FAQSchema>;
export const FAQ: Model<FAQDoc> = (models.FAQ as Model<FAQDoc>) || model<FAQDoc>("FAQ", FAQSchema);

const ContactMessageSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    subject: { type: String, required: true },
    partNumber: String,
    message: { type: String, required: true },
    status: { type: String, enum: ["new", "read", "archived"], default: "new", index: true },
    ip: String,
  },
  { timestamps: true }
);
export type ContactMessageDoc = InferSchemaType<typeof ContactMessageSchema>;
export const ContactMessage: Model<ContactMessageDoc> =
  (models.ContactMessage as Model<ContactMessageDoc>) ||
  model<ContactMessageDoc>("ContactMessage", ContactMessageSchema);

const GallerySchema = new Schema(
  {
    title: String,
    image: { type: String, required: true },
    alt: String,
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export type GalleryDoc = InferSchemaType<typeof GallerySchema>;
export const Gallery: Model<GalleryDoc> =
  (models.Gallery as Model<GalleryDoc>) || model<GalleryDoc>("Gallery", GallerySchema);

const AuditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    actorEmail: String,
    action: { type: String, required: true },
    entity: String,
    entityId: String,
    details: Schema.Types.Mixed,
    ip: String,
  },
  { timestamps: true }
);
AuditLogSchema.index({ createdAt: -1 });
export type AuditLogDoc = InferSchemaType<typeof AuditLogSchema>;
export const AuditLog: Model<AuditLogDoc> =
  (models.AuditLog as Model<AuditLogDoc>) || model<AuditLogDoc>("AuditLog", AuditLogSchema);
