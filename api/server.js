// src/config/env.ts
import dotenv from "dotenv";
dotenv.config();
var optional = (key, fallback = "") => {
  const value = process.env[key];
  return value !== void 0 && value.trim() !== "" ? value.trim() : fallback;
};
var optionalNumber = (key, fallback) => {
  const parsed = Number(optional(key, String(fallback)));
  return Number.isFinite(parsed) ? parsed : fallback;
};
var required = (key) => {
  const value = process.env[key];
  if (!value || value.trim() === "") {
    throw new Error(`Environment variable ${key} is required but not set in .env file.`);
  }
  return value.trim();
};
var clientUrl = optional("CLIENT_URL", "http://localhost:3000");
var betterAuthSecret = optional("BETTER_AUTH_SECRET", "availcore-better-auth-dev-secret-change-me");
var envVars = {
  NODE_ENV: optional("NODE_ENV", "development"),
  PORT: optional("PORT", "5000"),
  DATABASE_URL: required("DATABASE_URL"),
  // URLs
  CLIENT_URL: clientUrl,
  FRONTEND_URL: optional("FRONTEND_URL", clientUrl),
  BETTER_AUTH_URL: optional("BETTER_AUTH_URL", "http://localhost:5000"),
  BETTER_AUTH_SECRET: betterAuthSecret,
  // AvailCore JWTs (access + refresh cookie session)
  ACCESS_TOKEN_SECRET: optional("ACCESS_TOKEN_SECRET", betterAuthSecret),
  REFRESH_TOKEN_SECRET: optional("REFRESH_TOKEN_SECRET", `${betterAuthSecret}-refresh`),
  ACCESS_TOKEN_EXPIRES_IN: optional("ACCESS_TOKEN_EXPIRES_IN", "1d"),
  REFRESH_TOKEN_EXPIRES_IN: optional("REFRESH_TOKEN_EXPIRES_IN", "7d"),
  // Better Auth session hints
  BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN: optional("BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN", "1d"),
  BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE: optional("BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE", "1d"),
  // OTP / 2FA
  OTP_EXPIRES_MINUTES: optionalNumber("OTP_EXPIRES_MINUTES", 10),
  TOTP_PENDING_EXPIRES_MINUTES: optionalNumber("TOTP_PENDING_EXPIRES_MINUTES", 5),
  // Demo login credentials (POST /auth/demo-login signs in with these server-side)
  DEMO_AUTH: {
    ADMIN_EMAIL: optional("DEMO_ADMIN_EMAIL"),
    ADMIN_PASSWORD: optional("DEMO_ADMIN_PASSWORD"),
    PROVIDER_EMAIL: optional("DEMO_PROVIDER_EMAIL"),
    PROVIDER_PASSWORD: optional("DEMO_PROVIDER_PASSWORD"),
    CUSTOMER_EMAIL: optional("DEMO_CUSTOMER_EMAIL"),
    CUSTOMER_PASSWORD: optional("DEMO_CUSTOMER_PASSWORD")
  },
  // Stripe payments (PaymentIntents; no webhook required). Without STRIPE_SECRET_KEY the
  // API falls back to the signed simulated checkout + webhook flow for local demos.
  STRIPE_SECRET_KEY: optional("STRIPE_SECRET_KEY"),
  STRIPE_PUBLISHABLE_KEY: optional("STRIPE_PUBLISHABLE_KEY"),
  STRIPE_CURRENCY: optional("STRIPE_CURRENCY", "bdt").toLowerCase(),
  STRIPE_WEBHOOK_SECRET: optional("STRIPE_WEBHOOK_SECRET", "whsec_availcore_demo_secret"),
  // ImgBB image hosting (service + profile image uploads)
  IMGBB_API_KEY: optional("IMGBB_API_KEY"),
  // Google OAuth (optional in local demo)
  GOOGLE_CLIENT_ID: optional("GOOGLE_CLIENT_ID"),
  GOOGLE_CLIENT_SECRET: optional("GOOGLE_CLIENT_SECRET"),
  GOOGLE_CALLBACK_URL: optional("GOOGLE_CALLBACK_URL", "http://localhost:5000/api/v1/auth/google/callback"),
  // Email (optional: demo inbox codes are returned in API responses)
  EMAIL_SENDER: {
    SMTP_USER: optional("EMAIL_SENDER_SMTP_USER"),
    SMTP_PASS: optional("EMAIL_SENDER_SMTP_PASS"),
    SMTP_HOST: optional("EMAIL_SENDER_SMTP_HOST", "smtp.gmail.com"),
    SMTP_PORT: optional("EMAIL_SENDER_SMTP_PORT", "465"),
    SMTP_FROM: optional("EMAIL_SENDER_SMTP_FROM")
  },
  // Cloudinary (optional image hosting)
  CLOUDINARY: {
    CLOUDINARY_CLOUD_NAME: optional("CLOUDINARY_CLOUD_NAME"),
    CLOUDINARY_API_KEY: optional("CLOUDINARY_API_KEY"),
    CLOUDINARY_API_SECRET: optional("CLOUDINARY_API_SECRET")
  },
  // AI assistant (optional; deterministic rules handle common requests without tokens)
  OpenRouter_API_KEY: optional("OpenRouter_API_KEY"),
  CHAT_AI_MODEL: optional("CHAT_AI_MODEL", "openai/gpt-oss-20b:free")
};

// src/app.ts
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { toNodeHandler } from "better-auth/node";
import status25 from "http-status";

// src/index.ts
import { Router as Router10 } from "express";

// src/modules/admin/admin.route.ts
import { Router } from "express";

// generated/prisma/enums.ts
var AppRole = {
  CUSTOMER: "CUSTOMER",
  PROVIDER: "PROVIDER",
  ADMIN: "ADMIN"
};

// src/middleware/checkAuth.ts
import status from "http-status";

// src/errorHelpers/AppError.ts
var AppError = class extends Error {
  statusCode;
  constructor(statusCode, message2, stack = "") {
    super(message2);
    this.statusCode = statusCode;
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
};
var AppError_default = AppError;

// src/lib/prisma.ts
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

// generated/prisma/client.ts
import * as path from "path";
import { fileURLToPath } from "url";

// generated/prisma/internal/class.ts
import * as runtime from "@prisma/client/runtime/client";
var config = {
  "previewFeatures": [],
  "clientVersion": "7.10.1",
  "engineVersion": "d1b3f377ca835d73fd50954a5e22128b9ebdd6b8",
  "activeProvider": "postgresql",
  "inlineSchema": 'generator client {\n  provider   = "prisma-client"\n  output     = "../generated/prisma"\n  engineType = "client"\n}\n\ndatasource db {\n  provider = "postgresql"\n}\n\n// ==========================================\n// ENUMS\n// ==========================================\n\nenum AppRole {\n  CUSTOMER\n  PROVIDER\n  ADMIN\n}\n\nenum ServiceStatus {\n  ACTIVE\n  INACTIVE\n}\n\n/// PENDING -> ACCEPTED -> PAID -> COMPLETED\n/// REJECTED and CANCELLED are terminal states.\nenum BookingStatus {\n  PENDING\n  ACCEPTED\n  PAID\n  COMPLETED\n  REJECTED\n  CANCELLED\n}\n\nenum PaymentStatus {\n  PENDING\n  PAID\n  FAILED\n  REFUNDED\n}\n\n/// Refunds are processed manually by an admin after an eligible cancellation.\nenum RefundState {\n  NONE\n  REQUESTED\n  REFUNDED\n}\n\nenum OtpPurpose {\n  EMAIL\n  RESET\n}\n\n// ==========================================\n// BETTER AUTH MODELS\n// ==========================================\n\nmodel User {\n  id            String  @id\n  name          String\n  email         String  @unique\n  emailVerified Boolean @default(false)\n  image         String?\n\n  // Profile\n  phone   String @default("")\n  address String @default("")\n\n  // Better Auth Admin plugin fields\n  role       String    @default("user")\n  banned     Boolean   @default(false)\n  banReason  String?\n  banExpires DateTime?\n\n  // AvailCore application role\n  appRole AppRole @default(CUSTOMER)\n\n  // Two-factor authentication (TOTP, RFC 6238)\n  twoFactorEnabled     Boolean   @default(false)\n  totpSecret           String?\n  totpPendingSecret    String?\n  totpPendingExpiresAt DateTime?\n\n  // Provider profile\n  businessName String?\n  bio          String?\n  rating       Float?\n  jobsDone     Int     @default(0)\n  since        Int?\n\n  /// Demo admin accounts are read-only everywhere, enforced at the data layer.\n  readOnly Boolean @default(false)\n  isDemo   Boolean @default(false)\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  sessions Session[]\n  accounts Account[]\n\n  services         Service[]\n  customerBookings Booking[] @relation("CustomerBookings")\n  providerBookings Booking[] @relation("ProviderBookings")\n  customerPayments Payment[] @relation("CustomerPayments")\n  providerPayments Payment[] @relation("ProviderPayments")\n\n  @@index([appRole])\n  @@index([banned])\n  @@map("user")\n}\n\nmodel Session {\n  id             String   @id\n  expiresAt      DateTime\n  token          String   @unique\n  createdAt      DateTime @default(now())\n  updatedAt      DateTime @updatedAt\n  ipAddress      String?\n  userAgent      String?\n  userId         String\n  impersonatedBy String?\n\n  user User @relation(fields: [userId], references: [id], onDelete: Cascade)\n\n  @@index([userId])\n  @@map("session")\n}\n\nmodel Account {\n  id         String @id\n  accountId  String\n  providerId String\n  userId     String\n\n  user User @relation(fields: [userId], references: [id], onDelete: Cascade)\n\n  accessToken           String?\n  refreshToken          String?\n  idToken               String?\n  accessTokenExpiresAt  DateTime?\n  refreshTokenExpiresAt DateTime?\n  scope                 String?\n  /// bcrypt hash for the "credential" provider (email + password sign-in).\n  password              String?\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@index([userId])\n  @@map("account")\n}\n\nmodel Verification {\n  id         String   @id\n  identifier String\n  value      String\n  expiresAt  DateTime\n  createdAt  DateTime @default(now())\n  updatedAt  DateTime @updatedAt\n\n  @@index([identifier])\n  @@map("verification")\n}\n\n// Better Auth JWT plugin\n\nmodel Jwks {\n  id         String    @id\n  publicKey  String\n  privateKey String\n  createdAt  DateTime  @default(now())\n  expiresAt  DateTime?\n  alg        String?\n  crv        String?\n\n  @@map("jwks")\n}\n\n// ==========================================\n// OTP (email verification + password reset)\n// ==========================================\n\nmodel Otp {\n  id        String     @id @default(uuid())\n  /// "EMAIL:<email>" or "RESET:<email>"\n  key       String     @unique\n  code      String\n  purpose   OtpPurpose\n  expiresAt DateTime\n  createdAt DateTime   @default(now())\n  updatedAt DateTime   @updatedAt\n\n  @@index([expiresAt])\n  @@map("otp")\n}\n\n// ==========================================\n// SERVICE CATEGORY\n// ==========================================\n\nmodel Category {\n  id          String  @id @default(uuid())\n  name        String\n  slug        String  @unique\n  tagline     String  @default("")\n  description String?\n  image       String?\n  isActive    Boolean @default(true)\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  services Service[]\n\n  @@index([isActive])\n  @@map("Category")\n}\n\n// ==========================================\n// SERVICE\n// ==========================================\n\nmodel Service {\n  id String @id @default(uuid())\n\n  title       String\n  slug        String   @unique\n  description String\n  price       Decimal  @db.Decimal(10, 2)\n  /// Minutes\n  duration    Int\n  image       String?\n  areas       String[] @default([])\n  highlights  String[] @default([])\n\n  status ServiceStatus @default(ACTIVE)\n\n  providerId String\n  categoryId String\n\n  provider User     @relation(fields: [providerId], references: [id], onDelete: Restrict)\n  category Category @relation(fields: [categoryId], references: [id], onDelete: Restrict)\n\n  bookings Booking[]\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@index([providerId])\n  @@index([categoryId])\n  @@index([status])\n  @@index([price])\n  @@index([createdAt])\n  @@map("Service")\n}\n\n// ==========================================\n// BOOKING\n// ==========================================\n\nmodel Booking {\n  id String @id @default(uuid())\n\n  /// Human readable reference, e.g. AC-2401\n  ref String @unique\n\n  customerId String\n  providerId String\n  /// Nullable so a provider can delete a service while historical bookings keep their snapshots.\n  serviceId  String?\n  categoryId String\n\n  // Snapshots taken when the booking is created, so history stays intact\n  // even if the provider later edits or removes the service.\n  serviceTitle  String\n  serviceImage  String?\n  providerName  String\n  customerName  String\n  customerPhone String  @default("")\n  duration      Int\n  amount        Decimal @db.Decimal(10, 2)\n\n  scheduledAt DateTime\n  address     String\n  notes       String   @default("")\n\n  status        BookingStatus @default(PENDING)\n  rejectionNote String?\n\n  /// TimelineEvent[] \u2014 { status, label, at, note? }\n  timeline Json @default("[]")\n\n  customer User @relation("CustomerBookings", fields: [customerId], references: [id], onDelete: Restrict)\n\n  provider User @relation("ProviderBookings", fields: [providerId], references: [id], onDelete: Restrict)\n\n  service Service? @relation(fields: [serviceId], references: [id], onDelete: SetNull)\n\n  payment Payment?\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@index([customerId])\n  @@index([providerId])\n  @@index([serviceId])\n  @@index([categoryId])\n  @@index([status])\n  @@index([scheduledAt])\n  @@index([createdAt])\n  @@map("Booking")\n}\n\n// ==========================================\n// PAYMENT\n// ==========================================\n\nmodel Payment {\n  id String @id @default(uuid())\n\n  /// Human readable reference, e.g. PAY-9101\n  ref String @unique\n\n  bookingId String @unique\n\n  customerId String\n  providerId String\n\n  /// Stripe PaymentIntent id (pi_...)\n  transactionId String? @unique\n\n  amount Decimal @db.Decimal(10, 2)\n\n  status PaymentStatus @default(PENDING)\n\n  paymentMethod String? @default("\u2014")\n  gateway       String  @default("STRIPE")\n\n  paidAt DateTime?\n\n  refundState       RefundState @default(NONE)\n  refundRequestedAt DateTime?\n  refundedAt        DateTime?\n\n  booking Booking @relation(fields: [bookingId], references: [id], onDelete: Restrict)\n\n  customer User @relation("CustomerPayments", fields: [customerId], references: [id], onDelete: Restrict)\n\n  provider User @relation("ProviderPayments", fields: [providerId], references: [id], onDelete: Restrict)\n\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  @@index([customerId])\n  @@index([providerId])\n  @@index([status])\n  @@index([refundState])\n  @@index([createdAt])\n  @@map("Payment")\n}\n',
  "runtimeDataModel": {
    "models": {},
    "enums": {},
    "types": {}
  },
  "parameterizationSchema": {
    "strings": [],
    "graph": ""
  }
};
config.runtimeDataModel = JSON.parse('{"models":{"User":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"email","kind":"scalar","type":"String"},{"name":"emailVerified","kind":"scalar","type":"Boolean"},{"name":"image","kind":"scalar","type":"String"},{"name":"phone","kind":"scalar","type":"String"},{"name":"address","kind":"scalar","type":"String"},{"name":"role","kind":"scalar","type":"String"},{"name":"banned","kind":"scalar","type":"Boolean"},{"name":"banReason","kind":"scalar","type":"String"},{"name":"banExpires","kind":"scalar","type":"DateTime"},{"name":"appRole","kind":"enum","type":"AppRole"},{"name":"twoFactorEnabled","kind":"scalar","type":"Boolean"},{"name":"totpSecret","kind":"scalar","type":"String"},{"name":"totpPendingSecret","kind":"scalar","type":"String"},{"name":"totpPendingExpiresAt","kind":"scalar","type":"DateTime"},{"name":"businessName","kind":"scalar","type":"String"},{"name":"bio","kind":"scalar","type":"String"},{"name":"rating","kind":"scalar","type":"Float"},{"name":"jobsDone","kind":"scalar","type":"Int"},{"name":"since","kind":"scalar","type":"Int"},{"name":"readOnly","kind":"scalar","type":"Boolean"},{"name":"isDemo","kind":"scalar","type":"Boolean"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"sessions","kind":"object","type":"Session","relationName":"SessionToUser"},{"name":"accounts","kind":"object","type":"Account","relationName":"AccountToUser"},{"name":"services","kind":"object","type":"Service","relationName":"ServiceToUser"},{"name":"customerBookings","kind":"object","type":"Booking","relationName":"CustomerBookings"},{"name":"providerBookings","kind":"object","type":"Booking","relationName":"ProviderBookings"},{"name":"customerPayments","kind":"object","type":"Payment","relationName":"CustomerPayments"},{"name":"providerPayments","kind":"object","type":"Payment","relationName":"ProviderPayments"}],"dbName":"user","schema":null},"Session":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"token","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"ipAddress","kind":"scalar","type":"String"},{"name":"userAgent","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"impersonatedBy","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"SessionToUser"}],"dbName":"session","schema":null},"Account":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"accountId","kind":"scalar","type":"String"},{"name":"providerId","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"AccountToUser"},{"name":"accessToken","kind":"scalar","type":"String"},{"name":"refreshToken","kind":"scalar","type":"String"},{"name":"idToken","kind":"scalar","type":"String"},{"name":"accessTokenExpiresAt","kind":"scalar","type":"DateTime"},{"name":"refreshTokenExpiresAt","kind":"scalar","type":"DateTime"},{"name":"scope","kind":"scalar","type":"String"},{"name":"password","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"account","schema":null},"Verification":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"identifier","kind":"scalar","type":"String"},{"name":"value","kind":"scalar","type":"String"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"verification","schema":null},"Jwks":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"publicKey","kind":"scalar","type":"String"},{"name":"privateKey","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"alg","kind":"scalar","type":"String"},{"name":"crv","kind":"scalar","type":"String"}],"dbName":"jwks","schema":null},"Otp":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"key","kind":"scalar","type":"String"},{"name":"code","kind":"scalar","type":"String"},{"name":"purpose","kind":"enum","type":"OtpPurpose"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"otp","schema":null},"Category":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"slug","kind":"scalar","type":"String"},{"name":"tagline","kind":"scalar","type":"String"},{"name":"description","kind":"scalar","type":"String"},{"name":"image","kind":"scalar","type":"String"},{"name":"isActive","kind":"scalar","type":"Boolean"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"services","kind":"object","type":"Service","relationName":"CategoryToService"}],"dbName":"Category","schema":null},"Service":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"title","kind":"scalar","type":"String"},{"name":"slug","kind":"scalar","type":"String"},{"name":"description","kind":"scalar","type":"String"},{"name":"price","kind":"scalar","type":"Decimal"},{"name":"duration","kind":"scalar","type":"Int"},{"name":"image","kind":"scalar","type":"String"},{"name":"areas","kind":"scalar","type":"String"},{"name":"highlights","kind":"scalar","type":"String"},{"name":"status","kind":"enum","type":"ServiceStatus"},{"name":"providerId","kind":"scalar","type":"String"},{"name":"categoryId","kind":"scalar","type":"String"},{"name":"provider","kind":"object","type":"User","relationName":"ServiceToUser"},{"name":"category","kind":"object","type":"Category","relationName":"CategoryToService"},{"name":"bookings","kind":"object","type":"Booking","relationName":"BookingToService"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"Service","schema":null},"Booking":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"ref","kind":"scalar","type":"String"},{"name":"customerId","kind":"scalar","type":"String"},{"name":"providerId","kind":"scalar","type":"String"},{"name":"serviceId","kind":"scalar","type":"String"},{"name":"categoryId","kind":"scalar","type":"String"},{"name":"serviceTitle","kind":"scalar","type":"String"},{"name":"serviceImage","kind":"scalar","type":"String"},{"name":"providerName","kind":"scalar","type":"String"},{"name":"customerName","kind":"scalar","type":"String"},{"name":"customerPhone","kind":"scalar","type":"String"},{"name":"duration","kind":"scalar","type":"Int"},{"name":"amount","kind":"scalar","type":"Decimal"},{"name":"scheduledAt","kind":"scalar","type":"DateTime"},{"name":"address","kind":"scalar","type":"String"},{"name":"notes","kind":"scalar","type":"String"},{"name":"status","kind":"enum","type":"BookingStatus"},{"name":"rejectionNote","kind":"scalar","type":"String"},{"name":"timeline","kind":"scalar","type":"Json"},{"name":"customer","kind":"object","type":"User","relationName":"CustomerBookings"},{"name":"provider","kind":"object","type":"User","relationName":"ProviderBookings"},{"name":"service","kind":"object","type":"Service","relationName":"BookingToService"},{"name":"payment","kind":"object","type":"Payment","relationName":"BookingToPayment"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"Booking","schema":null},"Payment":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"ref","kind":"scalar","type":"String"},{"name":"bookingId","kind":"scalar","type":"String"},{"name":"customerId","kind":"scalar","type":"String"},{"name":"providerId","kind":"scalar","type":"String"},{"name":"transactionId","kind":"scalar","type":"String"},{"name":"amount","kind":"scalar","type":"Decimal"},{"name":"status","kind":"enum","type":"PaymentStatus"},{"name":"paymentMethod","kind":"scalar","type":"String"},{"name":"gateway","kind":"scalar","type":"String"},{"name":"paidAt","kind":"scalar","type":"DateTime"},{"name":"refundState","kind":"enum","type":"RefundState"},{"name":"refundRequestedAt","kind":"scalar","type":"DateTime"},{"name":"refundedAt","kind":"scalar","type":"DateTime"},{"name":"booking","kind":"object","type":"Booking","relationName":"BookingToPayment"},{"name":"customer","kind":"object","type":"User","relationName":"CustomerPayments"},{"name":"provider","kind":"object","type":"User","relationName":"ProviderPayments"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"Payment","schema":null}},"enums":{},"types":{}}');
config.parameterizationSchema = {
  strings: JSON.parse('["where","orderBy","cursor","user","sessions","accounts","provider","services","_count","category","customer","service","booking","payment","bookings","customerBookings","providerBookings","customerPayments","providerPayments","User.findUnique","User.findUniqueOrThrow","User.findFirst","User.findFirstOrThrow","User.findMany","data","User.createOne","User.createMany","User.createManyAndReturn","User.updateOne","User.updateMany","User.updateManyAndReturn","create","update","User.upsertOne","User.deleteOne","User.deleteMany","having","_avg","_sum","_min","_max","User.groupBy","User.aggregate","Session.findUnique","Session.findUniqueOrThrow","Session.findFirst","Session.findFirstOrThrow","Session.findMany","Session.createOne","Session.createMany","Session.createManyAndReturn","Session.updateOne","Session.updateMany","Session.updateManyAndReturn","Session.upsertOne","Session.deleteOne","Session.deleteMany","Session.groupBy","Session.aggregate","Account.findUnique","Account.findUniqueOrThrow","Account.findFirst","Account.findFirstOrThrow","Account.findMany","Account.createOne","Account.createMany","Account.createManyAndReturn","Account.updateOne","Account.updateMany","Account.updateManyAndReturn","Account.upsertOne","Account.deleteOne","Account.deleteMany","Account.groupBy","Account.aggregate","Verification.findUnique","Verification.findUniqueOrThrow","Verification.findFirst","Verification.findFirstOrThrow","Verification.findMany","Verification.createOne","Verification.createMany","Verification.createManyAndReturn","Verification.updateOne","Verification.updateMany","Verification.updateManyAndReturn","Verification.upsertOne","Verification.deleteOne","Verification.deleteMany","Verification.groupBy","Verification.aggregate","Jwks.findUnique","Jwks.findUniqueOrThrow","Jwks.findFirst","Jwks.findFirstOrThrow","Jwks.findMany","Jwks.createOne","Jwks.createMany","Jwks.createManyAndReturn","Jwks.updateOne","Jwks.updateMany","Jwks.updateManyAndReturn","Jwks.upsertOne","Jwks.deleteOne","Jwks.deleteMany","Jwks.groupBy","Jwks.aggregate","Otp.findUnique","Otp.findUniqueOrThrow","Otp.findFirst","Otp.findFirstOrThrow","Otp.findMany","Otp.createOne","Otp.createMany","Otp.createManyAndReturn","Otp.updateOne","Otp.updateMany","Otp.updateManyAndReturn","Otp.upsertOne","Otp.deleteOne","Otp.deleteMany","Otp.groupBy","Otp.aggregate","Category.findUnique","Category.findUniqueOrThrow","Category.findFirst","Category.findFirstOrThrow","Category.findMany","Category.createOne","Category.createMany","Category.createManyAndReturn","Category.updateOne","Category.updateMany","Category.updateManyAndReturn","Category.upsertOne","Category.deleteOne","Category.deleteMany","Category.groupBy","Category.aggregate","Service.findUnique","Service.findUniqueOrThrow","Service.findFirst","Service.findFirstOrThrow","Service.findMany","Service.createOne","Service.createMany","Service.createManyAndReturn","Service.updateOne","Service.updateMany","Service.updateManyAndReturn","Service.upsertOne","Service.deleteOne","Service.deleteMany","Service.groupBy","Service.aggregate","Booking.findUnique","Booking.findUniqueOrThrow","Booking.findFirst","Booking.findFirstOrThrow","Booking.findMany","Booking.createOne","Booking.createMany","Booking.createManyAndReturn","Booking.updateOne","Booking.updateMany","Booking.updateManyAndReturn","Booking.upsertOne","Booking.deleteOne","Booking.deleteMany","Booking.groupBy","Booking.aggregate","Payment.findUnique","Payment.findUniqueOrThrow","Payment.findFirst","Payment.findFirstOrThrow","Payment.findMany","Payment.createOne","Payment.createMany","Payment.createManyAndReturn","Payment.updateOne","Payment.updateMany","Payment.updateManyAndReturn","Payment.upsertOne","Payment.deleteOne","Payment.deleteMany","Payment.groupBy","Payment.aggregate","AND","OR","NOT","id","ref","bookingId","customerId","providerId","transactionId","amount","PaymentStatus","status","paymentMethod","gateway","paidAt","RefundState","refundState","refundRequestedAt","refundedAt","createdAt","updatedAt","equals","in","notIn","lt","lte","gt","gte","not","contains","startsWith","endsWith","serviceId","categoryId","serviceTitle","serviceImage","providerName","customerName","customerPhone","duration","scheduledAt","address","notes","BookingStatus","rejectionNote","timeline","string_contains","string_starts_with","string_ends_with","array_starts_with","array_ends_with","array_contains","title","slug","description","price","image","areas","highlights","ServiceStatus","has","hasEvery","hasSome","name","tagline","isActive","every","some","none","key","code","OtpPurpose","purpose","expiresAt","publicKey","privateKey","alg","crv","identifier","value","accountId","userId","accessToken","refreshToken","idToken","accessTokenExpiresAt","refreshTokenExpiresAt","scope","password","token","ipAddress","userAgent","impersonatedBy","email","emailVerified","phone","role","banned","banReason","banExpires","AppRole","appRole","twoFactorEnabled","totpSecret","totpPendingSecret","totpPendingExpiresAt","businessName","bio","rating","jobsDone","since","readOnly","isDemo","is","isNot","connectOrCreate","upsert","disconnect","delete","connect","createMany","set","updateMany","deleteMany","increment","decrement","multiply","divide","push"]'),
  graph: "-wRcoAEjBAAA3AIAIAUAAN0CACAHAADAAgAgDwAA3gIAIBAAAN4CACARAADfAgAgEgAA3wIAILsBAADXAgAwvAEAACcAEL0BAADXAgAwvgEBAAAAAc4BQAC_AgAhzwFAAL8CACHkAQEAvAIAIfMBAQC9AgAh-gEBALwCACGYAgEAAAABmQIgAL4CACGaAgEAvAIAIZsCAQC8AgAhnAIgAL4CACGdAgEAvQIAIZ4CQADJAgAhoAIAANgCoAIioQIgAL4CACGiAgEAvQIAIaMCAQC9AgAhpAJAAMkCACGlAgEAvQIAIaYCAQC9AgAhpwIIANkCACGoAgIA2gIAIakCAgDbAgAhqgIgAL4CACGrAiAAvgIAIQEAAAABACANAwAA5QIAILsBAADvAgAwvAEAAAMAEL0BAADvAgAwvgEBALwCACHOAUAAvwIAIc8BQAC_AgAhhAJAAL8CACGMAgEAvAIAIZQCAQC8AgAhlQIBAL0CACGWAgEAvQIAIZcCAQC9AgAhBAMAAL0EACCVAgAA8AIAIJYCAADwAgAglwIAAPACACANAwAA5QIAILsBAADvAgAwvAEAAAMAEL0BAADvAgAwvgEBAAAAAc4BQAC_AgAhzwFAAL8CACGEAkAAvwIAIYwCAQC8AgAhlAIBAAAAAZUCAQC9AgAhlgIBAL0CACGXAgEAvQIAIQMAAAADACABAAAEADACAAAFACARAwAA5QIAILsBAADuAgAwvAEAAAcAEL0BAADuAgAwvgEBALwCACHCAQEAvAIAIc4BQAC_AgAhzwFAAL8CACGLAgEAvAIAIYwCAQC8AgAhjQIBAL0CACGOAgEAvQIAIY8CAQC9AgAhkAJAAMkCACGRAkAAyQIAIZICAQC9AgAhkwIBAL0CACEIAwAAvQQAII0CAADwAgAgjgIAAPACACCPAgAA8AIAIJACAADwAgAgkQIAAPACACCSAgAA8AIAIJMCAADwAgAgEQMAAOUCACC7AQAA7gIAMLwBAAAHABC9AQAA7gIAML4BAQAAAAHCAQEAvAIAIc4BQAC_AgAhzwFAAL8CACGLAgEAvAIAIYwCAQC8AgAhjQIBAL0CACGOAgEAvQIAIY8CAQC9AgAhkAJAAMkCACGRAkAAyQIAIZICAQC9AgAhkwIBAL0CACEDAAAABwAgAQAACAAwAgAACQAgFAYAAOUCACAJAADtAgAgDgAA3gIAILsBAADrAgAwvAEAAAsAEL0BAADrAgAwvgEBALwCACHCAQEAvAIAIcYBAADsAvcBIs4BQAC_AgAhzwFAAL8CACHcAQEAvAIAIeIBAgDaAgAh7wEBALwCACHwAQEAvAIAIfEBAQC8AgAh8gEQAOECACHzAQEAvQIAIfQBAACzAgAg9QEAALMCACAEBgAAvQQAIAkAAMAEACAOAAC6BAAg8wEAAPACACAUBgAA5QIAIAkAAO0CACAOAADeAgAguwEAAOsCADC8AQAACwAQvQEAAOsCADC-AQEAAAABwgEBALwCACHGAQAA7AL3ASLOAUAAvwIAIc8BQAC_AgAh3AEBALwCACHiAQIA2gIAIe8BAQC8AgAh8AEBAAAAAfEBAQC8AgAh8gEQAOECACHzAQEAvQIAIfQBAACzAgAg9QEAALMCACADAAAACwAgAQAADAAwAgAADQAgAwAAAAsAIAEAAAwAMAIAAA0AIAEAAAALACAcBgAA5QIAIAoAAOUCACALAADpAgAgDQAA6gIAILsBAADmAgAwvAEAABEAEL0BAADmAgAwvgEBALwCACG_AQEAvAIAIcEBAQC8AgAhwgEBALwCACHEARAA4QIAIcYBAADnAucBIs4BQAC_AgAhzwFAAL8CACHbAQEAvQIAIdwBAQC8AgAh3QEBALwCACHeAQEAvQIAId8BAQC8AgAh4AEBALwCACHhAQEAvAIAIeIBAgDaAgAh4wFAAL8CACHkAQEAvAIAIeUBAQC8AgAh5wEBAL0CACHoAQAA6AIAIAcGAAC9BAAgCgAAvQQAIAsAAL4EACANAAC_BAAg2wEAAPACACDeAQAA8AIAIOcBAADwAgAgHAYAAOUCACAKAADlAgAgCwAA6QIAIA0AAOoCACC7AQAA5gIAMLwBAAARABC9AQAA5gIAML4BAQAAAAG_AQEAAAABwQEBALwCACHCAQEAvAIAIcQBEADhAgAhxgEAAOcC5wEizgFAAL8CACHPAUAAvwIAIdsBAQC9AgAh3AEBALwCACHdAQEAvAIAId4BAQC9AgAh3wEBALwCACHgAQEAvAIAIeEBAQC8AgAh4gECANoCACHjAUAAvwIAIeQBAQC8AgAh5QEBALwCACHnAQEAvQIAIegBAADoAgAgAwAAABEAIAEAABIAMAIAABMAIAEAAAALACAWBgAA5QIAIAoAAOUCACAMAADkAgAguwEAAOACADC8AQAAFgAQvQEAAOACADC-AQEAvAIAIb8BAQC8AgAhwAEBALwCACHBAQEAvAIAIcIBAQC8AgAhwwEBAL0CACHEARAA4QIAIcYBAADiAsYBIscBAQC9AgAhyAEBALwCACHJAUAAyQIAIcsBAADjAssBIswBQADJAgAhzQFAAMkCACHOAUAAvwIAIc8BQAC_AgAhAQAAABYAIAEAAAARACADAAAAEQAgAQAAEgAwAgAAEwAgAwAAABEAIAEAABIAMAIAABMAIAgGAAC9BAAgCgAAvQQAIAwAALwEACDDAQAA8AIAIMcBAADwAgAgyQEAAPACACDMAQAA8AIAIM0BAADwAgAgFgYAAOUCACAKAADlAgAgDAAA5AIAILsBAADgAgAwvAEAABYAEL0BAADgAgAwvgEBAAAAAb8BAQAAAAHAAQEAAAABwQEBALwCACHCAQEAvAIAIcMBAQAAAAHEARAA4QIAIcYBAADiAsYBIscBAQC9AgAhyAEBALwCACHJAUAAyQIAIcsBAADjAssBIswBQADJAgAhzQFAAMkCACHOAUAAvwIAIc8BQAC_AgAhAwAAABYAIAEAABsAMAIAABwAIAMAAAAWACABAAAbADACAAAcACABAAAAAwAgAQAAAAcAIAEAAAALACABAAAAEQAgAQAAABEAIAEAAAAWACABAAAAFgAgAQAAAAEAICMEAADcAgAgBQAA3QIAIAcAAMACACAPAADeAgAgEAAA3gIAIBEAAN8CACASAADfAgAguwEAANcCADC8AQAAJwAQvQEAANcCADC-AQEAvAIAIc4BQAC_AgAhzwFAAL8CACHkAQEAvAIAIfMBAQC9AgAh-gEBALwCACGYAgEAvAIAIZkCIAC-AgAhmgIBALwCACGbAgEAvAIAIZwCIAC-AgAhnQIBAL0CACGeAkAAyQIAIaACAADYAqACIqECIAC-AgAhogIBAL0CACGjAgEAvQIAIaQCQADJAgAhpQIBAL0CACGmAgEAvQIAIacCCADZAgAhqAICANoCACGpAgIA2wIAIaoCIAC-AgAhqwIgAL4CACERBAAAuAQAIAUAALkEACAHAADFAwAgDwAAugQAIBAAALoEACARAAC7BAAgEgAAuwQAIPMBAADwAgAgnQIAAPACACCeAgAA8AIAIKICAADwAgAgowIAAPACACCkAgAA8AIAIKUCAADwAgAgpgIAAPACACCnAgAA8AIAIKkCAADwAgAgAwAAACcAIAEAACgAMAIAAAEAIAMAAAAnACABAAAoADACAAABACADAAAAJwAgAQAAKAAwAgAAAQAgIAQAALEEACAFAACyBAAgBwAAswQAIA8AALQEACAQAAC1BAAgEQAAtgQAIBIAALcEACC-AQEAAAABzgFAAAAAAc8BQAAAAAHkAQEAAAAB8wEBAAAAAfoBAQAAAAGYAgEAAAABmQIgAAAAAZoCAQAAAAGbAgEAAAABnAIgAAAAAZ0CAQAAAAGeAkAAAAABoAIAAACgAgKhAiAAAAABogIBAAAAAaMCAQAAAAGkAkAAAAABpQIBAAAAAaYCAQAAAAGnAggAAAABqAICAAAAAakCAgAAAAGqAiAAAAABqwIgAAAAAQEYAAAsACAZvgEBAAAAAc4BQAAAAAHPAUAAAAAB5AEBAAAAAfMBAQAAAAH6AQEAAAABmAIBAAAAAZkCIAAAAAGaAgEAAAABmwIBAAAAAZwCIAAAAAGdAgEAAAABngJAAAAAAaACAAAAoAICoQIgAAAAAaICAQAAAAGjAgEAAAABpAJAAAAAAaUCAQAAAAGmAgEAAAABpwIIAAAAAagCAgAAAAGpAgIAAAABqgIgAAAAAasCIAAAAAEBGAAALgAwARgAAC4AMCAEAADiAwAgBQAA4wMAIAcAAOQDACAPAADlAwAgEAAA5gMAIBEAAOcDACASAADoAwAgvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAh5AEBAPYCACHzAQEA9wIAIfoBAQD2AgAhmAIBAPYCACGZAiAAtgMAIZoCAQD2AgAhmwIBAPYCACGcAiAAtgMAIZ0CAQD3AgAhngJAAPoCACGgAgAA3wOgAiKhAiAAtgMAIaICAQD3AgAhowIBAPcCACGkAkAA-gIAIaUCAQD3AgAhpgIBAPcCACGnAggA4AMAIagCAgCIAwAhqQICAOEDACGqAiAAtgMAIasCIAC2AwAhAgAAAAEAIBgAADEAIBm-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACHkAQEA9gIAIfMBAQD3AgAh-gEBAPYCACGYAgEA9gIAIZkCIAC2AwAhmgIBAPYCACGbAgEA9gIAIZwCIAC2AwAhnQIBAPcCACGeAkAA-gIAIaACAADfA6ACIqECIAC2AwAhogIBAPcCACGjAgEA9wIAIaQCQAD6AgAhpQIBAPcCACGmAgEA9wIAIacCCADgAwAhqAICAIgDACGpAgIA4QMAIaoCIAC2AwAhqwIgALYDACECAAAAJwAgGAAAMwAgAgAAACcAIBgAADMAIAMAAAABACAfAAAsACAgAAAxACABAAAAAQAgAQAAACcAIA8IAADaAwAgJQAA2wMAICYAAN4DACAnAADdAwAgKAAA3AMAIPMBAADwAgAgnQIAAPACACCeAgAA8AIAIKICAADwAgAgowIAAPACACCkAgAA8AIAIKUCAADwAgAgpgIAAPACACCnAgAA8AIAIKkCAADwAgAgHLsBAADOAgAwvAEAADoAEL0BAADOAgAwvgEBAJICACHOAUAAmAIAIc8BQACYAgAh5AEBAJICACHzAQEAkwIAIfoBAQCSAgAhmAIBAJICACGZAiAAuAIAIZoCAQCSAgAhmwIBAJICACGcAiAAuAIAIZ0CAQCTAgAhngJAAJYCACGgAgAAzwKgAiKhAiAAuAIAIaICAQCTAgAhowIBAJMCACGkAkAAlgIAIaUCAQCTAgAhpgIBAJMCACGnAggA0AIAIagCAgCqAgAhqQICANECACGqAiAAuAIAIasCIAC4AgAhAwAAACcAIAEAADkAMCQAADoAIAMAAAAnACABAAAoADACAAABACABAAAABQAgAQAAAAUAIAMAAAADACABAAAEADACAAAFACADAAAAAwAgAQAABAAwAgAABQAgAwAAAAMAIAEAAAQAMAIAAAUAIAoDAADZAwAgvgEBAAAAAc4BQAAAAAHPAUAAAAABhAJAAAAAAYwCAQAAAAGUAgEAAAABlQIBAAAAAZYCAQAAAAGXAgEAAAABARgAAEIAIAm-AQEAAAABzgFAAAAAAc8BQAAAAAGEAkAAAAABjAIBAAAAAZQCAQAAAAGVAgEAAAABlgIBAAAAAZcCAQAAAAEBGAAARAAwARgAAEQAMAoDAADYAwAgvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAhhAJAAPwCACGMAgEA9gIAIZQCAQD2AgAhlQIBAPcCACGWAgEA9wIAIZcCAQD3AgAhAgAAAAUAIBgAAEcAIAm-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACGEAkAA_AIAIYwCAQD2AgAhlAIBAPYCACGVAgEA9wIAIZYCAQD3AgAhlwIBAPcCACECAAAAAwAgGAAASQAgAgAAAAMAIBgAAEkAIAMAAAAFACAfAABCACAgAABHACABAAAABQAgAQAAAAMAIAYIAADVAwAgJwAA1wMAICgAANYDACCVAgAA8AIAIJYCAADwAgAglwIAAPACACAMuwEAAM0CADC8AQAAUAAQvQEAAM0CADC-AQEAkgIAIc4BQACYAgAhzwFAAJgCACGEAkAAmAIAIYwCAQCSAgAhlAIBAJICACGVAgEAkwIAIZYCAQCTAgAhlwIBAJMCACEDAAAAAwAgAQAATwAwJAAAUAAgAwAAAAMAIAEAAAQAMAIAAAUAIAEAAAAJACABAAAACQAgAwAAAAcAIAEAAAgAMAIAAAkAIAMAAAAHACABAAAIADACAAAJACADAAAABwAgAQAACAAwAgAACQAgDgMAANQDACC-AQEAAAABwgEBAAAAAc4BQAAAAAHPAUAAAAABiwIBAAAAAYwCAQAAAAGNAgEAAAABjgIBAAAAAY8CAQAAAAGQAkAAAAABkQJAAAAAAZICAQAAAAGTAgEAAAABARgAAFgAIA2-AQEAAAABwgEBAAAAAc4BQAAAAAHPAUAAAAABiwIBAAAAAYwCAQAAAAGNAgEAAAABjgIBAAAAAY8CAQAAAAGQAkAAAAABkQJAAAAAAZICAQAAAAGTAgEAAAABARgAAFoAMAEYAABaADAOAwAA0wMAIL4BAQD2AgAhwgEBAPYCACHOAUAA_AIAIc8BQAD8AgAhiwIBAPYCACGMAgEA9gIAIY0CAQD3AgAhjgIBAPcCACGPAgEA9wIAIZACQAD6AgAhkQJAAPoCACGSAgEA9wIAIZMCAQD3AgAhAgAAAAkAIBgAAF0AIA2-AQEA9gIAIcIBAQD2AgAhzgFAAPwCACHPAUAA_AIAIYsCAQD2AgAhjAIBAPYCACGNAgEA9wIAIY4CAQD3AgAhjwIBAPcCACGQAkAA-gIAIZECQAD6AgAhkgIBAPcCACGTAgEA9wIAIQIAAAAHACAYAABfACACAAAABwAgGAAAXwAgAwAAAAkAIB8AAFgAICAAAF0AIAEAAAAJACABAAAABwAgCggAANADACAnAADSAwAgKAAA0QMAII0CAADwAgAgjgIAAPACACCPAgAA8AIAIJACAADwAgAgkQIAAPACACCSAgAA8AIAIJMCAADwAgAgELsBAADMAgAwvAEAAGYAEL0BAADMAgAwvgEBAJICACHCAQEAkgIAIc4BQACYAgAhzwFAAJgCACGLAgEAkgIAIYwCAQCSAgAhjQIBAJMCACGOAgEAkwIAIY8CAQCTAgAhkAJAAJYCACGRAkAAlgIAIZICAQCTAgAhkwIBAJMCACEDAAAABwAgAQAAZQAwJAAAZgAgAwAAAAcAIAEAAAgAMAIAAAkAIAm7AQAAywIAMLwBAABsABC9AQAAywIAML4BAQAAAAHOAUAAvwIAIc8BQAC_AgAhhAJAAL8CACGJAgEAvAIAIYoCAQC8AgAhAQAAAGkAIAEAAABpACAJuwEAAMsCADC8AQAAbAAQvQEAAMsCADC-AQEAvAIAIc4BQAC_AgAhzwFAAL8CACGEAkAAvwIAIYkCAQC8AgAhigIBALwCACEAAwAAAGwAIAEAAG0AMAIAAGkAIAMAAABsACABAABtADACAABpACADAAAAbAAgAQAAbQAwAgAAaQAgBr4BAQAAAAHOAUAAAAABzwFAAAAAAYQCQAAAAAGJAgEAAAABigIBAAAAAQEYAABxACAGvgEBAAAAAc4BQAAAAAHPAUAAAAABhAJAAAAAAYkCAQAAAAGKAgEAAAABARgAAHMAMAEYAABzADAGvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAhhAJAAPwCACGJAgEA9gIAIYoCAQD2AgAhAgAAAGkAIBgAAHYAIAa-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACGEAkAA_AIAIYkCAQD2AgAhigIBAPYCACECAAAAbAAgGAAAeAAgAgAAAGwAIBgAAHgAIAMAAABpACAfAABxACAgAAB2ACABAAAAaQAgAQAAAGwAIAMIAADNAwAgJwAAzwMAICgAAM4DACAJuwEAAMoCADC8AQAAfwAQvQEAAMoCADC-AQEAkgIAIc4BQACYAgAhzwFAAJgCACGEAkAAmAIAIYkCAQCSAgAhigIBAJICACEDAAAAbAAgAQAAfgAwJAAAfwAgAwAAAGwAIAEAAG0AMAIAAGkAIAq7AQAAyAIAMLwBAACFAQAQvQEAAMgCADC-AQEAAAABzgFAAL8CACGEAkAAyQIAIYUCAQC8AgAhhgIBALwCACGHAgEAvQIAIYgCAQC9AgAhAQAAAIIBACABAAAAggEAIAq7AQAAyAIAMLwBAACFAQAQvQEAAMgCADC-AQEAvAIAIc4BQAC_AgAhhAJAAMkCACGFAgEAvAIAIYYCAQC8AgAhhwIBAL0CACGIAgEAvQIAIQOEAgAA8AIAIIcCAADwAgAgiAIAAPACACADAAAAhQEAIAEAAIYBADACAACCAQAgAwAAAIUBACABAACGAQAwAgAAggEAIAMAAACFAQAgAQAAhgEAMAIAAIIBACAHvgEBAAAAAc4BQAAAAAGEAkAAAAABhQIBAAAAAYYCAQAAAAGHAgEAAAABiAIBAAAAAQEYAACKAQAgB74BAQAAAAHOAUAAAAABhAJAAAAAAYUCAQAAAAGGAgEAAAABhwIBAAAAAYgCAQAAAAEBGAAAjAEAMAEYAACMAQAwB74BAQD2AgAhzgFAAPwCACGEAkAA-gIAIYUCAQD2AgAhhgIBAPYCACGHAgEA9wIAIYgCAQD3AgAhAgAAAIIBACAYAACPAQAgB74BAQD2AgAhzgFAAPwCACGEAkAA-gIAIYUCAQD2AgAhhgIBAPYCACGHAgEA9wIAIYgCAQD3AgAhAgAAAIUBACAYAACRAQAgAgAAAIUBACAYAACRAQAgAwAAAIIBACAfAACKAQAgIAAAjwEAIAEAAACCAQAgAQAAAIUBACAGCAAAygMAICcAAMwDACAoAADLAwAghAIAAPACACCHAgAA8AIAIIgCAADwAgAgCrsBAADHAgAwvAEAAJgBABC9AQAAxwIAML4BAQCSAgAhzgFAAJgCACGEAkAAlgIAIYUCAQCSAgAhhgIBAJICACGHAgEAkwIAIYgCAQCTAgAhAwAAAIUBACABAACXAQAwJAAAmAEAIAMAAACFAQAgAQAAhgEAMAIAAIIBACAKuwEAAMUCADC8AQAAngEAEL0BAADFAgAwvgEBAAAAAc4BQAC_AgAhzwFAAL8CACGAAgEAAAABgQIBALwCACGDAgAAxgKDAiKEAkAAvwIAIQEAAACbAQAgAQAAAJsBACAKuwEAAMUCADC8AQAAngEAEL0BAADFAgAwvgEBALwCACHOAUAAvwIAIc8BQAC_AgAhgAIBALwCACGBAgEAvAIAIYMCAADGAoMCIoQCQAC_AgAhAAMAAACeAQAgAQAAnwEAMAIAAJsBACADAAAAngEAIAEAAJ8BADACAACbAQAgAwAAAJ4BACABAACfAQAwAgAAmwEAIAe-AQEAAAABzgFAAAAAAc8BQAAAAAGAAgEAAAABgQIBAAAAAYMCAAAAgwIChAJAAAAAAQEYAACjAQAgB74BAQAAAAHOAUAAAAABzwFAAAAAAYACAQAAAAGBAgEAAAABgwIAAACDAgKEAkAAAAABARgAAKUBADABGAAApQEAMAe-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACGAAgEA9gIAIYECAQD2AgAhgwIAAMkDgwIihAJAAPwCACECAAAAmwEAIBgAAKgBACAHvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAhgAIBAPYCACGBAgEA9gIAIYMCAADJA4MCIoQCQAD8AgAhAgAAAJ4BACAYAACqAQAgAgAAAJ4BACAYAACqAQAgAwAAAJsBACAfAACjAQAgIAAAqAEAIAEAAACbAQAgAQAAAJ4BACADCAAAxgMAICcAAMgDACAoAADHAwAgCrsBAADBAgAwvAEAALEBABC9AQAAwQIAML4BAQCSAgAhzgFAAJgCACHPAUAAmAIAIYACAQCSAgAhgQIBAJICACGDAgAAwgKDAiKEAkAAmAIAIQMAAACeAQAgAQAAsAEAMCQAALEBACADAAAAngEAIAEAAJ8BADACAACbAQAgDQcAAMACACC7AQAAuwIAMLwBAAC3AQAQvQEAALsCADC-AQEAAAABzgFAAL8CACHPAUAAvwIAIfABAQAAAAHxAQEAvQIAIfMBAQC9AgAh-gEBALwCACH7AQEAvAIAIfwBIAC-AgAhAQAAALQBACABAAAAtAEAIA0HAADAAgAguwEAALsCADC8AQAAtwEAEL0BAAC7AgAwvgEBALwCACHOAUAAvwIAIc8BQAC_AgAh8AEBALwCACHxAQEAvQIAIfMBAQC9AgAh-gEBALwCACH7AQEAvAIAIfwBIAC-AgAhAwcAAMUDACDxAQAA8AIAIPMBAADwAgAgAwAAALcBACABAAC4AQAwAgAAtAEAIAMAAAC3AQAgAQAAuAEAMAIAALQBACADAAAAtwEAIAEAALgBADACAAC0AQAgCgcAAMQDACC-AQEAAAABzgFAAAAAAc8BQAAAAAHwAQEAAAAB8QEBAAAAAfMBAQAAAAH6AQEAAAAB-wEBAAAAAfwBIAAAAAEBGAAAvAEAIAm-AQEAAAABzgFAAAAAAc8BQAAAAAHwAQEAAAAB8QEBAAAAAfMBAQAAAAH6AQEAAAAB-wEBAAAAAfwBIAAAAAEBGAAAvgEAMAEYAAC-AQAwCgcAALcDACC-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACHwAQEA9gIAIfEBAQD3AgAh8wEBAPcCACH6AQEA9gIAIfsBAQD2AgAh_AEgALYDACECAAAAtAEAIBgAAMEBACAJvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAh8AEBAPYCACHxAQEA9wIAIfMBAQD3AgAh-gEBAPYCACH7AQEA9gIAIfwBIAC2AwAhAgAAALcBACAYAADDAQAgAgAAALcBACAYAADDAQAgAwAAALQBACAfAAC8AQAgIAAAwQEAIAEAAAC0AQAgAQAAALcBACAFCAAAswMAICcAALUDACAoAAC0AwAg8QEAAPACACDzAQAA8AIAIAy7AQAAtwIAMLwBAADKAQAQvQEAALcCADC-AQEAkgIAIc4BQACYAgAhzwFAAJgCACHwAQEAkgIAIfEBAQCTAgAh8wEBAJMCACH6AQEAkgIAIfsBAQCSAgAh_AEgALgCACEDAAAAtwEAIAEAAMkBADAkAADKAQAgAwAAALcBACABAAC4AQAwAgAAtAEAIAEAAAANACABAAAADQAgAwAAAAsAIAEAAAwAMAIAAA0AIAMAAAALACABAAAMADACAAANACADAAAACwAgAQAADAAwAgAADQAgEQYAALADACAJAACxAwAgDgAAsgMAIL4BAQAAAAHCAQEAAAABxgEAAAD3AQLOAUAAAAABzwFAAAAAAdwBAQAAAAHiAQIAAAAB7wEBAAAAAfABAQAAAAHxAQEAAAAB8gEQAAAAAfMBAQAAAAH0AQAArgMAIPUBAACvAwAgARgAANIBACAOvgEBAAAAAcIBAQAAAAHGAQAAAPcBAs4BQAAAAAHPAUAAAAAB3AEBAAAAAeIBAgAAAAHvAQEAAAAB8AEBAAAAAfEBAQAAAAHyARAAAAAB8wEBAAAAAfQBAACuAwAg9QEAAK8DACABGAAA1AEAMAEYAADUAQAwEQYAAJ8DACAJAACgAwAgDgAAoQMAIL4BAQD2AgAhwgEBAPYCACHGAQAAngP3ASLOAUAA_AIAIc8BQAD8AgAh3AEBAPYCACHiAQIAiAMAIe8BAQD2AgAh8AEBAPYCACHxAQEA9gIAIfIBEAD4AgAh8wEBAPcCACH0AQAAnAMAIPUBAACdAwAgAgAAAA0AIBgAANcBACAOvgEBAPYCACHCAQEA9gIAIcYBAACeA_cBIs4BQAD8AgAhzwFAAPwCACHcAQEA9gIAIeIBAgCIAwAh7wEBAPYCACHwAQEA9gIAIfEBAQD2AgAh8gEQAPgCACHzAQEA9wIAIfQBAACcAwAg9QEAAJ0DACACAAAACwAgGAAA2QEAIAIAAAALACAYAADZAQAgAwAAAA0AIB8AANIBACAgAADXAQAgAQAAAA0AIAEAAAALACAGCAAAlwMAICUAAJgDACAmAACbAwAgJwAAmgMAICgAAJkDACDzAQAA8AIAIBG7AQAAsgIAMLwBAADgAQAQvQEAALICADC-AQEAkgIAIcIBAQCSAgAhxgEAALQC9wEizgFAAJgCACHPAUAAmAIAIdwBAQCSAgAh4gECAKoCACHvAQEAkgIAIfABAQCSAgAh8QEBAJICACHyARAAlAIAIfMBAQCTAgAh9AEAALMCACD1AQAAswIAIAMAAAALACABAADfAQAwJAAA4AEAIAMAAAALACABAAAMADACAAANACABAAAAEwAgAQAAABMAIAMAAAARACABAAASADACAAATACADAAAAEQAgAQAAEgAwAgAAEwAgAwAAABEAIAEAABIAMAIAABMAIBkGAACUAwAgCgAAkwMAIAsAAJUDACANAACWAwAgvgEBAAAAAb8BAQAAAAHBAQEAAAABwgEBAAAAAcQBEAAAAAHGAQAAAOcBAs4BQAAAAAHPAUAAAAAB2wEBAAAAAdwBAQAAAAHdAQEAAAAB3gEBAAAAAd8BAQAAAAHgAQEAAAAB4QEBAAAAAeIBAgAAAAHjAUAAAAAB5AEBAAAAAeUBAQAAAAHnAQEAAAAB6AGAAAAAAQEYAADoAQAgFb4BAQAAAAG_AQEAAAABwQEBAAAAAcIBAQAAAAHEARAAAAABxgEAAADnAQLOAUAAAAABzwFAAAAAAdsBAQAAAAHcAQEAAAAB3QEBAAAAAd4BAQAAAAHfAQEAAAAB4AEBAAAAAeEBAQAAAAHiAQIAAAAB4wFAAAAAAeQBAQAAAAHlAQEAAAAB5wEBAAAAAegBgAAAAAEBGAAA6gEAMAEYAADqAQAwAQAAAAsAIBkGAACLAwAgCgAAigMAIAsAAIwDACANAACNAwAgvgEBAPYCACG_AQEA9gIAIcEBAQD2AgAhwgEBAPYCACHEARAA-AIAIcYBAACJA-cBIs4BQAD8AgAhzwFAAPwCACHbAQEA9wIAIdwBAQD2AgAh3QEBAPYCACHeAQEA9wIAId8BAQD2AgAh4AEBAPYCACHhAQEA9gIAIeIBAgCIAwAh4wFAAPwCACHkAQEA9gIAIeUBAQD2AgAh5wEBAPcCACHoAYAAAAABAgAAABMAIBgAAO4BACAVvgEBAPYCACG_AQEA9gIAIcEBAQD2AgAhwgEBAPYCACHEARAA-AIAIcYBAACJA-cBIs4BQAD8AgAhzwFAAPwCACHbAQEA9wIAIdwBAQD2AgAh3QEBAPYCACHeAQEA9wIAId8BAQD2AgAh4AEBAPYCACHhAQEA9gIAIeIBAgCIAwAh4wFAAPwCACHkAQEA9gIAIeUBAQD2AgAh5wEBAPcCACHoAYAAAAABAgAAABEAIBgAAPABACACAAAAEQAgGAAA8AEAIAEAAAALACADAAAAEwAgHwAA6AEAICAAAO4BACABAAAAEwAgAQAAABEAIAgIAACDAwAgJQAAhAMAICYAAIcDACAnAACGAwAgKAAAhQMAINsBAADwAgAg3gEAAPACACDnAQAA8AIAIBi7AQAAqQIAMLwBAAD4AQAQvQEAAKkCADC-AQEAkgIAIb8BAQCSAgAhwQEBAJICACHCAQEAkgIAIcQBEACUAgAhxgEAAKsC5wEizgFAAJgCACHPAUAAmAIAIdsBAQCTAgAh3AEBAJICACHdAQEAkgIAId4BAQCTAgAh3wEBAJICACHgAQEAkgIAIeEBAQCSAgAh4gECAKoCACHjAUAAmAIAIeQBAQCSAgAh5QEBAJICACHnAQEAkwIAIegBAACsAgAgAwAAABEAIAEAAPcBADAkAAD4AQAgAwAAABEAIAEAABIAMAIAABMAIAEAAAAcACABAAAAHAAgAwAAABYAIAEAABsAMAIAABwAIAMAAAAWACABAAAbADACAAAcACADAAAAFgAgAQAAGwAwAgAAHAAgEwYAAIIDACAKAACBAwAgDAAAgAMAIL4BAQAAAAG_AQEAAAABwAEBAAAAAcEBAQAAAAHCAQEAAAABwwEBAAAAAcQBEAAAAAHGAQAAAMYBAscBAQAAAAHIAQEAAAAByQFAAAAAAcsBAAAAywECzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAQEYAACAAgAgEL4BAQAAAAG_AQEAAAABwAEBAAAAAcEBAQAAAAHCAQEAAAABwwEBAAAAAcQBEAAAAAHGAQAAAMYBAscBAQAAAAHIAQEAAAAByQFAAAAAAcsBAAAAywECzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAQEYAACCAgAwARgAAIICADATBgAA_wIAIAoAAP4CACAMAAD9AgAgvgEBAPYCACG_AQEA9gIAIcABAQD2AgAhwQEBAPYCACHCAQEA9gIAIcMBAQD3AgAhxAEQAPgCACHGAQAA-QLGASLHAQEA9wIAIcgBAQD2AgAhyQFAAPoCACHLAQAA-wLLASLMAUAA-gIAIc0BQAD6AgAhzgFAAPwCACHPAUAA_AIAIQIAAAAcACAYAACFAgAgEL4BAQD2AgAhvwEBAPYCACHAAQEA9gIAIcEBAQD2AgAhwgEBAPYCACHDAQEA9wIAIcQBEAD4AgAhxgEAAPkCxgEixwEBAPcCACHIAQEA9gIAIckBQAD6AgAhywEAAPsCywEizAFAAPoCACHNAUAA-gIAIc4BQAD8AgAhzwFAAPwCACECAAAAFgAgGAAAhwIAIAIAAAAWACAYAACHAgAgAwAAABwAIB8AAIACACAgAACFAgAgAQAAABwAIAEAAAAWACAKCAAA8QIAICUAAPICACAmAAD1AgAgJwAA9AIAICgAAPMCACDDAQAA8AIAIMcBAADwAgAgyQEAAPACACDMAQAA8AIAIM0BAADwAgAgE7sBAACRAgAwvAEAAI4CABC9AQAAkQIAML4BAQCSAgAhvwEBAJICACHAAQEAkgIAIcEBAQCSAgAhwgEBAJICACHDAQEAkwIAIcQBEACUAgAhxgEAAJUCxgEixwEBAJMCACHIAQEAkgIAIckBQACWAgAhywEAAJcCywEizAFAAJYCACHNAUAAlgIAIc4BQACYAgAhzwFAAJgCACEDAAAAFgAgAQAAjQIAMCQAAI4CACADAAAAFgAgAQAAGwAwAgAAHAAgE7sBAACRAgAwvAEAAI4CABC9AQAAkQIAML4BAQCSAgAhvwEBAJICACHAAQEAkgIAIcEBAQCSAgAhwgEBAJICACHDAQEAkwIAIcQBEACUAgAhxgEAAJUCxgEixwEBAJMCACHIAQEAkgIAIckBQACWAgAhywEAAJcCywEizAFAAJYCACHNAUAAlgIAIc4BQACYAgAhzwFAAJgCACEOCAAAmgIAICcAAKgCACAoAACoAgAg0AEBAAAAAdEBAQAAAATSAQEAAAAE0wEBAAAAAdQBAQAAAAHVAQEAAAAB1gEBAAAAAdcBAQCnAgAh2AEBAAAAAdkBAQAAAAHaAQEAAAABDggAAJ8CACAnAACmAgAgKAAApgIAINABAQAAAAHRAQEAAAAF0gEBAAAABdMBAQAAAAHUAQEAAAAB1QEBAAAAAdYBAQAAAAHXAQEApQIAIdgBAQAAAAHZAQEAAAAB2gEBAAAAAQ0IAACaAgAgJQAApAIAICYAAKQCACAnAACkAgAgKAAApAIAINABEAAAAAHRARAAAAAE0gEQAAAABNMBEAAAAAHUARAAAAAB1QEQAAAAAdYBEAAAAAHXARAAowIAIQcIAACaAgAgJwAAogIAICgAAKICACDQAQAAAMYBAtEBAAAAxgEI0gEAAADGAQjXAQAAoQLGASILCAAAnwIAICcAAKACACAoAACgAgAg0AFAAAAAAdEBQAAAAAXSAUAAAAAF0wFAAAAAAdQBQAAAAAHVAUAAAAAB1gFAAAAAAdcBQACeAgAhBwgAAJoCACAnAACdAgAgKAAAnQIAINABAAAAywEC0QEAAADLAQjSAQAAAMsBCNcBAACcAssBIgsIAACaAgAgJwAAmwIAICgAAJsCACDQAUAAAAAB0QFAAAAABNIBQAAAAATTAUAAAAAB1AFAAAAAAdUBQAAAAAHWAUAAAAAB1wFAAJkCACELCAAAmgIAICcAAJsCACAoAACbAgAg0AFAAAAAAdEBQAAAAATSAUAAAAAE0wFAAAAAAdQBQAAAAAHVAUAAAAAB1gFAAAAAAdcBQACZAgAhCNABAgAAAAHRAQIAAAAE0gECAAAABNMBAgAAAAHUAQIAAAAB1QECAAAAAdYBAgAAAAHXAQIAmgIAIQjQAUAAAAAB0QFAAAAABNIBQAAAAATTAUAAAAAB1AFAAAAAAdUBQAAAAAHWAUAAAAAB1wFAAJsCACEHCAAAmgIAICcAAJ0CACAoAACdAgAg0AEAAADLAQLRAQAAAMsBCNIBAAAAywEI1wEAAJwCywEiBNABAAAAywEC0QEAAADLAQjSAQAAAMsBCNcBAACdAssBIgsIAACfAgAgJwAAoAIAICgAAKACACDQAUAAAAAB0QFAAAAABdIBQAAAAAXTAUAAAAAB1AFAAAAAAdUBQAAAAAHWAUAAAAAB1wFAAJ4CACEI0AECAAAAAdEBAgAAAAXSAQIAAAAF0wECAAAAAdQBAgAAAAHVAQIAAAAB1gECAAAAAdcBAgCfAgAhCNABQAAAAAHRAUAAAAAF0gFAAAAABdMBQAAAAAHUAUAAAAAB1QFAAAAAAdYBQAAAAAHXAUAAoAIAIQcIAACaAgAgJwAAogIAICgAAKICACDQAQAAAMYBAtEBAAAAxgEI0gEAAADGAQjXAQAAoQLGASIE0AEAAADGAQLRAQAAAMYBCNIBAAAAxgEI1wEAAKICxgEiDQgAAJoCACAlAACkAgAgJgAApAIAICcAAKQCACAoAACkAgAg0AEQAAAAAdEBEAAAAATSARAAAAAE0wEQAAAAAdQBEAAAAAHVARAAAAAB1gEQAAAAAdcBEACjAgAhCNABEAAAAAHRARAAAAAE0gEQAAAABNMBEAAAAAHUARAAAAAB1QEQAAAAAdYBEAAAAAHXARAApAIAIQ4IAACfAgAgJwAApgIAICgAAKYCACDQAQEAAAAB0QEBAAAABdIBAQAAAAXTAQEAAAAB1AEBAAAAAdUBAQAAAAHWAQEAAAAB1wEBAKUCACHYAQEAAAAB2QEBAAAAAdoBAQAAAAEL0AEBAAAAAdEBAQAAAAXSAQEAAAAF0wEBAAAAAdQBAQAAAAHVAQEAAAAB1gEBAAAAAdcBAQCmAgAh2AEBAAAAAdkBAQAAAAHaAQEAAAABDggAAJoCACAnAACoAgAgKAAAqAIAINABAQAAAAHRAQEAAAAE0gEBAAAABNMBAQAAAAHUAQEAAAAB1QEBAAAAAdYBAQAAAAHXAQEApwIAIdgBAQAAAAHZAQEAAAAB2gEBAAAAAQvQAQEAAAAB0QEBAAAABNIBAQAAAATTAQEAAAAB1AEBAAAAAdUBAQAAAAHWAQEAAAAB1wEBAKgCACHYAQEAAAAB2QEBAAAAAdoBAQAAAAEYuwEAAKkCADC8AQAA-AEAEL0BAACpAgAwvgEBAJICACG_AQEAkgIAIcEBAQCSAgAhwgEBAJICACHEARAAlAIAIcYBAACrAucBIs4BQACYAgAhzwFAAJgCACHbAQEAkwIAIdwBAQCSAgAh3QEBAJICACHeAQEAkwIAId8BAQCSAgAh4AEBAJICACHhAQEAkgIAIeIBAgCqAgAh4wFAAJgCACHkAQEAkgIAIeUBAQCSAgAh5wEBAJMCACHoAQAArAIAIA0IAACaAgAgJQAAsQIAICYAAJoCACAnAACaAgAgKAAAmgIAINABAgAAAAHRAQIAAAAE0gECAAAABNMBAgAAAAHUAQIAAAAB1QECAAAAAdYBAgAAAAHXAQIAsAIAIQcIAACaAgAgJwAArwIAICgAAK8CACDQAQAAAOcBAtEBAAAA5wEI0gEAAADnAQjXAQAArgLnASIPCAAAmgIAICcAAK0CACAoAACtAgAg0AGAAAAAAdMBgAAAAAHUAYAAAAAB1QGAAAAAAdYBgAAAAAHXAYAAAAAB6QEBAAAAAeoBAQAAAAHrAQEAAAAB7AGAAAAAAe0BgAAAAAHuAYAAAAABDNABgAAAAAHTAYAAAAAB1AGAAAAAAdUBgAAAAAHWAYAAAAAB1wGAAAAAAekBAQAAAAHqAQEAAAAB6wEBAAAAAewBgAAAAAHtAYAAAAAB7gGAAAAAAQcIAACaAgAgJwAArwIAICgAAK8CACDQAQAAAOcBAtEBAAAA5wEI0gEAAADnAQjXAQAArgLnASIE0AEAAADnAQLRAQAAAOcBCNIBAAAA5wEI1wEAAK8C5wEiDQgAAJoCACAlAACxAgAgJgAAmgIAICcAAJoCACAoAACaAgAg0AECAAAAAdEBAgAAAATSAQIAAAAE0wECAAAAAdQBAgAAAAHVAQIAAAAB1gECAAAAAdcBAgCwAgAhCNABCAAAAAHRAQgAAAAE0gEIAAAABNMBCAAAAAHUAQgAAAAB1QEIAAAAAdYBCAAAAAHXAQgAsQIAIRG7AQAAsgIAMLwBAADgAQAQvQEAALICADC-AQEAkgIAIcIBAQCSAgAhxgEAALQC9wEizgFAAJgCACHPAUAAmAIAIdwBAQCSAgAh4gECAKoCACHvAQEAkgIAIfABAQCSAgAh8QEBAJICACHyARAAlAIAIfMBAQCTAgAh9AEAALMCACD1AQAAswIAIATQAQEAAAAF9wEBAAAAAfgBAQAAAAT5AQEAAAAEBwgAAJoCACAnAAC2AgAgKAAAtgIAINABAAAA9wEC0QEAAAD3AQjSAQAAAPcBCNcBAAC1AvcBIgcIAACaAgAgJwAAtgIAICgAALYCACDQAQAAAPcBAtEBAAAA9wEI0gEAAAD3AQjXAQAAtQL3ASIE0AEAAAD3AQLRAQAAAPcBCNIBAAAA9wEI1wEAALYC9wEiDLsBAAC3AgAwvAEAAMoBABC9AQAAtwIAML4BAQCSAgAhzgFAAJgCACHPAUAAmAIAIfABAQCSAgAh8QEBAJMCACHzAQEAkwIAIfoBAQCSAgAh-wEBAJICACH8ASAAuAIAIQUIAACaAgAgJwAAugIAICgAALoCACDQASAAAAAB1wEgALkCACEFCAAAmgIAICcAALoCACAoAAC6AgAg0AEgAAAAAdcBIAC5AgAhAtABIAAAAAHXASAAugIAIQ0HAADAAgAguwEAALsCADC8AQAAtwEAEL0BAAC7AgAwvgEBALwCACHOAUAAvwIAIc8BQAC_AgAh8AEBALwCACHxAQEAvQIAIfMBAQC9AgAh-gEBALwCACH7AQEAvAIAIfwBIAC-AgAhC9ABAQAAAAHRAQEAAAAE0gEBAAAABNMBAQAAAAHUAQEAAAAB1QEBAAAAAdYBAQAAAAHXAQEAqAIAIdgBAQAAAAHZAQEAAAAB2gEBAAAAAQvQAQEAAAAB0QEBAAAABdIBAQAAAAXTAQEAAAAB1AEBAAAAAdUBAQAAAAHWAQEAAAAB1wEBAKYCACHYAQEAAAAB2QEBAAAAAdoBAQAAAAEC0AEgAAAAAdcBIAC6AgAhCNABQAAAAAHRAUAAAAAE0gFAAAAABNMBQAAAAAHUAUAAAAAB1QFAAAAAAdYBQAAAAAHXAUAAmwIAIQP9AQAACwAg_gEAAAsAIP8BAAALACAKuwEAAMECADC8AQAAsQEAEL0BAADBAgAwvgEBAJICACHOAUAAmAIAIc8BQACYAgAhgAIBAJICACGBAgEAkgIAIYMCAADCAoMCIoQCQACYAgAhBwgAAJoCACAnAADEAgAgKAAAxAIAINABAAAAgwIC0QEAAACDAgjSAQAAAIMCCNcBAADDAoMCIgcIAACaAgAgJwAAxAIAICgAAMQCACDQAQAAAIMCAtEBAAAAgwII0gEAAACDAgjXAQAAwwKDAiIE0AEAAACDAgLRAQAAAIMCCNIBAAAAgwII1wEAAMQCgwIiCrsBAADFAgAwvAEAAJ4BABC9AQAAxQIAML4BAQC8AgAhzgFAAL8CACHPAUAAvwIAIYACAQC8AgAhgQIBALwCACGDAgAAxgKDAiKEAkAAvwIAIQTQAQAAAIMCAtEBAAAAgwII0gEAAACDAgjXAQAAxAKDAiIKuwEAAMcCADC8AQAAmAEAEL0BAADHAgAwvgEBAJICACHOAUAAmAIAIYQCQACWAgAhhQIBAJICACGGAgEAkgIAIYcCAQCTAgAhiAIBAJMCACEKuwEAAMgCADC8AQAAhQEAEL0BAADIAgAwvgEBALwCACHOAUAAvwIAIYQCQADJAgAhhQIBALwCACGGAgEAvAIAIYcCAQC9AgAhiAIBAL0CACEI0AFAAAAAAdEBQAAAAAXSAUAAAAAF0wFAAAAAAdQBQAAAAAHVAUAAAAAB1gFAAAAAAdcBQACgAgAhCbsBAADKAgAwvAEAAH8AEL0BAADKAgAwvgEBAJICACHOAUAAmAIAIc8BQACYAgAhhAJAAJgCACGJAgEAkgIAIYoCAQCSAgAhCbsBAADLAgAwvAEAAGwAEL0BAADLAgAwvgEBALwCACHOAUAAvwIAIc8BQAC_AgAhhAJAAL8CACGJAgEAvAIAIYoCAQC8AgAhELsBAADMAgAwvAEAAGYAEL0BAADMAgAwvgEBAJICACHCAQEAkgIAIc4BQACYAgAhzwFAAJgCACGLAgEAkgIAIYwCAQCSAgAhjQIBAJMCACGOAgEAkwIAIY8CAQCTAgAhkAJAAJYCACGRAkAAlgIAIZICAQCTAgAhkwIBAJMCACEMuwEAAM0CADC8AQAAUAAQvQEAAM0CADC-AQEAkgIAIc4BQACYAgAhzwFAAJgCACGEAkAAmAIAIYwCAQCSAgAhlAIBAJICACGVAgEAkwIAIZYCAQCTAgAhlwIBAJMCACEcuwEAAM4CADC8AQAAOgAQvQEAAM4CADC-AQEAkgIAIc4BQACYAgAhzwFAAJgCACHkAQEAkgIAIfMBAQCTAgAh-gEBAJICACGYAgEAkgIAIZkCIAC4AgAhmgIBAJICACGbAgEAkgIAIZwCIAC4AgAhnQIBAJMCACGeAkAAlgIAIaACAADPAqACIqECIAC4AgAhogIBAJMCACGjAgEAkwIAIaQCQACWAgAhpQIBAJMCACGmAgEAkwIAIacCCADQAgAhqAICAKoCACGpAgIA0QIAIaoCIAC4AgAhqwIgALgCACEHCAAAmgIAICcAANYCACAoAADWAgAg0AEAAACgAgLRAQAAAKACCNIBAAAAoAII1wEAANUCoAIiDQgAAJ8CACAlAADTAgAgJgAA0wIAICcAANMCACAoAADTAgAg0AEIAAAAAdEBCAAAAAXSAQgAAAAF0wEIAAAAAdQBCAAAAAHVAQgAAAAB1gEIAAAAAdcBCADUAgAhDQgAAJ8CACAlAADTAgAgJgAAnwIAICcAAJ8CACAoAACfAgAg0AECAAAAAdEBAgAAAAXSAQIAAAAF0wECAAAAAdQBAgAAAAHVAQIAAAAB1gECAAAAAdcBAgDSAgAhDQgAAJ8CACAlAADTAgAgJgAAnwIAICcAAJ8CACAoAACfAgAg0AECAAAAAdEBAgAAAAXSAQIAAAAF0wECAAAAAdQBAgAAAAHVAQIAAAAB1gECAAAAAdcBAgDSAgAhCNABCAAAAAHRAQgAAAAF0gEIAAAABdMBCAAAAAHUAQgAAAAB1QEIAAAAAdYBCAAAAAHXAQgA0wIAIQ0IAACfAgAgJQAA0wIAICYAANMCACAnAADTAgAgKAAA0wIAINABCAAAAAHRAQgAAAAF0gEIAAAABdMBCAAAAAHUAQgAAAAB1QEIAAAAAdYBCAAAAAHXAQgA1AIAIQcIAACaAgAgJwAA1gIAICgAANYCACDQAQAAAKACAtEBAAAAoAII0gEAAACgAgjXAQAA1QKgAiIE0AEAAACgAgLRAQAAAKACCNIBAAAAoAII1wEAANYCoAIiIwQAANwCACAFAADdAgAgBwAAwAIAIA8AAN4CACAQAADeAgAgEQAA3wIAIBIAAN8CACC7AQAA1wIAMLwBAAAnABC9AQAA1wIAML4BAQC8AgAhzgFAAL8CACHPAUAAvwIAIeQBAQC8AgAh8wEBAL0CACH6AQEAvAIAIZgCAQC8AgAhmQIgAL4CACGaAgEAvAIAIZsCAQC8AgAhnAIgAL4CACGdAgEAvQIAIZ4CQADJAgAhoAIAANgCoAIioQIgAL4CACGiAgEAvQIAIaMCAQC9AgAhpAJAAMkCACGlAgEAvQIAIaYCAQC9AgAhpwIIANkCACGoAgIA2gIAIakCAgDbAgAhqgIgAL4CACGrAiAAvgIAIQTQAQAAAKACAtEBAAAAoAII0gEAAACgAgjXAQAA1gKgAiII0AEIAAAAAdEBCAAAAAXSAQgAAAAF0wEIAAAAAdQBCAAAAAHVAQgAAAAB1gEIAAAAAdcBCADTAgAhCNABAgAAAAHRAQIAAAAE0gECAAAABNMBAgAAAAHUAQIAAAAB1QECAAAAAdYBAgAAAAHXAQIAmgIAIQjQAQIAAAAB0QECAAAABdIBAgAAAAXTAQIAAAAB1AECAAAAAdUBAgAAAAHWAQIAAAAB1wECAJ8CACED_QEAAAMAIP4BAAADACD_AQAAAwAgA_0BAAAHACD-AQAABwAg_wEAAAcAIAP9AQAAEQAg_gEAABEAIP8BAAARACAD_QEAABYAIP4BAAAWACD_AQAAFgAgFgYAAOUCACAKAADlAgAgDAAA5AIAILsBAADgAgAwvAEAABYAEL0BAADgAgAwvgEBALwCACG_AQEAvAIAIcABAQC8AgAhwQEBALwCACHCAQEAvAIAIcMBAQC9AgAhxAEQAOECACHGAQAA4gLGASLHAQEAvQIAIcgBAQC8AgAhyQFAAMkCACHLAQAA4wLLASLMAUAAyQIAIc0BQADJAgAhzgFAAL8CACHPAUAAvwIAIQjQARAAAAAB0QEQAAAABNIBEAAAAATTARAAAAAB1AEQAAAAAdUBEAAAAAHWARAAAAAB1wEQAKQCACEE0AEAAADGAQLRAQAAAMYBCNIBAAAAxgEI1wEAAKICxgEiBNABAAAAywEC0QEAAADLAQjSAQAAAMsBCNcBAACdAssBIh4GAADlAgAgCgAA5QIAIAsAAOkCACANAADqAgAguwEAAOYCADC8AQAAEQAQvQEAAOYCADC-AQEAvAIAIb8BAQC8AgAhwQEBALwCACHCAQEAvAIAIcQBEADhAgAhxgEAAOcC5wEizgFAAL8CACHPAUAAvwIAIdsBAQC9AgAh3AEBALwCACHdAQEAvAIAId4BAQC9AgAh3wEBALwCACHgAQEAvAIAIeEBAQC8AgAh4gECANoCACHjAUAAvwIAIeQBAQC8AgAh5QEBALwCACHnAQEAvQIAIegBAADoAgAgrAIAABEAIK0CAAARACAlBAAA3AIAIAUAAN0CACAHAADAAgAgDwAA3gIAIBAAAN4CACARAADfAgAgEgAA3wIAILsBAADXAgAwvAEAACcAEL0BAADXAgAwvgEBALwCACHOAUAAvwIAIc8BQAC_AgAh5AEBALwCACHzAQEAvQIAIfoBAQC8AgAhmAIBALwCACGZAiAAvgIAIZoCAQC8AgAhmwIBALwCACGcAiAAvgIAIZ0CAQC9AgAhngJAAMkCACGgAgAA2AKgAiKhAiAAvgIAIaICAQC9AgAhowIBAL0CACGkAkAAyQIAIaUCAQC9AgAhpgIBAL0CACGnAggA2QIAIagCAgDaAgAhqQICANsCACGqAiAAvgIAIasCIAC-AgAhrAIAACcAIK0CAAAnACAcBgAA5QIAIAoAAOUCACALAADpAgAgDQAA6gIAILsBAADmAgAwvAEAABEAEL0BAADmAgAwvgEBALwCACG_AQEAvAIAIcEBAQC8AgAhwgEBALwCACHEARAA4QIAIcYBAADnAucBIs4BQAC_AgAhzwFAAL8CACHbAQEAvQIAIdwBAQC8AgAh3QEBALwCACHeAQEAvQIAId8BAQC8AgAh4AEBALwCACHhAQEAvAIAIeIBAgDaAgAh4wFAAL8CACHkAQEAvAIAIeUBAQC8AgAh5wEBAL0CACHoAQAA6AIAIATQAQAAAOcBAtEBAAAA5wEI0gEAAADnAQjXAQAArwLnASIM0AGAAAAAAdMBgAAAAAHUAYAAAAAB1QGAAAAAAdYBgAAAAAHXAYAAAAAB6QEBAAAAAeoBAQAAAAHrAQEAAAAB7AGAAAAAAe0BgAAAAAHuAYAAAAABFgYAAOUCACAJAADtAgAgDgAA3gIAILsBAADrAgAwvAEAAAsAEL0BAADrAgAwvgEBALwCACHCAQEAvAIAIcYBAADsAvcBIs4BQAC_AgAhzwFAAL8CACHcAQEAvAIAIeIBAgDaAgAh7wEBALwCACHwAQEAvAIAIfEBAQC8AgAh8gEQAOECACHzAQEAvQIAIfQBAACzAgAg9QEAALMCACCsAgAACwAgrQIAAAsAIBgGAADlAgAgCgAA5QIAIAwAAOQCACC7AQAA4AIAMLwBAAAWABC9AQAA4AIAML4BAQC8AgAhvwEBALwCACHAAQEAvAIAIcEBAQC8AgAhwgEBALwCACHDAQEAvQIAIcQBEADhAgAhxgEAAOICxgEixwEBAL0CACHIAQEAvAIAIckBQADJAgAhywEAAOMCywEizAFAAMkCACHNAUAAyQIAIc4BQAC_AgAhzwFAAL8CACGsAgAAFgAgrQIAABYAIBQGAADlAgAgCQAA7QIAIA4AAN4CACC7AQAA6wIAMLwBAAALABC9AQAA6wIAML4BAQC8AgAhwgEBALwCACHGAQAA7AL3ASLOAUAAvwIAIc8BQAC_AgAh3AEBALwCACHiAQIA2gIAIe8BAQC8AgAh8AEBALwCACHxAQEAvAIAIfIBEADhAgAh8wEBAL0CACH0AQAAswIAIPUBAACzAgAgBNABAAAA9wEC0QEAAAD3AQjSAQAAAPcBCNcBAAC2AvcBIg8HAADAAgAguwEAALsCADC8AQAAtwEAEL0BAAC7AgAwvgEBALwCACHOAUAAvwIAIc8BQAC_AgAh8AEBALwCACHxAQEAvQIAIfMBAQC9AgAh-gEBALwCACH7AQEAvAIAIfwBIAC-AgAhrAIAALcBACCtAgAAtwEAIBEDAADlAgAguwEAAO4CADC8AQAABwAQvQEAAO4CADC-AQEAvAIAIcIBAQC8AgAhzgFAAL8CACHPAUAAvwIAIYsCAQC8AgAhjAIBALwCACGNAgEAvQIAIY4CAQC9AgAhjwIBAL0CACGQAkAAyQIAIZECQADJAgAhkgIBAL0CACGTAgEAvQIAIQ0DAADlAgAguwEAAO8CADC8AQAAAwAQvQEAAO8CADC-AQEAvAIAIc4BQAC_AgAhzwFAAL8CACGEAkAAvwIAIYwCAQC8AgAhlAIBALwCACGVAgEAvQIAIZYCAQC9AgAhlwIBAL0CACEAAAAAAAABtAIBAAAAAQG0AgEAAAABBbQCEAAAAAG3AhAAAAABuAIQAAAAAbkCEAAAAAG6AhAAAAABAbQCAAAAxgECAbQCQAAAAAEBtAIAAADLAQIBtAJAAAAAAQUfAADxBAAgIAAA-gQAIK4CAADyBAAgrwIAAPkEACCyAgAAEwAgBR8AAO8EACAgAAD3BAAgrgIAAPAEACCvAgAA9gQAILICAAABACAFHwAA7QQAICAAAPQEACCuAgAA7gQAIK8CAADzBAAgsgIAAAEAIAMfAADxBAAgrgIAAPIEACCyAgAAEwAgAx8AAO8EACCuAgAA8AQAILICAAABACADHwAA7QQAIK4CAADuBAAgsgIAAAEAIAAAAAAABbQCAgAAAAG3AgIAAAABuAICAAAAAbkCAgAAAAG6AgIAAAABAbQCAAAA5wECBR8AAOIEACAgAADrBAAgrgIAAOMEACCvAgAA6gQAILICAAABACAFHwAA4AQAICAAAOgEACCuAgAA4QQAIK8CAADnBAAgsgIAAAEAIAcfAADeBAAgIAAA5QQAIK4CAADfBAAgrwIAAOQEACCwAgAACwAgsQIAAAsAILICAAANACAHHwAAjgMAICAAAJEDACCuAgAAjwMAIK8CAACQAwAgsAIAABYAILECAAAWACCyAgAAHAAgEQYAAIIDACAKAACBAwAgvgEBAAAAAb8BAQAAAAHBAQEAAAABwgEBAAAAAcMBAQAAAAHEARAAAAABxgEAAADGAQLHAQEAAAAByAEBAAAAAckBQAAAAAHLAQAAAMsBAswBQAAAAAHNAUAAAAABzgFAAAAAAc8BQAAAAAECAAAAHAAgHwAAjgMAIAMAAAAWACAfAACOAwAgIAAAkgMAIBMAAAAWACAGAAD_AgAgCgAA_gIAIBgAAJIDACC-AQEA9gIAIb8BAQD2AgAhwQEBAPYCACHCAQEA9gIAIcMBAQD3AgAhxAEQAPgCACHGAQAA-QLGASLHAQEA9wIAIcgBAQD2AgAhyQFAAPoCACHLAQAA-wLLASLMAUAA-gIAIc0BQAD6AgAhzgFAAPwCACHPAUAA_AIAIREGAAD_AgAgCgAA_gIAIL4BAQD2AgAhvwEBAPYCACHBAQEA9gIAIcIBAQD2AgAhwwEBAPcCACHEARAA-AIAIcYBAAD5AsYBIscBAQD3AgAhyAEBAPYCACHJAUAA-gIAIcsBAAD7AssBIswBQAD6AgAhzQFAAPoCACHOAUAA_AIAIc8BQAD8AgAhAx8AAOIEACCuAgAA4wQAILICAAABACADHwAA4AQAIK4CAADhBAAgsgIAAAEAIAMfAADeBAAgrgIAAN8EACCyAgAADQAgAx8AAI4DACCuAgAAjwMAILICAAAcACAAAAAAAAK0AgEAAAAEuwIBAAAABQK0AgEAAAAEuwIBAAAABQG0AgAAAPcBAgUfAADVBAAgIAAA3AQAIK4CAADWBAAgrwIAANsEACCyAgAAAQAgBR8AANMEACAgAADZBAAgrgIAANQEACCvAgAA2AQAILICAAC0AQAgCx8AAKIDADAgAACnAwAwrgIAAKMDADCvAgAApAMAMLACAACmAwAwsQIAAKYDADCyAgAApgMAMLMCAAClAwAgtAIAAKYDADC1AgAAqAMAMLYCAACpAwAwFwYAAJQDACAKAACTAwAgDQAAlgMAIL4BAQAAAAG_AQEAAAABwQEBAAAAAcIBAQAAAAHEARAAAAABxgEAAADnAQLOAUAAAAABzwFAAAAAAdwBAQAAAAHdAQEAAAAB3gEBAAAAAd8BAQAAAAHgAQEAAAAB4QEBAAAAAeIBAgAAAAHjAUAAAAAB5AEBAAAAAeUBAQAAAAHnAQEAAAAB6AGAAAAAAQIAAAATACAfAACtAwAgAwAAABMAIB8AAK0DACAgAACsAwAgARgAANcEADAcBgAA5QIAIAoAAOUCACALAADpAgAgDQAA6gIAILsBAADmAgAwvAEAABEAEL0BAADmAgAwvgEBAAAAAb8BAQAAAAHBAQEAvAIAIcIBAQC8AgAhxAEQAOECACHGAQAA5wLnASLOAUAAvwIAIc8BQAC_AgAh2wEBAL0CACHcAQEAvAIAId0BAQC8AgAh3gEBAL0CACHfAQEAvAIAIeABAQC8AgAh4QEBALwCACHiAQIA2gIAIeMBQAC_AgAh5AEBALwCACHlAQEAvAIAIecBAQC9AgAh6AEAAOgCACACAAAAEwAgGAAArAMAIAIAAACqAwAgGAAAqwMAIBi7AQAAqQMAMLwBAACqAwAQvQEAAKkDADC-AQEAvAIAIb8BAQC8AgAhwQEBALwCACHCAQEAvAIAIcQBEADhAgAhxgEAAOcC5wEizgFAAL8CACHPAUAAvwIAIdsBAQC9AgAh3AEBALwCACHdAQEAvAIAId4BAQC9AgAh3wEBALwCACHgAQEAvAIAIeEBAQC8AgAh4gECANoCACHjAUAAvwIAIeQBAQC8AgAh5QEBALwCACHnAQEAvQIAIegBAADoAgAgGLsBAACpAwAwvAEAAKoDABC9AQAAqQMAML4BAQC8AgAhvwEBALwCACHBAQEAvAIAIcIBAQC8AgAhxAEQAOECACHGAQAA5wLnASLOAUAAvwIAIc8BQAC_AgAh2wEBAL0CACHcAQEAvAIAId0BAQC8AgAh3gEBAL0CACHfAQEAvAIAIeABAQC8AgAh4QEBALwCACHiAQIA2gIAIeMBQAC_AgAh5AEBALwCACHlAQEAvAIAIecBAQC9AgAh6AEAAOgCACAUvgEBAPYCACG_AQEA9gIAIcEBAQD2AgAhwgEBAPYCACHEARAA-AIAIcYBAACJA-cBIs4BQAD8AgAhzwFAAPwCACHcAQEA9gIAId0BAQD2AgAh3gEBAPcCACHfAQEA9gIAIeABAQD2AgAh4QEBAPYCACHiAQIAiAMAIeMBQAD8AgAh5AEBAPYCACHlAQEA9gIAIecBAQD3AgAh6AGAAAAAARcGAACLAwAgCgAAigMAIA0AAI0DACC-AQEA9gIAIb8BAQD2AgAhwQEBAPYCACHCAQEA9gIAIcQBEAD4AgAhxgEAAIkD5wEizgFAAPwCACHPAUAA_AIAIdwBAQD2AgAh3QEBAPYCACHeAQEA9wIAId8BAQD2AgAh4AEBAPYCACHhAQEA9gIAIeIBAgCIAwAh4wFAAPwCACHkAQEA9gIAIeUBAQD2AgAh5wEBAPcCACHoAYAAAAABFwYAAJQDACAKAACTAwAgDQAAlgMAIL4BAQAAAAG_AQEAAAABwQEBAAAAAcIBAQAAAAHEARAAAAABxgEAAADnAQLOAUAAAAABzwFAAAAAAdwBAQAAAAHdAQEAAAAB3gEBAAAAAd8BAQAAAAHgAQEAAAAB4QEBAAAAAeIBAgAAAAHjAUAAAAAB5AEBAAAAAeUBAQAAAAHnAQEAAAAB6AGAAAAAAQG0AgEAAAAEAbQCAQAAAAQDHwAA1QQAIK4CAADWBAAgsgIAAAEAIAMfAADTBAAgrgIAANQEACCyAgAAtAEAIAQfAACiAwAwrgIAAKMDADCyAgAApgMAMLMCAAClAwAgAAAAAbQCIAAAAAELHwAAuAMAMCAAAL0DADCuAgAAuQMAMK8CAAC6AwAwsAIAALwDADCxAgAAvAMAMLICAAC8AwAwswIAALsDACC0AgAAvAMAMLUCAAC-AwAwtgIAAL8DADAPBgAAsAMAIA4AALIDACC-AQEAAAABwgEBAAAAAcYBAAAA9wECzgFAAAAAAc8BQAAAAAHiAQIAAAAB7wEBAAAAAfABAQAAAAHxAQEAAAAB8gEQAAAAAfMBAQAAAAH0AQAArgMAIPUBAACvAwAgAgAAAA0AIB8AAMMDACADAAAADQAgHwAAwwMAICAAAMIDACABGAAA0gQAMBQGAADlAgAgCQAA7QIAIA4AAN4CACC7AQAA6wIAMLwBAAALABC9AQAA6wIAML4BAQAAAAHCAQEAvAIAIcYBAADsAvcBIs4BQAC_AgAhzwFAAL8CACHcAQEAvAIAIeIBAgDaAgAh7wEBALwCACHwAQEAAAAB8QEBALwCACHyARAA4QIAIfMBAQC9AgAh9AEAALMCACD1AQAAswIAIAIAAAANACAYAADCAwAgAgAAAMADACAYAADBAwAgEbsBAAC_AwAwvAEAAMADABC9AQAAvwMAML4BAQC8AgAhwgEBALwCACHGAQAA7AL3ASLOAUAAvwIAIc8BQAC_AgAh3AEBALwCACHiAQIA2gIAIe8BAQC8AgAh8AEBALwCACHxAQEAvAIAIfIBEADhAgAh8wEBAL0CACH0AQAAswIAIPUBAACzAgAgEbsBAAC_AwAwvAEAAMADABC9AQAAvwMAML4BAQC8AgAhwgEBALwCACHGAQAA7AL3ASLOAUAAvwIAIc8BQAC_AgAh3AEBALwCACHiAQIA2gIAIe8BAQC8AgAh8AEBALwCACHxAQEAvAIAIfIBEADhAgAh8wEBAL0CACH0AQAAswIAIPUBAACzAgAgDb4BAQD2AgAhwgEBAPYCACHGAQAAngP3ASLOAUAA_AIAIc8BQAD8AgAh4gECAIgDACHvAQEA9gIAIfABAQD2AgAh8QEBAPYCACHyARAA-AIAIfMBAQD3AgAh9AEAAJwDACD1AQAAnQMAIA8GAACfAwAgDgAAoQMAIL4BAQD2AgAhwgEBAPYCACHGAQAAngP3ASLOAUAA_AIAIc8BQAD8AgAh4gECAIgDACHvAQEA9gIAIfABAQD2AgAh8QEBAPYCACHyARAA-AIAIfMBAQD3AgAh9AEAAJwDACD1AQAAnQMAIA8GAACwAwAgDgAAsgMAIL4BAQAAAAHCAQEAAAABxgEAAAD3AQLOAUAAAAABzwFAAAAAAeIBAgAAAAHvAQEAAAAB8AEBAAAAAfEBAQAAAAHyARAAAAAB8wEBAAAAAfQBAACuAwAg9QEAAK8DACAEHwAAuAMAMK4CAAC5AwAwsgIAALwDADCzAgAAuwMAIAAAAAABtAIAAACDAgIAAAAAAAAAAAAFHwAAzQQAICAAANAEACCuAgAAzgQAIK8CAADPBAAgsgIAAAEAIAMfAADNBAAgrgIAAM4EACCyAgAAAQAgAAAABR8AAMgEACAgAADLBAAgrgIAAMkEACCvAgAAygQAILICAAABACADHwAAyAQAIK4CAADJBAAgsgIAAAEAIAAAAAAAAbQCAAAAoAICBbQCCAAAAAG3AggAAAABuAIIAAAAAbkCCAAAAAG6AggAAAABBbQCAgAAAAG3AgIAAAABuAICAAAAAbkCAgAAAAG6AgIAAAABCx8AAKUEADAgAACqBAAwrgIAAKYEADCvAgAApwQAMLACAACpBAAwsQIAAKkEADCyAgAAqQQAMLMCAACoBAAgtAIAAKkEADC1AgAAqwQAMLYCAACsBAAwCx8AAJkEADAgAACeBAAwrgIAAJoEADCvAgAAmwQAMLACAACdBAAwsQIAAJ0EADCyAgAAnQQAMLMCAACcBAAgtAIAAJ0EADC1AgAAnwQAMLYCAACgBAAwCx8AAJAEADAgAACUBAAwrgIAAJEEADCvAgAAkgQAMLACAAC8AwAwsQIAALwDADCyAgAAvAMAMLMCAACTBAAgtAIAALwDADC1AgAAlQQAMLYCAAC_AwAwCx8AAIcEADAgAACLBAAwrgIAAIgEADCvAgAAiQQAMLACAACmAwAwsQIAAKYDADCyAgAApgMAMLMCAACKBAAgtAIAAKYDADC1AgAAjAQAMLYCAACpAwAwCx8AAP4DADAgAACCBAAwrgIAAP8DADCvAgAAgAQAMLACAACmAwAwsQIAAKYDADCyAgAApgMAMLMCAACBBAAgtAIAAKYDADC1AgAAgwQAMLYCAACpAwAwCx8AAPUDADAgAAD5AwAwrgIAAPYDADCvAgAA9wMAMLACAADtAwAwsQIAAO0DADCyAgAA7QMAMLMCAAD4AwAgtAIAAO0DADC1AgAA-gMAMLYCAADwAwAwCx8AAOkDADAgAADuAwAwrgIAAOoDADCvAgAA6wMAMLACAADtAwAwsQIAAO0DADCyAgAA7QMAMLMCAADsAwAgtAIAAO0DADC1AgAA7wMAMLYCAADwAwAwEQoAAIEDACAMAACAAwAgvgEBAAAAAb8BAQAAAAHAAQEAAAABwQEBAAAAAcMBAQAAAAHEARAAAAABxgEAAADGAQLHAQEAAAAByAEBAAAAAckBQAAAAAHLAQAAAMsBAswBQAAAAAHNAUAAAAABzgFAAAAAAc8BQAAAAAECAAAAHAAgHwAA9AMAIAMAAAAcACAfAAD0AwAgIAAA8wMAIAEYAADHBAAwFgYAAOUCACAKAADlAgAgDAAA5AIAILsBAADgAgAwvAEAABYAEL0BAADgAgAwvgEBAAAAAb8BAQAAAAHAAQEAAAABwQEBALwCACHCAQEAvAIAIcMBAQAAAAHEARAA4QIAIcYBAADiAsYBIscBAQC9AgAhyAEBALwCACHJAUAAyQIAIcsBAADjAssBIswBQADJAgAhzQFAAMkCACHOAUAAvwIAIc8BQAC_AgAhAgAAABwAIBgAAPMDACACAAAA8QMAIBgAAPIDACATuwEAAPADADC8AQAA8QMAEL0BAADwAwAwvgEBALwCACG_AQEAvAIAIcABAQC8AgAhwQEBALwCACHCAQEAvAIAIcMBAQC9AgAhxAEQAOECACHGAQAA4gLGASLHAQEAvQIAIcgBAQC8AgAhyQFAAMkCACHLAQAA4wLLASLMAUAAyQIAIc0BQADJAgAhzgFAAL8CACHPAUAAvwIAIRO7AQAA8AMAMLwBAADxAwAQvQEAAPADADC-AQEAvAIAIb8BAQC8AgAhwAEBALwCACHBAQEAvAIAIcIBAQC8AgAhwwEBAL0CACHEARAA4QIAIcYBAADiAsYBIscBAQC9AgAhyAEBALwCACHJAUAAyQIAIcsBAADjAssBIswBQADJAgAhzQFAAMkCACHOAUAAvwIAIc8BQAC_AgAhD74BAQD2AgAhvwEBAPYCACHAAQEA9gIAIcEBAQD2AgAhwwEBAPcCACHEARAA-AIAIcYBAAD5AsYBIscBAQD3AgAhyAEBAPYCACHJAUAA-gIAIcsBAAD7AssBIswBQAD6AgAhzQFAAPoCACHOAUAA_AIAIc8BQAD8AgAhEQoAAP4CACAMAAD9AgAgvgEBAPYCACG_AQEA9gIAIcABAQD2AgAhwQEBAPYCACHDAQEA9wIAIcQBEAD4AgAhxgEAAPkCxgEixwEBAPcCACHIAQEA9gIAIckBQAD6AgAhywEAAPsCywEizAFAAPoCACHNAUAA-gIAIc4BQAD8AgAhzwFAAPwCACERCgAAgQMAIAwAAIADACC-AQEAAAABvwEBAAAAAcABAQAAAAHBAQEAAAABwwEBAAAAAcQBEAAAAAHGAQAAAMYBAscBAQAAAAHIAQEAAAAByQFAAAAAAcsBAAAAywECzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAREGAACCAwAgDAAAgAMAIL4BAQAAAAG_AQEAAAABwAEBAAAAAcIBAQAAAAHDAQEAAAABxAEQAAAAAcYBAAAAxgECxwEBAAAAAcgBAQAAAAHJAUAAAAABywEAAADLAQLMAUAAAAABzQFAAAAAAc4BQAAAAAHPAUAAAAABAgAAABwAIB8AAP0DACADAAAAHAAgHwAA_QMAICAAAPwDACABGAAAxgQAMAIAAAAcACAYAAD8AwAgAgAAAPEDACAYAAD7AwAgD74BAQD2AgAhvwEBAPYCACHAAQEA9gIAIcIBAQD2AgAhwwEBAPcCACHEARAA-AIAIcYBAAD5AsYBIscBAQD3AgAhyAEBAPYCACHJAUAA-gIAIcsBAAD7AssBIswBQAD6AgAhzQFAAPoCACHOAUAA_AIAIc8BQAD8AgAhEQYAAP8CACAMAAD9AgAgvgEBAPYCACG_AQEA9gIAIcABAQD2AgAhwgEBAPYCACHDAQEA9wIAIcQBEAD4AgAhxgEAAPkCxgEixwEBAPcCACHIAQEA9gIAIckBQAD6AgAhywEAAPsCywEizAFAAPoCACHNAUAA-gIAIc4BQAD8AgAhzwFAAPwCACERBgAAggMAIAwAAIADACC-AQEAAAABvwEBAAAAAcABAQAAAAHCAQEAAAABwwEBAAAAAcQBEAAAAAHGAQAAAMYBAscBAQAAAAHIAQEAAAAByQFAAAAAAcsBAAAAywECzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAARcKAACTAwAgCwAAlQMAIA0AAJYDACC-AQEAAAABvwEBAAAAAcEBAQAAAAHEARAAAAABxgEAAADnAQLOAUAAAAABzwFAAAAAAdsBAQAAAAHcAQEAAAAB3QEBAAAAAd4BAQAAAAHfAQEAAAAB4AEBAAAAAeEBAQAAAAHiAQIAAAAB4wFAAAAAAeQBAQAAAAHlAQEAAAAB5wEBAAAAAegBgAAAAAECAAAAEwAgHwAAhgQAIAMAAAATACAfAACGBAAgIAAAhQQAIAEYAADFBAAwAgAAABMAIBgAAIUEACACAAAAqgMAIBgAAIQEACAUvgEBAPYCACG_AQEA9gIAIcEBAQD2AgAhxAEQAPgCACHGAQAAiQPnASLOAUAA_AIAIc8BQAD8AgAh2wEBAPcCACHcAQEA9gIAId0BAQD2AgAh3gEBAPcCACHfAQEA9gIAIeABAQD2AgAh4QEBAPYCACHiAQIAiAMAIeMBQAD8AgAh5AEBAPYCACHlAQEA9gIAIecBAQD3AgAh6AGAAAAAARcKAACKAwAgCwAAjAMAIA0AAI0DACC-AQEA9gIAIb8BAQD2AgAhwQEBAPYCACHEARAA-AIAIcYBAACJA-cBIs4BQAD8AgAhzwFAAPwCACHbAQEA9wIAIdwBAQD2AgAh3QEBAPYCACHeAQEA9wIAId8BAQD2AgAh4AEBAPYCACHhAQEA9gIAIeIBAgCIAwAh4wFAAPwCACHkAQEA9gIAIeUBAQD2AgAh5wEBAPcCACHoAYAAAAABFwoAAJMDACALAACVAwAgDQAAlgMAIL4BAQAAAAG_AQEAAAABwQEBAAAAAcQBEAAAAAHGAQAAAOcBAs4BQAAAAAHPAUAAAAAB2wEBAAAAAdwBAQAAAAHdAQEAAAAB3gEBAAAAAd8BAQAAAAHgAQEAAAAB4QEBAAAAAeIBAgAAAAHjAUAAAAAB5AEBAAAAAeUBAQAAAAHnAQEAAAAB6AGAAAAAARcGAACUAwAgCwAAlQMAIA0AAJYDACC-AQEAAAABvwEBAAAAAcIBAQAAAAHEARAAAAABxgEAAADnAQLOAUAAAAABzwFAAAAAAdsBAQAAAAHcAQEAAAAB3QEBAAAAAd4BAQAAAAHfAQEAAAAB4AEBAAAAAeEBAQAAAAHiAQIAAAAB4wFAAAAAAeQBAQAAAAHlAQEAAAAB5wEBAAAAAegBgAAAAAECAAAAEwAgHwAAjwQAIAMAAAATACAfAACPBAAgIAAAjgQAIAEYAADEBAAwAgAAABMAIBgAAI4EACACAAAAqgMAIBgAAI0EACAUvgEBAPYCACG_AQEA9gIAIcIBAQD2AgAhxAEQAPgCACHGAQAAiQPnASLOAUAA_AIAIc8BQAD8AgAh2wEBAPcCACHcAQEA9gIAId0BAQD2AgAh3gEBAPcCACHfAQEA9gIAIeABAQD2AgAh4QEBAPYCACHiAQIAiAMAIeMBQAD8AgAh5AEBAPYCACHlAQEA9gIAIecBAQD3AgAh6AGAAAAAARcGAACLAwAgCwAAjAMAIA0AAI0DACC-AQEA9gIAIb8BAQD2AgAhwgEBAPYCACHEARAA-AIAIcYBAACJA-cBIs4BQAD8AgAhzwFAAPwCACHbAQEA9wIAIdwBAQD2AgAh3QEBAPYCACHeAQEA9wIAId8BAQD2AgAh4AEBAPYCACHhAQEA9gIAIeIBAgCIAwAh4wFAAPwCACHkAQEA9gIAIeUBAQD2AgAh5wEBAPcCACHoAYAAAAABFwYAAJQDACALAACVAwAgDQAAlgMAIL4BAQAAAAG_AQEAAAABwgEBAAAAAcQBEAAAAAHGAQAAAOcBAs4BQAAAAAHPAUAAAAAB2wEBAAAAAdwBAQAAAAHdAQEAAAAB3gEBAAAAAd8BAQAAAAHgAQEAAAAB4QEBAAAAAeIBAgAAAAHjAUAAAAAB5AEBAAAAAeUBAQAAAAHnAQEAAAAB6AGAAAAAAQ8JAACxAwAgDgAAsgMAIL4BAQAAAAHGAQAAAPcBAs4BQAAAAAHPAUAAAAAB3AEBAAAAAeIBAgAAAAHvAQEAAAAB8AEBAAAAAfEBAQAAAAHyARAAAAAB8wEBAAAAAfQBAACuAwAg9QEAAK8DACACAAAADQAgHwAAmAQAIAMAAAANACAfAACYBAAgIAAAlwQAIAEYAADDBAAwAgAAAA0AIBgAAJcEACACAAAAwAMAIBgAAJYEACANvgEBAPYCACHGAQAAngP3ASLOAUAA_AIAIc8BQAD8AgAh3AEBAPYCACHiAQIAiAMAIe8BAQD2AgAh8AEBAPYCACHxAQEA9gIAIfIBEAD4AgAh8wEBAPcCACH0AQAAnAMAIPUBAACdAwAgDwkAAKADACAOAAChAwAgvgEBAPYCACHGAQAAngP3ASLOAUAA_AIAIc8BQAD8AgAh3AEBAPYCACHiAQIAiAMAIe8BAQD2AgAh8AEBAPYCACHxAQEA9gIAIfIBEAD4AgAh8wEBAPcCACH0AQAAnAMAIPUBAACdAwAgDwkAALEDACAOAACyAwAgvgEBAAAAAcYBAAAA9wECzgFAAAAAAc8BQAAAAAHcAQEAAAAB4gECAAAAAe8BAQAAAAHwAQEAAAAB8QEBAAAAAfIBEAAAAAHzAQEAAAAB9AEAAK4DACD1AQAArwMAIAy-AQEAAAABwgEBAAAAAc4BQAAAAAHPAUAAAAABiwIBAAAAAY0CAQAAAAGOAgEAAAABjwIBAAAAAZACQAAAAAGRAkAAAAABkgIBAAAAAZMCAQAAAAECAAAACQAgHwAApAQAIAMAAAAJACAfAACkBAAgIAAAowQAIAEYAADCBAAwEQMAAOUCACC7AQAA7gIAMLwBAAAHABC9AQAA7gIAML4BAQAAAAHCAQEAvAIAIc4BQAC_AgAhzwFAAL8CACGLAgEAvAIAIYwCAQC8AgAhjQIBAL0CACGOAgEAvQIAIY8CAQC9AgAhkAJAAMkCACGRAkAAyQIAIZICAQC9AgAhkwIBAL0CACECAAAACQAgGAAAowQAIAIAAAChBAAgGAAAogQAIBC7AQAAoAQAMLwBAAChBAAQvQEAAKAEADC-AQEAvAIAIcIBAQC8AgAhzgFAAL8CACHPAUAAvwIAIYsCAQC8AgAhjAIBALwCACGNAgEAvQIAIY4CAQC9AgAhjwIBAL0CACGQAkAAyQIAIZECQADJAgAhkgIBAL0CACGTAgEAvQIAIRC7AQAAoAQAMLwBAAChBAAQvQEAAKAEADC-AQEAvAIAIcIBAQC8AgAhzgFAAL8CACHPAUAAvwIAIYsCAQC8AgAhjAIBALwCACGNAgEAvQIAIY4CAQC9AgAhjwIBAL0CACGQAkAAyQIAIZECQADJAgAhkgIBAL0CACGTAgEAvQIAIQy-AQEA9gIAIcIBAQD2AgAhzgFAAPwCACHPAUAA_AIAIYsCAQD2AgAhjQIBAPcCACGOAgEA9wIAIY8CAQD3AgAhkAJAAPoCACGRAkAA-gIAIZICAQD3AgAhkwIBAPcCACEMvgEBAPYCACHCAQEA9gIAIc4BQAD8AgAhzwFAAPwCACGLAgEA9gIAIY0CAQD3AgAhjgIBAPcCACGPAgEA9wIAIZACQAD6AgAhkQJAAPoCACGSAgEA9wIAIZMCAQD3AgAhDL4BAQAAAAHCAQEAAAABzgFAAAAAAc8BQAAAAAGLAgEAAAABjQIBAAAAAY4CAQAAAAGPAgEAAAABkAJAAAAAAZECQAAAAAGSAgEAAAABkwIBAAAAAQi-AQEAAAABzgFAAAAAAc8BQAAAAAGEAkAAAAABlAIBAAAAAZUCAQAAAAGWAgEAAAABlwIBAAAAAQIAAAAFACAfAACwBAAgAwAAAAUAIB8AALAEACAgAACvBAAgARgAAMEEADANAwAA5QIAILsBAADvAgAwvAEAAAMAEL0BAADvAgAwvgEBAAAAAc4BQAC_AgAhzwFAAL8CACGEAkAAvwIAIYwCAQC8AgAhlAIBAAAAAZUCAQC9AgAhlgIBAL0CACGXAgEAvQIAIQIAAAAFACAYAACvBAAgAgAAAK0EACAYAACuBAAgDLsBAACsBAAwvAEAAK0EABC9AQAArAQAML4BAQC8AgAhzgFAAL8CACHPAUAAvwIAIYQCQAC_AgAhjAIBALwCACGUAgEAvAIAIZUCAQC9AgAhlgIBAL0CACGXAgEAvQIAIQy7AQAArAQAMLwBAACtBAAQvQEAAKwEADC-AQEAvAIAIc4BQAC_AgAhzwFAAL8CACGEAkAAvwIAIYwCAQC8AgAhlAIBALwCACGVAgEAvQIAIZYCAQC9AgAhlwIBAL0CACEIvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAhhAJAAPwCACGUAgEA9gIAIZUCAQD3AgAhlgIBAPcCACGXAgEA9wIAIQi-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACGEAkAA_AIAIZQCAQD2AgAhlQIBAPcCACGWAgEA9wIAIZcCAQD3AgAhCL4BAQAAAAHOAUAAAAABzwFAAAAAAYQCQAAAAAGUAgEAAAABlQIBAAAAAZYCAQAAAAGXAgEAAAABBB8AAKUEADCuAgAApgQAMLICAACpBAAwswIAAKgEACAEHwAAmQQAMK4CAACaBAAwsgIAAJ0EADCzAgAAnAQAIAQfAACQBAAwrgIAAJEEADCyAgAAvAMAMLMCAACTBAAgBB8AAIcEADCuAgAAiAQAMLICAACmAwAwswIAAIoEACAEHwAA_gMAMK4CAAD_AwAwsgIAAKYDADCzAgAAgQQAIAQfAAD1AwAwrgIAAPYDADCyAgAA7QMAMLMCAAD4AwAgBB8AAOkDADCuAgAA6gMAMLICAADtAwAwswIAAOwDACAAAAAABwYAAL0EACAKAAC9BAAgCwAAvgQAIA0AAL8EACDbAQAA8AIAIN4BAADwAgAg5wEAAPACACARBAAAuAQAIAUAALkEACAHAADFAwAgDwAAugQAIBAAALoEACARAAC7BAAgEgAAuwQAIPMBAADwAgAgnQIAAPACACCeAgAA8AIAIKICAADwAgAgowIAAPACACCkAgAA8AIAIKUCAADwAgAgpgIAAPACACCnAgAA8AIAIKkCAADwAgAgBAYAAL0EACAJAADABAAgDgAAugQAIPMBAADwAgAgCAYAAL0EACAKAAC9BAAgDAAAvAQAIMMBAADwAgAgxwEAAPACACDJAQAA8AIAIMwBAADwAgAgzQEAAPACACADBwAAxQMAIPEBAADwAgAg8wEAAPACACAIvgEBAAAAAc4BQAAAAAHPAUAAAAABhAJAAAAAAZQCAQAAAAGVAgEAAAABlgIBAAAAAZcCAQAAAAEMvgEBAAAAAcIBAQAAAAHOAUAAAAABzwFAAAAAAYsCAQAAAAGNAgEAAAABjgIBAAAAAY8CAQAAAAGQAkAAAAABkQJAAAAAAZICAQAAAAGTAgEAAAABDb4BAQAAAAHGAQAAAPcBAs4BQAAAAAHPAUAAAAAB3AEBAAAAAeIBAgAAAAHvAQEAAAAB8AEBAAAAAfEBAQAAAAHyARAAAAAB8wEBAAAAAfQBAACuAwAg9QEAAK8DACAUvgEBAAAAAb8BAQAAAAHCAQEAAAABxAEQAAAAAcYBAAAA5wECzgFAAAAAAc8BQAAAAAHbAQEAAAAB3AEBAAAAAd0BAQAAAAHeAQEAAAAB3wEBAAAAAeABAQAAAAHhAQEAAAAB4gECAAAAAeMBQAAAAAHkAQEAAAAB5QEBAAAAAecBAQAAAAHoAYAAAAABFL4BAQAAAAG_AQEAAAABwQEBAAAAAcQBEAAAAAHGAQAAAOcBAs4BQAAAAAHPAUAAAAAB2wEBAAAAAdwBAQAAAAHdAQEAAAAB3gEBAAAAAd8BAQAAAAHgAQEAAAAB4QEBAAAAAeIBAgAAAAHjAUAAAAAB5AEBAAAAAeUBAQAAAAHnAQEAAAAB6AGAAAAAAQ--AQEAAAABvwEBAAAAAcABAQAAAAHCAQEAAAABwwEBAAAAAcQBEAAAAAHGAQAAAMYBAscBAQAAAAHIAQEAAAAByQFAAAAAAcsBAAAAywECzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAQ--AQEAAAABvwEBAAAAAcABAQAAAAHBAQEAAAABwwEBAAAAAcQBEAAAAAHGAQAAAMYBAscBAQAAAAHIAQEAAAAByQFAAAAAAcsBAAAAywECzAFAAAAAAc0BQAAAAAHOAUAAAAABzwFAAAAAAR8FAACyBAAgBwAAswQAIA8AALQEACAQAAC1BAAgEQAAtgQAIBIAALcEACC-AQEAAAABzgFAAAAAAc8BQAAAAAHkAQEAAAAB8wEBAAAAAfoBAQAAAAGYAgEAAAABmQIgAAAAAZoCAQAAAAGbAgEAAAABnAIgAAAAAZ0CAQAAAAGeAkAAAAABoAIAAACgAgKhAiAAAAABogIBAAAAAaMCAQAAAAGkAkAAAAABpQIBAAAAAaYCAQAAAAGnAggAAAABqAICAAAAAakCAgAAAAGqAiAAAAABqwIgAAAAAQIAAAABACAfAADIBAAgAwAAACcAIB8AAMgEACAgAADMBAAgIQAAACcAIAUAAOMDACAHAADkAwAgDwAA5QMAIBAAAOYDACARAADnAwAgEgAA6AMAIBgAAMwEACC-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACHkAQEA9gIAIfMBAQD3AgAh-gEBAPYCACGYAgEA9gIAIZkCIAC2AwAhmgIBAPYCACGbAgEA9gIAIZwCIAC2AwAhnQIBAPcCACGeAkAA-gIAIaACAADfA6ACIqECIAC2AwAhogIBAPcCACGjAgEA9wIAIaQCQAD6AgAhpQIBAPcCACGmAgEA9wIAIacCCADgAwAhqAICAIgDACGpAgIA4QMAIaoCIAC2AwAhqwIgALYDACEfBQAA4wMAIAcAAOQDACAPAADlAwAgEAAA5gMAIBEAAOcDACASAADoAwAgvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAh5AEBAPYCACHzAQEA9wIAIfoBAQD2AgAhmAIBAPYCACGZAiAAtgMAIZoCAQD2AgAhmwIBAPYCACGcAiAAtgMAIZ0CAQD3AgAhngJAAPoCACGgAgAA3wOgAiKhAiAAtgMAIaICAQD3AgAhowIBAPcCACGkAkAA-gIAIaUCAQD3AgAhpgIBAPcCACGnAggA4AMAIagCAgCIAwAhqQICAOEDACGqAiAAtgMAIasCIAC2AwAhHwQAALEEACAHAACzBAAgDwAAtAQAIBAAALUEACARAAC2BAAgEgAAtwQAIL4BAQAAAAHOAUAAAAABzwFAAAAAAeQBAQAAAAHzAQEAAAAB-gEBAAAAAZgCAQAAAAGZAiAAAAABmgIBAAAAAZsCAQAAAAGcAiAAAAABnQIBAAAAAZ4CQAAAAAGgAgAAAKACAqECIAAAAAGiAgEAAAABowIBAAAAAaQCQAAAAAGlAgEAAAABpgIBAAAAAacCCAAAAAGoAgIAAAABqQICAAAAAaoCIAAAAAGrAiAAAAABAgAAAAEAIB8AAM0EACADAAAAJwAgHwAAzQQAICAAANEEACAhAAAAJwAgBAAA4gMAIAcAAOQDACAPAADlAwAgEAAA5gMAIBEAAOcDACASAADoAwAgGAAA0QQAIL4BAQD2AgAhzgFAAPwCACHPAUAA_AIAIeQBAQD2AgAh8wEBAPcCACH6AQEA9gIAIZgCAQD2AgAhmQIgALYDACGaAgEA9gIAIZsCAQD2AgAhnAIgALYDACGdAgEA9wIAIZ4CQAD6AgAhoAIAAN8DoAIioQIgALYDACGiAgEA9wIAIaMCAQD3AgAhpAJAAPoCACGlAgEA9wIAIaYCAQD3AgAhpwIIAOADACGoAgIAiAMAIakCAgDhAwAhqgIgALYDACGrAiAAtgMAIR8EAADiAwAgBwAA5AMAIA8AAOUDACAQAADmAwAgEQAA5wMAIBIAAOgDACC-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACHkAQEA9gIAIfMBAQD3AgAh-gEBAPYCACGYAgEA9gIAIZkCIAC2AwAhmgIBAPYCACGbAgEA9gIAIZwCIAC2AwAhnQIBAPcCACGeAkAA-gIAIaACAADfA6ACIqECIAC2AwAhogIBAPcCACGjAgEA9wIAIaQCQAD6AgAhpQIBAPcCACGmAgEA9wIAIacCCADgAwAhqAICAIgDACGpAgIA4QMAIaoCIAC2AwAhqwIgALYDACENvgEBAAAAAcIBAQAAAAHGAQAAAPcBAs4BQAAAAAHPAUAAAAAB4gECAAAAAe8BAQAAAAHwAQEAAAAB8QEBAAAAAfIBEAAAAAHzAQEAAAAB9AEAAK4DACD1AQAArwMAIAm-AQEAAAABzgFAAAAAAc8BQAAAAAHwAQEAAAAB8QEBAAAAAfMBAQAAAAH6AQEAAAAB-wEBAAAAAfwBIAAAAAECAAAAtAEAIB8AANMEACAfBAAAsQQAIAUAALIEACAPAAC0BAAgEAAAtQQAIBEAALYEACASAAC3BAAgvgEBAAAAAc4BQAAAAAHPAUAAAAAB5AEBAAAAAfMBAQAAAAH6AQEAAAABmAIBAAAAAZkCIAAAAAGaAgEAAAABmwIBAAAAAZwCIAAAAAGdAgEAAAABngJAAAAAAaACAAAAoAICoQIgAAAAAaICAQAAAAGjAgEAAAABpAJAAAAAAaUCAQAAAAGmAgEAAAABpwIIAAAAAagCAgAAAAGpAgIAAAABqgIgAAAAAasCIAAAAAECAAAAAQAgHwAA1QQAIBS-AQEAAAABvwEBAAAAAcEBAQAAAAHCAQEAAAABxAEQAAAAAcYBAAAA5wECzgFAAAAAAc8BQAAAAAHcAQEAAAAB3QEBAAAAAd4BAQAAAAHfAQEAAAAB4AEBAAAAAeEBAQAAAAHiAQIAAAAB4wFAAAAAAeQBAQAAAAHlAQEAAAAB5wEBAAAAAegBgAAAAAEDAAAAtwEAIB8AANMEACAgAADaBAAgCwAAALcBACAYAADaBAAgvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAh8AEBAPYCACHxAQEA9wIAIfMBAQD3AgAh-gEBAPYCACH7AQEA9gIAIfwBIAC2AwAhCb4BAQD2AgAhzgFAAPwCACHPAUAA_AIAIfABAQD2AgAh8QEBAPcCACHzAQEA9wIAIfoBAQD2AgAh-wEBAPYCACH8ASAAtgMAIQMAAAAnACAfAADVBAAgIAAA3QQAICEAAAAnACAEAADiAwAgBQAA4wMAIA8AAOUDACAQAADmAwAgEQAA5wMAIBIAAOgDACAYAADdBAAgvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAh5AEBAPYCACHzAQEA9wIAIfoBAQD2AgAhmAIBAPYCACGZAiAAtgMAIZoCAQD2AgAhmwIBAPYCACGcAiAAtgMAIZ0CAQD3AgAhngJAAPoCACGgAgAA3wOgAiKhAiAAtgMAIaICAQD3AgAhowIBAPcCACGkAkAA-gIAIaUCAQD3AgAhpgIBAPcCACGnAggA4AMAIagCAgCIAwAhqQICAOEDACGqAiAAtgMAIasCIAC2AwAhHwQAAOIDACAFAADjAwAgDwAA5QMAIBAAAOYDACARAADnAwAgEgAA6AMAIL4BAQD2AgAhzgFAAPwCACHPAUAA_AIAIeQBAQD2AgAh8wEBAPcCACH6AQEA9gIAIZgCAQD2AgAhmQIgALYDACGaAgEA9gIAIZsCAQD2AgAhnAIgALYDACGdAgEA9wIAIZ4CQAD6AgAhoAIAAN8DoAIioQIgALYDACGiAgEA9wIAIaMCAQD3AgAhpAJAAPoCACGlAgEA9wIAIaYCAQD3AgAhpwIIAOADACGoAgIAiAMAIakCAgDhAwAhqgIgALYDACGrAiAAtgMAIRAGAACwAwAgCQAAsQMAIL4BAQAAAAHCAQEAAAABxgEAAAD3AQLOAUAAAAABzwFAAAAAAdwBAQAAAAHiAQIAAAAB7wEBAAAAAfABAQAAAAHxAQEAAAAB8gEQAAAAAfMBAQAAAAH0AQAArgMAIPUBAACvAwAgAgAAAA0AIB8AAN4EACAfBAAAsQQAIAUAALIEACAHAACzBAAgDwAAtAQAIBEAALYEACASAAC3BAAgvgEBAAAAAc4BQAAAAAHPAUAAAAAB5AEBAAAAAfMBAQAAAAH6AQEAAAABmAIBAAAAAZkCIAAAAAGaAgEAAAABmwIBAAAAAZwCIAAAAAGdAgEAAAABngJAAAAAAaACAAAAoAICoQIgAAAAAaICAQAAAAGjAgEAAAABpAJAAAAAAaUCAQAAAAGmAgEAAAABpwIIAAAAAagCAgAAAAGpAgIAAAABqgIgAAAAAasCIAAAAAECAAAAAQAgHwAA4AQAIB8EAACxBAAgBQAAsgQAIAcAALMEACAQAAC1BAAgEQAAtgQAIBIAALcEACC-AQEAAAABzgFAAAAAAc8BQAAAAAHkAQEAAAAB8wEBAAAAAfoBAQAAAAGYAgEAAAABmQIgAAAAAZoCAQAAAAGbAgEAAAABnAIgAAAAAZ0CAQAAAAGeAkAAAAABoAIAAACgAgKhAiAAAAABogIBAAAAAaMCAQAAAAGkAkAAAAABpQIBAAAAAaYCAQAAAAGnAggAAAABqAICAAAAAakCAgAAAAGqAiAAAAABqwIgAAAAAQIAAAABACAfAADiBAAgAwAAAAsAIB8AAN4EACAgAADmBAAgEgAAAAsAIAYAAJ8DACAJAACgAwAgGAAA5gQAIL4BAQD2AgAhwgEBAPYCACHGAQAAngP3ASLOAUAA_AIAIc8BQAD8AgAh3AEBAPYCACHiAQIAiAMAIe8BAQD2AgAh8AEBAPYCACHxAQEA9gIAIfIBEAD4AgAh8wEBAPcCACH0AQAAnAMAIPUBAACdAwAgEAYAAJ8DACAJAACgAwAgvgEBAPYCACHCAQEA9gIAIcYBAACeA_cBIs4BQAD8AgAhzwFAAPwCACHcAQEA9gIAIeIBAgCIAwAh7wEBAPYCACHwAQEA9gIAIfEBAQD2AgAh8gEQAPgCACHzAQEA9wIAIfQBAACcAwAg9QEAAJ0DACADAAAAJwAgHwAA4AQAICAAAOkEACAhAAAAJwAgBAAA4gMAIAUAAOMDACAHAADkAwAgDwAA5QMAIBEAAOcDACASAADoAwAgGAAA6QQAIL4BAQD2AgAhzgFAAPwCACHPAUAA_AIAIeQBAQD2AgAh8wEBAPcCACH6AQEA9gIAIZgCAQD2AgAhmQIgALYDACGaAgEA9gIAIZsCAQD2AgAhnAIgALYDACGdAgEA9wIAIZ4CQAD6AgAhoAIAAN8DoAIioQIgALYDACGiAgEA9wIAIaMCAQD3AgAhpAJAAPoCACGlAgEA9wIAIaYCAQD3AgAhpwIIAOADACGoAgIAiAMAIakCAgDhAwAhqgIgALYDACGrAiAAtgMAIR8EAADiAwAgBQAA4wMAIAcAAOQDACAPAADlAwAgEQAA5wMAIBIAAOgDACC-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACHkAQEA9gIAIfMBAQD3AgAh-gEBAPYCACGYAgEA9gIAIZkCIAC2AwAhmgIBAPYCACGbAgEA9gIAIZwCIAC2AwAhnQIBAPcCACGeAkAA-gIAIaACAADfA6ACIqECIAC2AwAhogIBAPcCACGjAgEA9wIAIaQCQAD6AgAhpQIBAPcCACGmAgEA9wIAIacCCADgAwAhqAICAIgDACGpAgIA4QMAIaoCIAC2AwAhqwIgALYDACEDAAAAJwAgHwAA4gQAICAAAOwEACAhAAAAJwAgBAAA4gMAIAUAAOMDACAHAADkAwAgEAAA5gMAIBEAAOcDACASAADoAwAgGAAA7AQAIL4BAQD2AgAhzgFAAPwCACHPAUAA_AIAIeQBAQD2AgAh8wEBAPcCACH6AQEA9gIAIZgCAQD2AgAhmQIgALYDACGaAgEA9gIAIZsCAQD2AgAhnAIgALYDACGdAgEA9wIAIZ4CQAD6AgAhoAIAAN8DoAIioQIgALYDACGiAgEA9wIAIaMCAQD3AgAhpAJAAPoCACGlAgEA9wIAIaYCAQD3AgAhpwIIAOADACGoAgIAiAMAIakCAgDhAwAhqgIgALYDACGrAiAAtgMAIR8EAADiAwAgBQAA4wMAIAcAAOQDACAQAADmAwAgEQAA5wMAIBIAAOgDACC-AQEA9gIAIc4BQAD8AgAhzwFAAPwCACHkAQEA9gIAIfMBAQD3AgAh-gEBAPYCACGYAgEA9gIAIZkCIAC2AwAhmgIBAPYCACGbAgEA9gIAIZwCIAC2AwAhnQIBAPcCACGeAkAA-gIAIaACAADfA6ACIqECIAC2AwAhogIBAPcCACGjAgEA9wIAIaQCQAD6AgAhpQIBAPcCACGmAgEA9wIAIacCCADgAwAhqAICAIgDACGpAgIA4QMAIaoCIAC2AwAhqwIgALYDACEfBAAAsQQAIAUAALIEACAHAACzBAAgDwAAtAQAIBAAALUEACARAAC2BAAgvgEBAAAAAc4BQAAAAAHPAUAAAAAB5AEBAAAAAfMBAQAAAAH6AQEAAAABmAIBAAAAAZkCIAAAAAGaAgEAAAABmwIBAAAAAZwCIAAAAAGdAgEAAAABngJAAAAAAaACAAAAoAICoQIgAAAAAaICAQAAAAGjAgEAAAABpAJAAAAAAaUCAQAAAAGmAgEAAAABpwIIAAAAAagCAgAAAAGpAgIAAAABqgIgAAAAAasCIAAAAAECAAAAAQAgHwAA7QQAIB8EAACxBAAgBQAAsgQAIAcAALMEACAPAAC0BAAgEAAAtQQAIBIAALcEACC-AQEAAAABzgFAAAAAAc8BQAAAAAHkAQEAAAAB8wEBAAAAAfoBAQAAAAGYAgEAAAABmQIgAAAAAZoCAQAAAAGbAgEAAAABnAIgAAAAAZ0CAQAAAAGeAkAAAAABoAIAAACgAgKhAiAAAAABogIBAAAAAaMCAQAAAAGkAkAAAAABpQIBAAAAAaYCAQAAAAGnAggAAAABqAICAAAAAakCAgAAAAGqAiAAAAABqwIgAAAAAQIAAAABACAfAADvBAAgGAYAAJQDACAKAACTAwAgCwAAlQMAIL4BAQAAAAG_AQEAAAABwQEBAAAAAcIBAQAAAAHEARAAAAABxgEAAADnAQLOAUAAAAABzwFAAAAAAdsBAQAAAAHcAQEAAAAB3QEBAAAAAd4BAQAAAAHfAQEAAAAB4AEBAAAAAeEBAQAAAAHiAQIAAAAB4wFAAAAAAeQBAQAAAAHlAQEAAAAB5wEBAAAAAegBgAAAAAECAAAAEwAgHwAA8QQAIAMAAAAnACAfAADtBAAgIAAA9QQAICEAAAAnACAEAADiAwAgBQAA4wMAIAcAAOQDACAPAADlAwAgEAAA5gMAIBEAAOcDACAYAAD1BAAgvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAh5AEBAPYCACHzAQEA9wIAIfoBAQD2AgAhmAIBAPYCACGZAiAAtgMAIZoCAQD2AgAhmwIBAPYCACGcAiAAtgMAIZ0CAQD3AgAhngJAAPoCACGgAgAA3wOgAiKhAiAAtgMAIaICAQD3AgAhowIBAPcCACGkAkAA-gIAIaUCAQD3AgAhpgIBAPcCACGnAggA4AMAIagCAgCIAwAhqQICAOEDACGqAiAAtgMAIasCIAC2AwAhHwQAAOIDACAFAADjAwAgBwAA5AMAIA8AAOUDACAQAADmAwAgEQAA5wMAIL4BAQD2AgAhzgFAAPwCACHPAUAA_AIAIeQBAQD2AgAh8wEBAPcCACH6AQEA9gIAIZgCAQD2AgAhmQIgALYDACGaAgEA9gIAIZsCAQD2AgAhnAIgALYDACGdAgEA9wIAIZ4CQAD6AgAhoAIAAN8DoAIioQIgALYDACGiAgEA9wIAIaMCAQD3AgAhpAJAAPoCACGlAgEA9wIAIaYCAQD3AgAhpwIIAOADACGoAgIAiAMAIakCAgDhAwAhqgIgALYDACGrAiAAtgMAIQMAAAAnACAfAADvBAAgIAAA-AQAICEAAAAnACAEAADiAwAgBQAA4wMAIAcAAOQDACAPAADlAwAgEAAA5gMAIBIAAOgDACAYAAD4BAAgvgEBAPYCACHOAUAA_AIAIc8BQAD8AgAh5AEBAPYCACHzAQEA9wIAIfoBAQD2AgAhmAIBAPYCACGZAiAAtgMAIZoCAQD2AgAhmwIBAPYCACGcAiAAtgMAIZ0CAQD3AgAhngJAAPoCACGgAgAA3wOgAiKhAiAAtgMAIaICAQD3AgAhowIBAPcCACGkAkAA-gIAIaUCAQD3AgAhpgIBAPcCACGnAggA4AMAIagCAgCIAwAhqQICAOEDACGqAiAAtgMAIasCIAC2AwAhHwQAAOIDACAFAADjAwAgBwAA5AMAIA8AAOUDACAQAADmAwAgEgAA6AMAIL4BAQD2AgAhzgFAAPwCACHPAUAA_AIAIeQBAQD2AgAh8wEBAPcCACH6AQEA9gIAIZgCAQD2AgAhmQIgALYDACGaAgEA9gIAIZsCAQD2AgAhnAIgALYDACGdAgEA9wIAIZ4CQAD6AgAhoAIAAN8DoAIioQIgALYDACGiAgEA9wIAIaMCAQD3AgAhpAJAAPoCACGlAgEA9wIAIaYCAQD3AgAhpwIIAOADACGoAgIAiAMAIakCAgDhAwAhqgIgALYDACGrAiAAtgMAIQMAAAARACAfAADxBAAgIAAA-wQAIBoAAAARACAGAACLAwAgCgAAigMAIAsAAIwDACAYAAD7BAAgvgEBAPYCACG_AQEA9gIAIcEBAQD2AgAhwgEBAPYCACHEARAA-AIAIcYBAACJA-cBIs4BQAD8AgAhzwFAAPwCACHbAQEA9wIAIdwBAQD2AgAh3QEBAPYCACHeAQEA9wIAId8BAQD2AgAh4AEBAPYCACHhAQEA9gIAIeIBAgCIAwAh4wFAAPwCACHkAQEA9gIAIeUBAQD2AgAh5wEBAPcCACHoAYAAAAABGAYAAIsDACAKAACKAwAgCwAAjAMAIL4BAQD2AgAhvwEBAPYCACHBAQEA9gIAIcIBAQD2AgAhxAEQAPgCACHGAQAAiQPnASLOAUAA_AIAIc8BQAD8AgAh2wEBAPcCACHcAQEA9gIAId0BAQD2AgAh3gEBAPcCACHfAQEA9gIAIeABAQD2AgAh4QEBAPYCACHiAQIAiAMAIeMBQAD8AgAh5AEBAPYCACHlAQEA9gIAIecBAQD3AgAh6AGAAAAAAQgEBgIFCgMHDgQIAAoPGQcQGgcRHQgSHggBAwABAQMAAQQGAAEIAAkJAAUOFAcCBw8ECAAGAQcQAAQGAAEKAAELFQQNFwgDBgABCgABDAAHAQ4YAAcEHwAFIAAHIQAPIgAQIwARJAASJQAAAAAFCAAPJQAQJgARJwASKAATAAAAAAAFCAAPJQAQJgARJwASKAATAQMAAQEDAAEDCAAYJwAZKAAaAAAAAwgAGCcAGSgAGgEDAAEBAwABAwgAHycAICgAIQAAAAMIAB8nACAoACEAAAADCAAnJwAoKAApAAAAAwgAJycAKCgAKQAAAAMIAC8nADAoADEAAAADCAAvJwAwKAAxAAAAAwgANycAOCgAOQAAAAMIADcnADgoADkAAAMIAD4nAD8oAEAAAAADCAA-JwA_KABAAgYAAQkABQIGAAEJAAUFCABFJQBGJgBHJwBIKABJAAAAAAAFCABFJQBGJgBHJwBIKABJAwYAAQoAAQvtAQQDBgABCgABC_MBBAUIAE4lAE8mAFAnAFEoAFIAAAAAAAUIAE4lAE8mAFAnAFEoAFIDBgABCgABDAAHAwYAAQoAAQwABwUIAFclAFgmAFknAFooAFsAAAAAAAUIAFclAFgmAFknAFooAFsTAgEUJgEVKQEWKgEXKwEZLQEaLwsbMAwcMgEdNAseNQ0hNgEiNwEjOAspOw4qPBQrPQIsPgItPwIuQAIvQQIwQwIxRQsyRhUzSAI0Sgs1SxY2TAI3TQI4Tgs5URc6Uhs7UwM8VAM9VQM-VgM_VwNAWQNBWwtCXBxDXgNEYAtFYR1GYgNHYwNIZAtJZx5KaCJLaiNMayNNbiNObyNPcCNQciNRdAtSdSRTdyNUeQtVeiVWeyNXfCNYfQtZgAEmWoEBKluDAStchAErXYcBK16IAStfiQErYIsBK2GNAQtijgEsY5ABK2SSAQtlkwEtZpQBK2eVAStolgELaZkBLmqaATJrnAEzbJ0BM22gATNuoQEzb6IBM3CkATNxpgELcqcBNHOpATN0qwELdawBNXatATN3rgEzeK8BC3myATZ6swE6e7UBBXy2AQV9uQEFfroBBX-7AQWAAb0BBYEBvwELggHAATuDAcIBBYQBxAELhQHFATyGAcYBBYcBxwEFiAHIAQuJAcsBPYoBzAFBiwHNAQSMAc4BBI0BzwEEjgHQAQSPAdEBBJAB0wEEkQHVAQuSAdYBQpMB2AEElAHaAQuVAdsBQ5YB3AEElwHdAQSYAd4BC5kB4QFEmgHiAUqbAeMBB5wB5AEHnQHlAQeeAeYBB58B5wEHoAHpAQehAesBC6IB7AFLowHvAQekAfEBC6UB8gFMpgH0AQenAfUBB6gB9gELqQH5AU2qAfoBU6sB-wEIrAH8AQitAf0BCK4B_gEIrwH_AQiwAYECCLEBgwILsgGEAlSzAYYCCLQBiAILtQGJAlW2AYoCCLcBiwIIuAGMAgu5AY8CVroBkAJc"
};
async function decodeBase64AsWasm(wasmBase64) {
  const { Buffer: Buffer2 } = await import("buffer");
  const wasmArray = Buffer2.from(wasmBase64, "base64");
  return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
  getRuntime: async () => await import("@prisma/client/runtime/query_compiler_fast_bg.postgresql.mjs"),
  getQueryCompilerWasmModule: async () => {
    const { wasm } = await import("@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.mjs");
    return await decodeBase64AsWasm(wasm);
  },
  importName: "./query_compiler_fast_bg.js"
};
function getPrismaClientClass() {
  return runtime.getPrismaClient(config);
}

// generated/prisma/internal/prismaNamespace.ts
import * as runtime2 from "@prisma/client/runtime/client";
var getExtensionContext = runtime2.Extensions.getExtensionContext;
var NullTypes2 = {
  DbNull: runtime2.NullTypes.DbNull,
  JsonNull: runtime2.NullTypes.JsonNull,
  AnyNull: runtime2.NullTypes.AnyNull
};
var TransactionIsolationLevel = runtime2.makeStrictEnum({
  ReadUncommitted: "ReadUncommitted",
  ReadCommitted: "ReadCommitted",
  RepeatableRead: "RepeatableRead",
  Serializable: "Serializable"
});
var defineExtension = runtime2.Extensions.defineExtension;

// generated/prisma/client.ts
globalThis["__dirname"] = path.dirname(fileURLToPath(import.meta.url));
var PrismaClient = getPrismaClientClass();

// src/lib/prisma.ts
var connectionString = `${process.env.DATABASE_URL}`;
var adapter = new PrismaPg({ connectionString });
var prisma = new PrismaClient({ adapter });

// src/utils/jwt.ts
import jwt from "jsonwebtoken";
var createToken = (payload, secret, { expiresIn }) => {
  const token = jwt.sign(payload, secret, { expiresIn });
  return token;
};
var vefifyToken = (token, secret) => {
  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded === "string") {
      return { success: false, message: "Invalid token payload" };
    }
    return {
      success: true,
      data: decoded
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Invalid token",
      error
    };
  }
};
var decodedToken = (token) => {
  return jwt.decode(token);
};
var verifyToken = vefifyToken;
var jwtUtils = {
  createToken,
  vefifyToken,
  verifyToken,
  decodedToken
};

// src/utils/cookie.ts
var isProd = envVars.NODE_ENV === "production";
var SESSION_COOKIE_NAME = "better-auth.session_token";
var SECURE_SESSION_COOKIE_NAME = "__Secure-better-auth.session_token";
var getBetterAuthSessionToken = (req) => {
  return req.cookies?.[SESSION_COOKIE_NAME] || req.cookies?.[SECURE_SESSION_COOKIE_NAME];
};
var betterAuthSessionCookieName = isProd ? SECURE_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME;
var setCookie = (res, key, value, options) => {
  res.cookie(key, value, options);
};
var getCookie = (req, key) => {
  return req.cookies?.[key];
};
var clearCookie = (res, key, options) => {
  res.clearCookie(key, options);
};
var cookieUtils = {
  setCookie,
  getCookie,
  clearCookie,
  getBetterAuthSessionToken,
  betterAuthSessionCookieName
};

// src/middleware/checkAuth.ts
var denyReadOnly = (req, _res, next) => {
  if (req.user?.readOnly) {
    return next(
      new AppError_default(
        status.FORBIDDEN,
        "Demo admin is read-only. Sign in with the full-access admin account to make changes."
      )
    );
  }
  return next();
};
function extractAccessToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return cookieUtils.getCookie(req, "accessToken");
}
var checkAuth = (...allowedRoles) => async (req, _res, next) => {
  try {
    const accessToken = extractAccessToken(req);
    if (!accessToken) {
      throw new AppError_default(status.UNAUTHORIZED, "Unauthorized access! Please log in to continue.");
    }
    const verifiedToken = jwtUtils.vefifyToken(accessToken, envVars.ACCESS_TOKEN_SECRET);
    if (!verifiedToken.success || !verifiedToken.data) {
      throw new AppError_default(status.UNAUTHORIZED, "Unauthorized access! Access token is invalid or expired.");
    }
    const payload = verifiedToken.data;
    if (!payload.userId || payload.tokenType && payload.tokenType !== "access") {
      throw new AppError_default(status.UNAUTHORIZED, "Unauthorized access! Access token is invalid or expired.");
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        appRole: true,
        banned: true,
        readOnly: true
      }
    });
    if (!user) {
      throw new AppError_default(status.UNAUTHORIZED, "Unauthorized access! User account not found.");
    }
    if (user.banned) {
      throw new AppError_default(
        status.FORBIDDEN,
        "This account has been blocked. Contact support@availcore.com for help."
      );
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(user.appRole)) {
      throw new AppError_default(
        status.FORBIDDEN,
        `Forbidden! This resource requires one of: [${allowedRoles.join(", ")}].`
      );
    }
    req.user = {
      userId: user.id,
      role: user.appRole,
      email: user.email,
      name: user.name,
      readOnly: user.readOnly
    };
    next();
  } catch (error) {
    next(error);
  }
};

// src/middleware/validateRequest.ts
var validateRequest = (schema) => {
  return async (req, _res, next) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body ?? {},
        params: req.params ?? {},
        query: req.query ?? {},
        cookies: req.cookies ?? {}
      });
      if (parsed.body !== void 0) {
        req.body = parsed.body;
      }
      if (parsed.params !== void 0) {
        Object.defineProperty(req, "params", {
          value: parsed.params,
          writable: true,
          configurable: true
        });
      }
      if (parsed.query !== void 0) {
        Object.defineProperty(req, "query", {
          value: parsed.query,
          writable: true,
          configurable: true
        });
      }
      if (parsed.cookies !== void 0) {
        req.cookies = parsed.cookies;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};

// src/modules/admin/admin.controller.ts
import status3 from "http-status";

// src/utils/catchAsync.ts
var catchAsync = (fn) => {
  return async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (error) {
      next(error);
    }
  };
};

// src/utils/sendResponse.ts
var sendResponse = (res, responseData) => {
  res.status(responseData.status).json({
    success: responseData.success,
    message: responseData.message,
    data: responseData.data,
    ...responseData.meta ? { meta: responseData.meta } : {}
  });
};

// src/modules/admin/admin.service.ts
import status2 from "http-status";

// src/utils/mappers.ts
var iso = (date) => date.toISOString();
function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.appRole,
    phone: user.phone,
    address: user.address,
    image: user.image ?? "",
    isBlocked: user.banned,
    twoFactorEnabled: user.twoFactorEnabled,
    emailVerified: user.emailVerified,
    createdAt: iso(user.createdAt),
    businessName: user.businessName ?? void 0,
    bio: user.bio ?? void 0,
    rating: user.rating ?? void 0,
    jobsDone: user.jobsDone > 0 ? user.jobsDone : void 0,
    since: user.since ?? void 0,
    readOnly: user.readOnly ? true : void 0,
    isDemo: user.isDemo ? true : void 0
  };
}
function toCategorySummary(category) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    tagline: category.tagline
  };
}
function toCategory(category) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    tagline: category.tagline,
    description: category.description ?? "",
    image: category.image ?? "",
    isActive: category.isActive
  };
}
function toProviderSummary(user) {
  return {
    id: user.id,
    name: user.name,
    businessName: user.businessName ?? void 0,
    bio: user.bio ?? void 0,
    rating: user.rating ?? void 0,
    jobsDone: user.jobsDone > 0 ? user.jobsDone : void 0,
    since: user.since ?? void 0,
    image: user.image ?? "",
    phone: user.phone
  };
}
function toService(service) {
  const dto = {
    id: service.id,
    title: service.title,
    slug: service.slug,
    description: service.description,
    price: Number(service.price),
    duration: service.duration,
    image: service.image ?? "",
    categoryId: service.categoryId,
    providerId: service.providerId,
    areas: service.areas,
    status: service.status,
    highlights: service.highlights,
    createdAt: iso(service.createdAt),
    updatedAt: iso(service.updatedAt)
  };
  if (service.category) dto.category = toCategorySummary(service.category);
  if (service.provider) dto.provider = toProviderSummary(service.provider);
  return dto;
}
function parseTimeline(value) {
  if (!Array.isArray(value)) return [];
  const events = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const record = item;
    if (typeof record.status !== "string" || typeof record.label !== "string" || typeof record.at !== "string") {
      continue;
    }
    const event = {
      status: record.status,
      label: record.label,
      at: record.at
    };
    if (typeof record.note === "string" && record.note.length > 0) event.note = record.note;
    events.push(event);
  }
  return events;
}
function toPayment(payment) {
  const dto = {
    id: payment.id,
    ref: payment.ref,
    bookingId: payment.bookingId,
    customerId: payment.customerId,
    providerId: payment.providerId,
    amount: Number(payment.amount),
    status: payment.status,
    method: payment.paymentMethod ?? "\u2014",
    stripeRef: payment.transactionId ?? "",
    refundState: payment.refundState,
    createdAt: iso(payment.createdAt),
    updatedAt: iso(payment.updatedAt)
  };
  if (payment.paidAt) dto.paidAt = iso(payment.paidAt);
  if (payment.refundRequestedAt) dto.refundRequestedAt = iso(payment.refundRequestedAt);
  if (payment.refundedAt) dto.refundedAt = iso(payment.refundedAt);
  if (payment.booking) dto.booking = toBookingSummary(payment.booking);
  return dto;
}
function toBookingSummary(booking) {
  return {
    id: booking.id,
    ref: booking.ref,
    serviceTitle: booking.serviceTitle,
    serviceImage: booking.serviceImage ?? "",
    categoryId: booking.categoryId,
    customerName: booking.customerName,
    customerPhone: booking.customerPhone,
    providerName: booking.providerName,
    scheduledAt: iso(booking.scheduledAt),
    duration: booking.duration,
    address: booking.address,
    notes: booking.notes,
    amount: Number(booking.amount),
    status: booking.status,
    createdAt: iso(booking.createdAt)
  };
}
function toBooking(booking) {
  const dto = {
    id: booking.id,
    ref: booking.ref,
    customerId: booking.customerId,
    providerId: booking.providerId,
    serviceId: booking.serviceId ?? "",
    categoryId: booking.categoryId,
    serviceTitle: booking.serviceTitle,
    serviceImage: booking.serviceImage ?? "",
    providerName: booking.providerName,
    customerName: booking.customerName,
    customerPhone: booking.customerPhone,
    scheduledAt: iso(booking.scheduledAt),
    duration: booking.duration,
    address: booking.address,
    notes: booking.notes,
    amount: Number(booking.amount),
    status: booking.status,
    createdAt: iso(booking.createdAt),
    updatedAt: iso(booking.updatedAt),
    timeline: parseTimeline(booking.timeline)
  };
  if (booking.rejectionNote) dto.rejectionNote = booking.rejectionNote;
  if (booking.payment) dto.payment = toPayment(booking.payment);
  return dto;
}

// src/utils/timeline.ts
function appendTimeline(current, event) {
  const events = parseTimeline(current);
  events.push(event);
  return events;
}
function initialTimeline(nowIso) {
  const events = [{ status: "CREATED", label: "Booking requested", at: nowIso }];
  return events;
}

// src/utils/period.ts
function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
function buildMonthlySeries(entries, months = 6) {
  const now = /* @__PURE__ */ new Date();
  const buckets = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    buckets.push({
      key: monthKey(date),
      label: new Intl.DateTimeFormat("en-GB", { month: "short" }).format(date),
      value: 0
    });
  }
  const index = new Map(buckets.map((bucket, i) => [bucket.key, i]));
  for (const entry of entries) {
    const date = entry.date instanceof Date ? entry.date : new Date(entry.date);
    if (Number.isNaN(date.getTime())) continue;
    const position = index.get(monthKey(date));
    if (position === void 0) continue;
    buckets[position].value += entry.value;
  }
  return buckets.map(({ label, value }) => ({ label, value: Math.round(value) }));
}
function isSameMonth(value, reference = /* @__PURE__ */ new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return date.getFullYear() === reference.getFullYear() && date.getMonth() === reference.getMonth();
}
var sum = (values) => values.reduce((total, value) => total + value, 0);

// src/modules/admin/admin.service.ts
var BOOKING_STATUS_ORDER = [
  "PENDING",
  "ACCEPTED",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED"
];
var serviceInclude = {
  category: true,
  provider: true,
  _count: { select: { bookings: true } }
};
var paymentInclude = { booking: true };
var bookingInclude = { payment: true };
var metaOf = (page2, limit2, total) => ({
  page: page2,
  limit: limit2,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit2))
});
var getOverview = async () => {
  const [users, services, bookings, payments] = await Promise.all([
    prisma.user.findMany({
      select: { appRole: true, banned: true, createdAt: true }
    }),
    prisma.service.findMany({ select: { status: true, createdAt: true } }),
    prisma.booking.findMany({ include: bookingInclude, orderBy: { createdAt: "desc" } }),
    prisma.payment.findMany({ include: paymentInclude, orderBy: { createdAt: "desc" } })
  ]);
  const customers = users.filter((user) => user.appRole === "CUSTOMER").length;
  const providers = users.filter((user) => user.appRole === "PROVIDER").length;
  const admins = users.filter((user) => user.appRole === "ADMIN").length;
  const blocked = users.filter((user) => user.banned).length;
  const activeServices = services.filter((service) => service.status === "ACTIVE").length;
  const monthBookings = bookings.filter((booking) => isSameMonth(booking.createdAt)).length;
  const paidPayments = payments.filter((payment) => payment.status === "PAID");
  const paidVolume = paidPayments.reduce((total, payment) => total + Number(payment.amount), 0);
  const refunded = payments.filter((payment) => payment.status === "REFUNDED");
  const refundedTotal = refunded.reduce((total, payment) => total + Number(payment.amount), 0);
  const refundRequests = payments.filter((payment) => payment.refundState === "REQUESTED").sort(
    (a, b) => (b.refundRequestedAt ?? b.updatedAt).getTime() - (a.refundRequestedAt ?? a.updatedAt).getTime()
  );
  const statusCounts = BOOKING_STATUS_ORDER.map((bookingStatus) => ({
    status: bookingStatus,
    count: bookings.filter((booking) => booking.status === bookingStatus).length
  }));
  const maxStatus = Math.max(1, ...statusCounts.map((item) => item.count));
  return {
    totals: { users: users.length, customers, providers, admins, blocked },
    services: { total: services.length, active: activeServices },
    bookingsTotal: bookings.length,
    monthBookings,
    paidVolume,
    paidCount: paidPayments.length,
    refundedTotal,
    refundedCount: refunded.length,
    refundRequests: refundRequests.map(toPayment),
    statusCounts,
    maxStatus,
    series: buildMonthlySeries(
      bookings.map((booking) => ({ date: booking.createdAt, value: 1 })),
      6
    ),
    revenueSeries: buildMonthlySeries(
      paidPayments.map((payment) => ({
        date: payment.paidAt ?? payment.updatedAt,
        value: Number(payment.amount)
      })),
      6
    ),
    recentBookings: bookings.slice(0, 6).map(toBooking),
    recentPayments: payments.slice(0, 6).map(toPayment)
  };
};
var listUsers = async (query) => {
  const where = {};
  if (query.role) where.appRole = query.role;
  if (query.blocked !== void 0) where.banned = query.blocked;
  if (query.search) {
    const search = query.search;
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
      { businessName: { contains: search, mode: "insensitive" } }
    ];
  }
  const skip = (query.page - 1) * query.limit;
  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.limit,
      include: {
        _count: { select: { customerBookings: true, providerBookings: true, services: true } }
      }
    })
  ]);
  const ids = users.map((user) => user.id);
  const spentGroups = ids.length ? await prisma.payment.groupBy({
    by: ["customerId"],
    where: { customerId: { in: ids }, status: "PAID" },
    _sum: { amount: true }
  }) : [];
  const spentByUser = new Map(spentGroups.map((group) => [group.customerId, Number(group._sum.amount ?? 0)]));
  const items = users.map((user) => ({
    ...toPublicUser(user),
    bookingsCount: user._count.customerBookings + user._count.providerBookings,
    servicesCount: user._count.services,
    totalSpent: spentByUser.get(user.id) ?? 0
  }));
  return { items, meta: metaOf(query.page, query.limit, total) };
};
var updateUserRole = async (actorId, userId, role) => {
  if (actorId === userId) {
    throw new AppError_default(status2.BAD_REQUEST, "You cannot change your own role.");
  }
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) throw new AppError_default(status2.NOT_FOUND, "User not found.");
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { appRole: role, role: role === "ADMIN" ? "admin" : "user" }
  });
  const [bookingsCount, servicesCount, spent] = await Promise.all([
    prisma.booking.count({ where: { OR: [{ customerId: userId }, { providerId: userId }] } }),
    prisma.service.count({ where: { providerId: userId } }),
    prisma.payment.aggregate({ where: { customerId: userId, status: "PAID" }, _sum: { amount: true } })
  ]);
  return {
    ...toPublicUser(updated),
    bookingsCount,
    servicesCount,
    totalSpent: Number(spent._sum.amount ?? 0)
  };
};
var setUserBlocked = async (actorId, userId, blocked) => {
  if (actorId === userId) {
    throw new AppError_default(status2.BAD_REQUEST, "You cannot block your own account.");
  }
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) throw new AppError_default(status2.NOT_FOUND, "User not found.");
  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.user.update({
      where: { id: userId },
      data: {
        banned: blocked,
        banReason: blocked ? "Blocked by AvailCore admin" : null,
        banExpires: null
      }
    });
    if (blocked) {
      await tx.session.deleteMany({ where: { userId } });
    }
    return next;
  });
  const [bookingsCount, servicesCount, spent] = await Promise.all([
    prisma.booking.count({ where: { OR: [{ customerId: userId }, { providerId: userId }] } }),
    prisma.service.count({ where: { providerId: userId } }),
    prisma.payment.aggregate({ where: { customerId: userId, status: "PAID" }, _sum: { amount: true } })
  ]);
  return {
    ...toPublicUser(updated),
    bookingsCount,
    servicesCount,
    totalSpent: Number(spent._sum.amount ?? 0)
  };
};
var listServices = async (query) => {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.providerId) where.providerId = query.providerId;
  if (query.search) {
    const search = query.search;
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { provider: { name: { contains: search, mode: "insensitive" } } },
      { provider: { businessName: { contains: search, mode: "insensitive" } } }
    ];
  }
  const skip = (query.page - 1) * query.limit;
  const [total, services] = await prisma.$transaction([
    prisma.service.count({ where }),
    prisma.service.findMany({
      where,
      include: serviceInclude,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.limit
    })
  ]);
  const items = services.map((service) => ({
    ...toService(service),
    bookingsCount: service._count.bookings
  }));
  return { items, meta: metaOf(query.page, query.limit, total) };
};
var setServiceStatus = async (serviceId, nextStatus) => {
  const existing = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!existing) throw new AppError_default(status2.NOT_FOUND, "Service not found.");
  const service = await prisma.service.update({
    where: { id: serviceId },
    data: { status: nextStatus },
    include: serviceInclude
  });
  return { ...toService(service), bookingsCount: service._count.bookings };
};
var listBookings = async (query) => {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.customerId) where.customerId = query.customerId;
  if (query.providerId) where.providerId = query.providerId;
  if (query.serviceId) where.serviceId = query.serviceId;
  if (query.search) {
    const search = query.search;
    where.OR = [
      { ref: { contains: search, mode: "insensitive" } },
      { serviceTitle: { contains: search, mode: "insensitive" } },
      { customerName: { contains: search, mode: "insensitive" } },
      { providerName: { contains: search, mode: "insensitive" } },
      { address: { contains: search, mode: "insensitive" } }
    ];
  }
  const skip = (query.page - 1) * query.limit;
  const [total, bookings] = await prisma.$transaction([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      include: bookingInclude,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.limit
    })
  ]);
  return { items: bookings.map(toBooking), meta: metaOf(query.page, query.limit, total) };
};
var listPayments = async (query) => {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.refundState) where.refundState = query.refundState;
  if (query.bookingId) where.bookingId = query.bookingId;
  if (query.search) {
    const search = query.search;
    where.OR = [
      { ref: { contains: search, mode: "insensitive" } },
      { transactionId: { contains: search, mode: "insensitive" } },
      { booking: { ref: { contains: search, mode: "insensitive" } } },
      { booking: { serviceTitle: { contains: search, mode: "insensitive" } } },
      { booking: { customerName: { contains: search, mode: "insensitive" } } },
      { booking: { providerName: { contains: search, mode: "insensitive" } } }
    ];
  }
  const skip = (query.page - 1) * query.limit;
  const [total, payments] = await prisma.$transaction([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      include: paymentInclude,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.limit
    })
  ]);
  return { items: payments.map(toPayment), meta: metaOf(query.page, query.limit, total) };
};
var markRefundDone = async (paymentId) => {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: paymentInclude
  });
  if (!payment) throw new AppError_default(status2.NOT_FOUND, "Payment not found.");
  if (payment.refundState !== "REQUESTED") {
    throw new AppError_default(status2.BAD_REQUEST, "This payment has no pending refund request.");
  }
  const now = /* @__PURE__ */ new Date();
  const nowIso = now.toISOString();
  const amountLabel = Number(payment.amount).toLocaleString("en-US");
  const updated = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        refundState: "REFUNDED",
        status: "REFUNDED",
        refundedAt: now,
        updatedAt: now
      }
    });
    if (payment.booking) {
      await tx.booking.update({
        where: { id: payment.booking.id },
        data: {
          timeline: appendTimeline(payment.booking.timeline, {
            status: "CANCELLED",
            label: "Refund processed",
            at: nowIso,
            note: `Manual refund of \u09F3${amountLabel} completed by AvailCore.`
          })
        }
      });
    }
    return tx.payment.findUniqueOrThrow({ where: { id: payment.id }, include: paymentInclude });
  });
  return toPayment(updated);
};
var adminService = {
  getOverview,
  listUsers,
  updateUserRole,
  setUserBlocked,
  listServices,
  setServiceStatus,
  listBookings,
  listPayments,
  markRefundDone
};

// src/modules/admin/admin.controller.ts
var overview = catchAsync(async (_req, res) => {
  const data = await adminService.getOverview();
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: "Admin overview retrieved successfully.",
    data
  });
});
var listUsers2 = catchAsync(async (req, res) => {
  const result = await adminService.listUsers(req.query);
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: "Users retrieved successfully.",
    data: result.items,
    meta: result.meta
  });
});
var updateUserRole2 = catchAsync(async (req, res) => {
  const { role } = req.body;
  const user = await adminService.updateUserRole(req.user.userId, String(req.params.id), role);
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: `Role updated to ${role}.`,
    data: user
  });
});
var setUserBlocked2 = catchAsync(async (req, res) => {
  const { blocked } = req.body;
  const user = await adminService.setUserBlocked(req.user.userId, String(req.params.id), blocked);
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: blocked ? "User blocked. Their sessions were signed out." : "User unblocked.",
    data: user
  });
});
var listServices2 = catchAsync(async (req, res) => {
  const result = await adminService.listServices(req.query);
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: "Services retrieved successfully.",
    data: result.items,
    meta: result.meta
  });
});
var setServiceStatus2 = catchAsync(async (req, res) => {
  const { status: nextStatus } = req.body;
  const service = await adminService.setServiceStatus(String(req.params.id), nextStatus);
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: nextStatus === "ACTIVE" ? "Service activated." : "Service deactivated.",
    data: service
  });
});
var listBookings2 = catchAsync(async (req, res) => {
  const result = await adminService.listBookings(req.query);
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: "Bookings retrieved successfully.",
    data: result.items,
    meta: result.meta
  });
});
var listPayments2 = catchAsync(async (req, res) => {
  const result = await adminService.listPayments(req.query);
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: "Payments retrieved successfully.",
    data: result.items,
    meta: result.meta
  });
});
var markRefundDone2 = catchAsync(async (req, res) => {
  const payment = await adminService.markRefundDone(String(req.params.id));
  sendResponse(res, {
    status: status3.OK,
    success: true,
    message: "Refund marked as completed.",
    data: payment
  });
});
var adminController = {
  overview,
  listUsers: listUsers2,
  updateUserRole: updateUserRole2,
  setUserBlocked: setUserBlocked2,
  listServices: listServices2,
  setServiceStatus: setServiceStatus2,
  listBookings: listBookings2,
  listPayments: listPayments2,
  markRefundDone: markRefundDone2
};

// src/modules/admin/admin.validation.ts
import { z } from "zod";
var userIdParam = z.object({
  id: z.string().trim().min(1, "User identifier is required.")
});
var serviceIdParam = z.object({
  id: z.string().trim().min(1, "Service identifier is required.")
});
var paymentIdParam = z.object({
  id: z.string().trim().min(1, "Payment identifier is required.")
});
var page = z.coerce.number().int().min(1).optional().default(1);
var limit = z.coerce.number().int().min(1).max(50).optional().default(10);
var adminUsersQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().max(120).optional(),
    role: z.enum(["CUSTOMER", "PROVIDER", "ADMIN"]).optional(),
    blocked: z.preprocess(
      (value) => value === "true" ? true : value === "false" ? false : value,
      z.boolean().optional()
    ),
    page,
    limit
  })
});
var updateUserRoleSchema = z.object({
  params: userIdParam,
  body: z.object({
    role: z.enum(["CUSTOMER", "PROVIDER", "ADMIN"], {
      error: "Role must be CUSTOMER, PROVIDER or ADMIN."
    })
  })
});
var setUserBlockedSchema = z.object({
  params: userIdParam,
  body: z.object({
    blocked: z.boolean({ error: "blocked must be true or false." })
  })
});
var adminServicesQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().max(120).optional(),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    categoryId: z.string().trim().max(120).optional(),
    providerId: z.string().trim().max(120).optional(),
    page,
    limit
  })
});
var setServiceStatusSchema = z.object({
  params: serviceIdParam,
  body: z.object({
    status: z.enum(["ACTIVE", "INACTIVE"], {
      error: "Status must be ACTIVE or INACTIVE."
    })
  })
});
var adminBookingsQuerySchema = z.object({
  query: z.object({
    status: z.enum(["PENDING", "ACCEPTED", "PAID", "COMPLETED", "REJECTED", "CANCELLED"]).optional(),
    customerId: z.string().trim().max(120).optional(),
    providerId: z.string().trim().max(120).optional(),
    serviceId: z.string().trim().max(120).optional(),
    search: z.string().trim().max(120).optional(),
    page,
    limit
  })
});
var adminPaymentsQuerySchema = z.object({
  query: z.object({
    status: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
    refundState: z.enum(["NONE", "REQUESTED", "REFUNDED"]).optional(),
    bookingId: z.string().trim().max(120).optional(),
    search: z.string().trim().max(120).optional(),
    page,
    limit
  })
});
var adminPaymentIdParamSchema = z.object({
  params: paymentIdParam
});
var adminServiceIdParamSchema = z.object({
  params: serviceIdParam
});
var adminUserIdParamSchema = z.object({
  params: userIdParam
});

// src/modules/admin/admin.route.ts
var router = Router();
router.use(checkAuth(AppRole.ADMIN));
router.get("/overview", adminController.overview);
router.get("/users", validateRequest(adminUsersQuerySchema), adminController.listUsers);
router.patch(
  "/users/:id/role",
  denyReadOnly,
  validateRequest(updateUserRoleSchema),
  adminController.updateUserRole
);
router.patch(
  "/users/:id/block",
  denyReadOnly,
  validateRequest(setUserBlockedSchema),
  adminController.setUserBlocked
);
router.get("/services", validateRequest(adminServicesQuerySchema), adminController.listServices);
router.patch(
  "/services/:id/status",
  denyReadOnly,
  validateRequest(setServiceStatusSchema),
  adminController.setServiceStatus
);
router.get("/bookings", validateRequest(adminBookingsQuerySchema), adminController.listBookings);
router.get("/payments", validateRequest(adminPaymentsQuerySchema), adminController.listPayments);
router.post(
  "/payments/:id/refund-done",
  denyReadOnly,
  validateRequest(adminPaymentIdParamSchema),
  adminController.markRefundDone
);
var adminRouter = router;

// src/modules/auth/auth.route.ts
import { Router as Router2 } from "express";

// src/modules/auth/auth.controller.ts
import status6 from "http-status";

// src/utils/token.ts
var isProd2 = envVars.NODE_ENV === "production";
var baseCookieOptions = {
  httpOnly: true,
  secure: isProd2,
  sameSite: isProd2 ? "none" : "lax",
  path: "/"
};
var createAccessToken = (payload) => {
  return jwtUtils.createToken(payload, envVars.ACCESS_TOKEN_SECRET, {
    expiresIn: envVars.ACCESS_TOKEN_EXPIRES_IN
  });
};
var createRefreshToken = (payload) => {
  return jwtUtils.createToken(payload, envVars.REFRESH_TOKEN_SECRET, {
    expiresIn: envVars.REFRESH_TOKEN_EXPIRES_IN
  });
};
var setAccessTokenCookie = (res, token) => {
  cookieUtils.setCookie(res, "accessToken", token, {
    ...baseCookieOptions,
    maxAge: 60 * 60 * 24 * 1e3
    // 1 day
  });
};
var setRefreshTokenCookie = (res, token) => {
  cookieUtils.setCookie(res, "refreshToken", token, {
    ...baseCookieOptions,
    maxAge: 60 * 60 * 24 * 7 * 1e3
    // 7 days
  });
};
var setBetterAuthSessionCookie = (res, token) => {
  cookieUtils.setCookie(res, cookieUtils.betterAuthSessionCookieName, token, {
    ...baseCookieOptions,
    maxAge: 60 * 60 * 24 * 1e3
    // 1 day
  });
};
var clearAuthCookies = (res) => {
  const options = { ...baseCookieOptions };
  cookieUtils.clearCookie(res, "accessToken", options);
  cookieUtils.clearCookie(res, "refreshToken", options);
  cookieUtils.clearCookie(res, cookieUtils.betterAuthSessionCookieName, options);
};
var tokenUtils = {
  createAccessToken,
  createRefreshToken,
  setAccessTokenCookie,
  setRefreshTokenCookie,
  setBetterAuthSessionCookie,
  clearAuthCookies,
  baseCookieOptions
};

// src/utils/session.ts
function issueSession(res, user) {
  const payload = {
    userId: user.id,
    role: user.appRole,
    email: user.email,
    name: user.name,
    tokenType: "access"
  };
  const accessToken = tokenUtils.createAccessToken(payload);
  const refreshToken = tokenUtils.createRefreshToken({ userId: user.id, tokenType: "refresh" });
  tokenUtils.setAccessTokenCookie(res, accessToken);
  tokenUtils.setRefreshTokenCookie(res, refreshToken);
  return { accessToken, refreshToken };
}
function clearSession(res) {
  tokenUtils.clearAuthCookies(res);
}
var secureCookiesEnabled = envVars.NODE_ENV === "production";

// src/modules/auth/auth.service.ts
import status5 from "http-status";

// src/utils/password.ts
import bcrypt from "bcryptjs";
var SALT_ROUNDS = 10;
async function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}
async function verifyPassword(plain, hash) {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}

// src/utils/otp.ts
import crypto from "crypto";
import status4 from "http-status";
function otpKey(purpose, email2) {
  return `${purpose}:${email2.trim().toLowerCase()}`;
}
function generateOtpCode() {
  return String(crypto.randomInt(1e5, 1e6));
}
async function issueOtp(db, purpose, email2) {
  const code = generateOtpCode();
  const key = otpKey(purpose, email2);
  const expiresAt = new Date(Date.now() + envVars.OTP_EXPIRES_MINUTES * 60 * 1e3);
  await db.otp.upsert({
    where: { key },
    create: { key, code, purpose, expiresAt },
    update: { code, purpose, expiresAt }
  });
  return code;
}
async function assertOtp(db, purpose, email2, code) {
  const key = otpKey(purpose, email2);
  const record = await db.otp.findUnique({ where: { key } });
  const invalidMessage = purpose === "RESET" ? "That reset code is incorrect or has expired." : "That verification code is incorrect or has expired.";
  if (!record || record.code !== code.trim() || record.expiresAt.getTime() < Date.now()) {
    throw new AppError_default(status4.BAD_REQUEST, invalidMessage);
  }
  return { key };
}
async function consumeOtp(db, key) {
  await db.otp.deleteMany({ where: { key } });
}

// src/utils/totp.ts
import crypto2 from "crypto";
var ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Encode(bytes) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = value << 8 | byte;
    bits += 8;
    while (bits >= 5) {
      output += ALPHABET[value >>> bits - 5 & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += ALPHABET[value << 5 - bits & 31];
  return output;
}
function base32Decode(secret) {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of clean) {
    const idx = ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = value << 5 | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push(value >>> bits - 8 & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}
function generateTotpSecret(length = 20) {
  return base32Encode(crypto2.randomBytes(length));
}
function generateTotp(secret, stepOffset = 0) {
  const key = base32Decode(secret);
  if (key.length === 0) return "";
  const counter = Math.floor(Date.now() / 1e3 / 30) + stepOffset;
  const buffer = Buffer.alloc(8);
  buffer.writeUInt32BE(0, 0);
  buffer.writeUInt32BE(counter, 4);
  const hmac = crypto2.createHmac("sha1", key).update(buffer).digest();
  const offset = hmac[hmac.length - 1] & 15;
  const binary = (hmac[offset] & 127) << 24 | hmac[offset + 1] << 16 | hmac[offset + 2] << 8 | hmac[offset + 3];
  return String(binary % 1e6).padStart(6, "0");
}
function verifyTotp(secret, code) {
  const clean = code.replace(/\D/g, "");
  if (clean.length !== 6) return false;
  for (const offset of [-1, 0, 1]) {
    if (generateTotp(secret, offset) === clean) return true;
  }
  return false;
}
function buildOtpauthUrl(secret, email2, issuer = "AvailCore") {
  const label = encodeURIComponent(`${issuer}:${email2}`);
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30"
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

// src/utils/refs.ts
import crypto3 from "crypto";
var numericSuffix = (ref, prefix, fallback) => {
  if (!ref.startsWith(prefix)) return fallback;
  const parsed = Number(ref.slice(prefix.length));
  return Number.isFinite(parsed) ? parsed : fallback;
};
async function nextBookingRef(db) {
  const rows = await db.booking.findMany({ select: { ref: true } });
  const highest = rows.reduce((max, row) => Math.max(max, numericSuffix(row.ref, "AC-", 2400)), 2400);
  return `AC-${highest + 1}`;
}
async function nextPaymentRef(db) {
  const rows = await db.payment.findMany({ select: { ref: true } });
  const highest = rows.reduce((max, row) => Math.max(max, numericSuffix(row.ref, "PAY-", 9100)), 9100);
  return `PAY-${Math.max(highest + 1, 9101 + rows.length)}`;
}
function shortId(prefix) {
  return `${prefix}-${crypto3.randomUUID().slice(0, 8)}`;
}
function stripePaymentIntentId() {
  return `pi_3Q${crypto3.randomUUID().replace(/-/g, "").slice(0, 10)}`;
}

// src/utils/mailer.ts
import nodemailer from "nodemailer";
var transporter = null;
var verified = false;
function isEmailConfigured() {
  const smtp = envVars.EMAIL_SENDER;
  return Boolean(smtp.SMTP_USER && smtp.SMTP_PASS);
}
function fromAddress() {
  const smtp = envVars.EMAIL_SENDER;
  if (smtp.SMTP_FROM) return smtp.SMTP_FROM;
  return `AvailCore <${smtp.SMTP_USER}>`;
}
function getTransporter() {
  if (transporter) return transporter;
  const smtp = envVars.EMAIL_SENDER;
  const port = Number(smtp.SMTP_PORT) || 465;
  const host = smtp.SMTP_HOST || "smtp.gmail.com";
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    // 465 = implicit TLS (Gmail app password), 587 = STARTTLS
    auth: {
      user: smtp.SMTP_USER,
      pass: smtp.SMTP_PASS
    },
    connectionTimeout: 12e3,
    greetingTimeout: 12e3,
    socketTimeout: 2e4
  });
  return transporter;
}
async function sendMail(input) {
  if (!isEmailConfigured()) {
    return { delivered: false, skipped: true };
  }
  try {
    const mailer = getTransporter();
    if (!verified) {
      await mailer.verify();
      verified = true;
    }
    await mailer.sendMail({
      from: fromAddress(),
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text
    });
    return { delivered: true, skipped: false };
  } catch (error) {
    verified = false;
    transporter = null;
    const message2 = error instanceof Error ? error.message : "Unknown SMTP error";
    console.error(`[mail] Failed to send "${input.subject}" to ${input.to}: ${message2}`);
    return { delivered: false, skipped: false, error: message2 };
  }
}
function exposesDevCode(result) {
  return !result.delivered && envVars.NODE_ENV !== "production";
}

// src/utils/emailTemplates.ts
var BRAND = {
  navy: "#061326",
  blue: "#1d4ed8",
  blueSoft: "#eff6ff",
  blueLine: "#c7d7fe",
  ink: "#0f172a",
  muted: "#5b6b84",
  line: "#e3e9f2",
  canvas: "#f4f7fb",
  success: "#047857"
};
function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function greetingName(name) {
  const first = (name ?? "").trim().split(/\s+/)[0];
  return first || "there";
}
function renderLayout(input) {
  const accent = input.accent ?? BRAND.blue;
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(input.heading)}</title>
</head>
<body style="margin:0;padding:0;width:100%;background:${BRAND.canvas};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND.ink};">
  <div style="display:none;font-size:1px;color:${BRAND.canvas};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(input.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.canvas};margin:0;padding:0;width:100%;">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;margin:0 auto;background:#ffffff;border:1px solid ${BRAND.line};border-radius:20px;overflow:hidden;box-shadow:0 12px 32px rgba(6,19,38,0.08);">
          <!-- Header -->
          <tr>
            <td style="background:${BRAND.navy};padding:22px 32px;" align="left">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#60a5fa;margin-right:8px;vertical-align:middle;"></span>AvailCore
                  </td>
                  <td align="right" style="font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#93c5fd;white-space:nowrap;">Home services</td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Blueprint accent bar -->
          <tr>
            <td style="height:4px;background:${accent};font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:36px 32px 28px 32px;">
              <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${accent};">${escapeHtml(input.eyebrow)}</p>
              <h1 style="margin:0 0 12px 0;font-size:26px;line-height:1.22;font-weight:800;letter-spacing:-0.02em;color:${BRAND.ink};">${escapeHtml(input.heading)}</h1>
              <p style="margin:0;font-size:15px;line-height:1.65;color:${BRAND.muted};">${input.intro}</p>

              <!-- OTP code -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 18px 0;">
                <tr>
                  <td align="center" style="background:${BRAND.blueSoft};border:1px dashed ${BRAND.blueLine};border-radius:16px;padding:22px 12px;">
                    <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${BRAND.muted};">Your 6-digit code</p>
                    <p style="margin:0;font-size:38px;line-height:1.1;font-weight:800;letter-spacing:0.32em;color:${BRAND.navy};font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;padding-left:0.32em;">${escapeHtml(input.code)}</p>
                    <p style="margin:10px 0 0 0;font-size:12px;color:${BRAND.muted};">${escapeHtml(input.expiryLabel)}</p>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:${BRAND.muted};">${escapeHtml(input.hint)}</p>

              <!-- Security note -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;">
                <tr>
                  <td style="background:#f8fafc;border-left:3px solid ${accent};border-radius:10px;padding:14px 16px;">
                    <p style="margin:0;font-size:13px;line-height:1.6;color:${BRAND.muted};">
                      <strong style="color:${BRAND.ink};font-weight:700;">Security note:</strong> ${escapeHtml(input.securityNote)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Help row -->
          <tr>
            <td style="padding:0 32px 30px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${BRAND.line};">
                <tr>
                  <td style="padding-top:18px;font-size:13px;line-height:1.6;color:${BRAND.muted};">
                    Need a hand? Reply to this email or write to
                    <a href="mailto:support@availcore.com" style="color:${BRAND.blue};font-weight:600;text-decoration:none;">support@availcore.com</a>.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid ${BRAND.line};padding:20px 32px;" align="left">
              <p style="margin:0 0 4px 0;font-size:12px;font-weight:700;color:${BRAND.ink};">AvailCore</p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:${BRAND.muted};">
                Trusted home services in Dhaka, Bangladesh \xB7 Gulshan Avenue, Dhaka 1212
              </p>
              <p style="margin:8px 0 0 0;font-size:11px;line-height:1.6;color:#8a97ab;">
                This is an automated message about your AvailCore account. Please do not share this code with anyone.
              </p>
            </td>
          </tr>
        </table>
        <p style="margin:16px 0 0 0;font-size:11px;color:#8a97ab;">\xA9 ${(/* @__PURE__ */ new Date()).getFullYear()} AvailCore. All rights reserved.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
function verificationEmailTemplate(params) {
  const name = escapeHtml(greetingName(params.name));
  const expiryLabel = `This code expires in ${params.expiresMinutes} minutes.`;
  const subject = `${params.code} is your AvailCore verification code`;
  const html = renderLayout({
    preheader: `Use code ${params.code} to verify your AvailCore email. It expires in ${params.expiresMinutes} minutes.`,
    eyebrow: "Verify your email",
    heading: "Welcome to AvailCore",
    intro: `Hi ${name}, thanks for creating an account. Enter the code below to verify your email address and finish setting up your account.`,
    code: params.code,
    expiryLabel,
    hint: "Type this code into the verification screen. If the screen has closed, you can request a fresh code from the sign-in page.",
    securityNote: "AvailCore will never ask for this code by phone, chat or email reply. If you did not create an account, you can ignore this message.",
    accent: BRAND.blue
  });
  const text = [
    `Hi ${greetingName(params.name)},`,
    "",
    `Your AvailCore verification code is: ${params.code}`,
    `${expiryLabel}`,
    "",
    "Enter this code on the verification screen to activate your account.",
    "AvailCore will never ask for this code by phone, chat or email reply.",
    "If you did not create an account, you can ignore this message.",
    "",
    "Need help? support@availcore.com",
    "AvailCore \xB7 Gulshan Avenue, Dhaka 1212, Bangladesh"
  ].join("\n");
  return { subject, html, text };
}
function passwordResetEmailTemplate(params) {
  const name = escapeHtml(greetingName(params.name));
  const expiryLabel = `This code expires in ${params.expiresMinutes} minutes.`;
  const subject = `${params.code} is your AvailCore password reset code`;
  const html = renderLayout({
    preheader: `Reset your AvailCore password with code ${params.code}. It expires in ${params.expiresMinutes} minutes.`,
    eyebrow: "Password reset",
    heading: "Reset your password",
    intro: `Hi ${name}, we received a request to reset the password for your AvailCore account. Enter the code below on the reset page to choose a new password.`,
    code: params.code,
    expiryLabel,
    hint: "For your safety, this code can only be used once. After you set a new password, all other sessions will be signed out.",
    securityNote: "If you did not ask to reset your password, ignore this email \u2014 your current password will stay the same. Consider changing it if you notice unusual activity.",
    accent: "#d97706"
  });
  const text = [
    `Hi ${greetingName(params.name)},`,
    "",
    `Your AvailCore password reset code is: ${params.code}`,
    `${expiryLabel}`,
    "",
    "Enter this code on the reset page to choose a new password. It can only be used once.",
    "If you did not request a password reset, ignore this email \u2014 your password will not change.",
    "",
    "Need help? support@availcore.com",
    "AvailCore \xB7 Gulshan Avenue, Dhaka 1212, Bangladesh"
  ].join("\n");
  return { subject, html, text };
}

// src/modules/auth/auth.service.ts
var demoCredentials = (role) => {
  const demo = envVars.DEMO_AUTH;
  if (role === "ADMIN") return { email: demo.ADMIN_EMAIL, password: demo.ADMIN_PASSWORD };
  if (role === "PROVIDER") return { email: demo.PROVIDER_EMAIL, password: demo.PROVIDER_PASSWORD };
  return { email: demo.CUSTOMER_EMAIL, password: demo.CUSTOMER_PASSWORD };
};
var GOOGLE_DEMO_EMAIL = "arif.mahmud@gmail.com";
var findUserByEmail = (email2) => prisma.user.findFirst({
  where: { email: { equals: email2.trim().toLowerCase(), mode: "insensitive" } }
});
var sendVerificationCode = (email2, name, code) => sendMail({
  to: email2,
  ...verificationEmailTemplate({ name, code, expiresMinutes: envVars.OTP_EXPIRES_MINUTES })
});
var sendPasswordResetCode = (email2, name, code) => sendMail({
  to: email2,
  ...passwordResetEmailTemplate({ name, code, expiresMinutes: envVars.OTP_EXPIRES_MINUTES })
});
var register = async (input) => {
  const email2 = input.email.trim().toLowerCase();
  const existing = await findUserByEmail(email2);
  if (existing) {
    throw new AppError_default(
      status5.CONFLICT,
      "An account with this email already exists. Try signing in instead."
    );
  }
  const name = input.name.trim();
  const passwordHash = await hashPassword(input.password);
  const userId = shortId("u");
  const accountId = shortId("acc");
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        id: userId,
        name,
        email: email2,
        emailVerified: false,
        appRole: "CUSTOMER",
        // New registrations are always customers.
        role: "user",
        accounts: {
          create: {
            id: accountId,
            accountId: userId,
            providerId: "credential",
            password: passwordHash
          }
        }
      }
    });
    return created;
  });
  const code = await issueOtp(prisma, "EMAIL", email2);
  const delivery = await sendVerificationCode(email2, user.name, code);
  return { user: toPublicUser(user), code: exposesDevCode(delivery) ? code : "", delivered: delivery.delivered };
};
var resendVerificationOtp = async (emailInput) => {
  const email2 = emailInput.trim().toLowerCase();
  const user = await findUserByEmail(email2);
  if (!user) return { code: "", delivered: false };
  const code = await issueOtp(prisma, "EMAIL", email2);
  const delivery = await sendVerificationCode(email2, user.name, code);
  return { code: exposesDevCode(delivery) ? code : "", delivered: delivery.delivered };
};
var verifyEmail = async (input) => {
  const email2 = input.email.trim().toLowerCase();
  const { key } = await assertOtp(prisma, "EMAIL", email2, input.code);
  const user = await findUserByEmail(email2);
  if (!user) throw new AppError_default(status5.NOT_FOUND, "Account not found.");
  if (user.banned) {
    throw new AppError_default(
      status5.FORBIDDEN,
      "This account has been blocked. Contact support@availcore.com for help."
    );
  }
  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.user.update({
      where: { id: user.id },
      data: { emailVerified: true }
    });
    await consumeOtp(tx, key);
    return next;
  });
  return { user: toPublicUser(updated) };
};
var createPendingToken = (userId) => {
  const pendingToken = jwtUtils.createToken(
    { userId, tokenType: "2fa" },
    envVars.ACCESS_TOKEN_SECRET,
    { expiresIn: `${envVars.TOTP_PENDING_EXPIRES_MINUTES}m` }
  );
  const expiresAt = new Date(
    Date.now() + envVars.TOTP_PENDING_EXPIRES_MINUTES * 60 * 1e3
  ).toISOString();
  return { pendingToken, expiresAt };
};
var login = async (input) => {
  const email2 = input.email.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: { email: { equals: email2, mode: "insensitive" } },
    include: { accounts: { where: { providerId: "credential" } } }
  });
  const credential = user?.accounts[0];
  const passwordOk = user ? await verifyPassword(input.password, credential?.password) : false;
  if (!user || !passwordOk) {
    throw new AppError_default(status5.UNAUTHORIZED, "Incorrect email or password. Please try again.");
  }
  if (user.banned) {
    throw new AppError_default(
      status5.FORBIDDEN,
      "This account has been blocked. Contact support@availcore.com for help."
    );
  }
  if (!user.emailVerified) {
    const code = await issueOtp(prisma, "EMAIL", email2);
    const delivery = await sendVerificationCode(email2, user.name, code);
    return {
      status: "unverified",
      user: toPublicUser(user),
      code: exposesDevCode(delivery) ? code : "",
      delivered: delivery.delivered
    };
  }
  if (user.twoFactorEnabled) {
    const { pendingToken, expiresAt } = createPendingToken(user.id);
    return {
      status: "two-factor",
      user: toPublicUser(user),
      pendingToken,
      expiresAt
    };
  }
  return { status: "ok", user: toPublicUser(user) };
};
var demoLogin = async (role) => {
  const { email: email2, password: password2 } = demoCredentials(role);
  if (!email2 || !password2) {
    throw new AppError_default(
      status5.SERVICE_UNAVAILABLE,
      "Demo login is not configured. Add DEMO_ADMIN_*, DEMO_PROVIDER_* and DEMO_CUSTOMER_* to the server environment."
    );
  }
  const result = await login({ email: email2, password: password2 });
  if (result.status === "unverified") {
    throw new AppError_default(status5.FORBIDDEN, "Demo account email is not verified.");
  }
  if (result.status === "two-factor") {
    throw new AppError_default(status5.FORBIDDEN, "Demo account has two-factor authentication enabled.");
  }
  if (result.user.role !== role) {
    throw new AppError_default(status5.FORBIDDEN, "Demo account role does not match the requested role.");
  }
  return result.user;
};
var googleDemoLogin = async () => {
  const user = await findUserByEmail(GOOGLE_DEMO_EMAIL);
  if (!user) throw new AppError_default(status5.NOT_FOUND, "Google demo account is unavailable.");
  if (user.banned) {
    throw new AppError_default(status5.FORBIDDEN, "This demo account has been blocked.");
  }
  return user;
};
var verifyLoginTotp = async (input) => {
  const verified2 = jwtUtils.vefifyToken(input.pendingToken, envVars.ACCESS_TOKEN_SECRET);
  if (!verified2.success || !verified2.data) {
    throw new AppError_default(status5.UNAUTHORIZED, "Your sign-in attempt has expired. Please log in again.");
  }
  const payload = verified2.data;
  if (payload.tokenType !== "2fa" || !payload.userId) {
    throw new AppError_default(status5.UNAUTHORIZED, "Your sign-in attempt has expired. Please log in again.");
  }
  const userId = payload.userId;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError_default(status5.UNAUTHORIZED, "Your sign-in attempt has expired. Please log in again.");
  if (!user.twoFactorEnabled || !user.totpSecret) {
    throw new AppError_default(status5.BAD_REQUEST, "Authenticator is not configured for this account.");
  }
  if (user.banned) {
    throw new AppError_default(
      status5.FORBIDDEN,
      "This account has been blocked. Contact support@availcore.com for help."
    );
  }
  if (!verifyTotp(user.totpSecret, input.code)) {
    throw new AppError_default(
      status5.UNAUTHORIZED,
      "That code is not valid. Open your authenticator app and try again."
    );
  }
  return { user };
};
var forgotPassword = async (input) => {
  const email2 = input.email.trim().toLowerCase();
  const user = await findUserByEmail(email2);
  if (!user) return { code: void 0, delivered: false };
  const code = await issueOtp(prisma, "RESET", email2);
  const delivery = await sendPasswordResetCode(email2, user.name, code);
  return { code: exposesDevCode(delivery) ? code : void 0, delivered: delivery.delivered };
};
var verifyResetOtp = async (input) => {
  const email2 = input.email.trim().toLowerCase();
  await assertOtp(prisma, "RESET", email2, input.otp);
  const user = await findUserByEmail(email2);
  if (!user) throw new AppError_default(status5.NOT_FOUND, "Account not found.");
  return { valid: true };
};
var resetPassword = async (input) => {
  const email2 = input.email.trim().toLowerCase();
  const { key } = await assertOtp(prisma, "RESET", email2, input.otp);
  const user = await findUserByEmail(email2);
  if (!user) throw new AppError_default(status5.NOT_FOUND, "Account not found.");
  const passwordHash = await hashPassword(input.newPassword);
  await prisma.$transaction(async (tx) => {
    const account = await tx.account.findFirst({
      where: { userId: user.id, providerId: "credential" }
    });
    if (account) {
      await tx.account.update({ where: { id: account.id }, data: { password: passwordHash } });
    } else {
      await tx.account.create({
        data: {
          id: shortId("acc"),
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: passwordHash
        }
      });
    }
    await consumeOtp(tx, key);
    await tx.session.deleteMany({ where: { userId: user.id } });
  });
  return { success: true };
};
var getMe = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError_default(status5.NOT_FOUND, "Account not found.");
  if (user.banned) {
    throw new AppError_default(
      status5.FORBIDDEN,
      "This account has been blocked. Contact support@availcore.com for help."
    );
  }
  return toPublicUser(user);
};
var authService = {
  register,
  getMe,
  resendVerificationOtp,
  verifyEmail,
  login,
  demoLogin,
  googleDemoLogin,
  verifyLoginTotp,
  forgotPassword,
  verifyResetOtp,
  resetPassword
};

// src/modules/auth/auth.controller.ts
function sessionSubject(user) {
  return { id: user.id, appRole: user.role, email: user.email, name: user.name };
}
var register2 = catchAsync(async (req, res) => {
  const result = await authService.register(req.body);
  sendResponse(res, {
    status: status6.CREATED,
    success: true,
    message: "Account created. Enter the verification code we sent to your email.",
    data: result
  });
});
var resendOtp = catchAsync(async (req, res) => {
  const result = await authService.resendVerificationOtp(req.body.email);
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "A new verification code has been sent.",
    data: result
  });
});
var verifyEmail2 = catchAsync(async (req, res) => {
  const result = await authService.verifyEmail(req.body);
  const { accessToken } = issueSession(res, sessionSubject(result.user));
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "Email verified. Welcome to AvailCore!",
    data: { ...result, accessToken }
  });
});
var login2 = catchAsync(async (req, res) => {
  const result = await authService.login(req.body);
  let accessToken;
  if (result.status === "ok" || result.status === "unverified") {
    ({ accessToken } = issueSession(res, sessionSubject(result.user)));
  }
  const message2 = result.status === "ok" ? "Signed in successfully." : result.status === "two-factor" ? "Enter the 6-digit code from your authenticator app." : "Verify your email to finish signing in.";
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: message2,
    data: accessToken ? { ...result, accessToken } : result
  });
});
var demoLogin2 = catchAsync(async (req, res) => {
  const { role } = req.body;
  const user = await authService.demoLogin(role);
  const { accessToken } = issueSession(res, sessionSubject(user));
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: `Signed in to the ${role.toLowerCase()} demo account.`,
    data: { status: "ok", user, accessToken }
  });
});
var googleDemo = catchAsync(async (_req, res) => {
  const user = await authService.googleDemoLogin();
  const { accessToken } = issueSession(res, user);
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "Signed in with the Google demo account.",
    data: { status: "ok", user: toPublicUser(user), accessToken }
  });
});
var verifyTotp2 = catchAsync(async (req, res) => {
  const { user } = await authService.verifyLoginTotp(req.body);
  const { accessToken } = issueSession(res, user);
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "Two-factor verification complete.",
    data: { status: "ok", user: toPublicUser(user), accessToken }
  });
});
var forgotPassword2 = catchAsync(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "If an account exists for that email, a reset code has been sent.",
    data: result
  });
});
var verifyResetOtp2 = catchAsync(async (req, res) => {
  const result = await authService.verifyResetOtp(req.body);
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "Reset code verified.",
    data: result
  });
});
var resetPassword2 = catchAsync(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "Password updated. Sign in with your new password.",
    data: result
  });
});
var logout = catchAsync(async (_req, res) => {
  clearSession(res);
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "Signed out successfully.",
    data: { success: true }
  });
});
var me = catchAsync(async (req, res) => {
  const user = await authService.getMe(req.user.userId);
  sendResponse(res, {
    status: status6.OK,
    success: true,
    message: "Current account retrieved.",
    data: { user }
  });
});
var authController = {
  register: register2,
  resendOtp,
  verifyEmail: verifyEmail2,
  login: login2,
  demoLogin: demoLogin2,
  googleDemo,
  verifyTotp: verifyTotp2,
  forgotPassword: forgotPassword2,
  verifyResetOtp: verifyResetOtp2,
  resetPassword: resetPassword2,
  logout,
  me
};

// src/modules/auth/auth.validation.ts
import { z as z2 } from "zod";
var email = z2.string({ error: "Enter your email address." }).trim().min(1, "Enter your email address.").max(254, "That email address is too long.").email("That doesn't look like a valid email address.").transform((value) => value.toLowerCase());
var password = z2.string({ error: "Enter your password." }).min(8, "Use at least 8 characters.").max(72, "Keep your password under 72 characters.").regex(/[A-Za-z]/, "Include at least one letter.").regex(/\d/, "Include at least one number.");
var otpCode = z2.string({ error: "Enter the 6-digit code." }).trim().regex(/^\d{6}$/, "Enter the 6-digit code.");
var registerSchema = z2.object({
  body: z2.object({
    name: z2.string({ error: "Enter your full name." }).trim().min(2, "Enter your full name.").max(60, "Keep your name under 60 characters.").regex(/^[a-zA-Z\u0980-\u09FF\s.'-]+$/, "Use letters, spaces, apostrophes or hyphens only."),
    email,
    password
  })
});
var loginSchema = z2.object({
  body: z2.object({
    email,
    password: z2.string({ error: "Enter your password." }).min(1, "Enter your password.").max(72)
  })
});
var verifyEmailSchema = z2.object({
  body: z2.object({
    email,
    code: otpCode
  })
});
var resendOtpSchema = z2.object({
  body: z2.object({ email })
});
var demoLoginSchema = z2.object({
  body: z2.object({
    role: z2.enum(["CUSTOMER", "PROVIDER", "ADMIN"], {
      error: "Choose a demo role: CUSTOMER, PROVIDER or ADMIN."
    })
  })
});
var verifyTotpSchema = z2.object({
  body: z2.object({
    code: z2.string({ error: "Enter the 6-digit code from your authenticator app." }).trim().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."),
    // Short-lived token returned by POST /auth/login when 2FA is enabled.
    pendingToken: z2.string({ error: "Your sign-in attempt has expired. Please log in again." }).trim().min(1, "Your sign-in attempt has expired. Please log in again.")
  })
});
var forgotPasswordSchema = z2.object({
  body: z2.object({ email })
});
var verifyResetOtpSchema = z2.object({
  body: z2.object({
    email,
    otp: otpCode
  })
});
var resetPasswordSchema = z2.object({
  body: z2.object({
    email,
    otp: otpCode,
    newPassword: password
  })
});

// src/modules/auth/auth.route.ts
var router2 = Router2();
router2.post("/register", validateRequest(registerSchema), authController.register);
router2.post("/verify-email", validateRequest(verifyEmailSchema), authController.verifyEmail);
router2.post("/resend-otp", validateRequest(resendOtpSchema), authController.resendOtp);
router2.post("/login", validateRequest(loginSchema), authController.login);
router2.post("/demo-login", validateRequest(demoLoginSchema), authController.demoLogin);
router2.post("/google-demo", authController.googleDemo);
router2.post("/verify-totp", validateRequest(verifyTotpSchema), authController.verifyTotp);
router2.post("/forgot-password", validateRequest(forgotPasswordSchema), authController.forgotPassword);
router2.post("/verify-reset-otp", validateRequest(verifyResetOtpSchema), authController.verifyResetOtp);
router2.post("/reset-password", validateRequest(resetPasswordSchema), authController.resetPassword);
router2.post("/logout", authController.logout);
router2.get("/me", checkAuth(), authController.me);
var authRouter = router2;

// src/modules/bookings/bookings.route.ts
import { Router as Router3 } from "express";

// src/modules/bookings/bookings.controller.ts
import status8 from "http-status";

// src/modules/bookings/bookings.service.ts
import status7 from "http-status";
var bookingInclude2 = { payment: true };
var BUSY_STATUSES = ["ACCEPTED", "PAID"];
var OPEN_BOOKING_STATUSES = ["PENDING", "ACCEPTED", "PAID"];
var BOOKING_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED"
];
function orderByFor(sort) {
  switch (sort) {
    case "oldest":
      return [{ createdAt: "asc" }];
    case "scheduled-asc":
      return [{ scheduledAt: "asc" }];
    case "scheduled-desc":
      return [{ scheduledAt: "desc" }];
    case "newest":
    default:
      return [{ createdAt: "desc" }];
  }
}
var endOf = (start, durationMinutes) => start.getTime() + durationMinutes * 60 * 1e3;
async function findBookingRecord(idOrRef) {
  const booking = await prisma.booking.findFirst({
    where: { OR: [{ id: idOrRef }, { ref: idOrRef }] },
    include: bookingInclude2
  });
  if (!booking) throw new AppError_default(status7.NOT_FOUND, "Booking not found.");
  return booking;
}
async function findProviderOverlap(providerId, scheduledAt, duration, excludeBookingId) {
  const busy = await prisma.booking.findMany({
    where: {
      providerId,
      id: { not: excludeBookingId },
      status: { in: BUSY_STATUSES }
    },
    select: { id: true, ref: true, serviceTitle: true, scheduledAt: true, duration: true }
  });
  const start = scheduledAt.getTime();
  const end = endOf(scheduledAt, duration);
  return busy.find((other) => {
    const otherStart = other.scheduledAt.getTime();
    const otherEnd = endOf(other.scheduledAt, other.duration);
    return start < otherEnd && otherStart < end;
  });
}
var createBooking = async (customerId, input) => {
  const customer = await prisma.user.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError_default(status7.NOT_FOUND, "Account not found.");
  if (customer.banned) throw new AppError_default(status7.FORBIDDEN, "This account has been blocked.");
  if (customer.appRole !== "CUSTOMER") {
    throw new AppError_default(status7.FORBIDDEN, "Only customer accounts can book a service.");
  }
  if (!customer.phone.trim()) {
    throw new AppError_default(status7.BAD_REQUEST, "Add a phone number to your profile before booking.");
  }
  const address = input.address.trim();
  if (!address) {
    throw new AppError_default(status7.BAD_REQUEST, "Add the service address before booking.");
  }
  const service = await prisma.service.findUnique({
    where: { id: input.serviceId },
    include: { provider: true }
  });
  if (!service) throw new AppError_default(status7.NOT_FOUND, "This service no longer exists.");
  if (service.status !== "ACTIVE") {
    throw new AppError_default(status7.BAD_REQUEST, "This service is currently unavailable.");
  }
  if (service.provider.banned) {
    throw new AppError_default(status7.BAD_REQUEST, "This provider is currently unavailable.");
  }
  const when = new Date(input.scheduledAt);
  if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
    throw new AppError_default(status7.BAD_REQUEST, "Choose a date and time in the future.");
  }
  const booking = await prisma.$transaction(async (tx) => {
    const now = /* @__PURE__ */ new Date();
    const bookingId = shortId("b");
    const ref = await nextBookingRef(tx);
    const paymentRef = await nextPaymentRef(tx);
    await tx.booking.create({
      data: {
        id: bookingId,
        ref,
        customerId: customer.id,
        providerId: service.providerId,
        serviceId: service.id,
        categoryId: service.categoryId,
        serviceTitle: service.title,
        serviceImage: service.image,
        providerName: service.provider.businessName ?? service.provider.name,
        customerName: customer.name,
        customerPhone: customer.phone,
        scheduledAt: when,
        duration: service.duration,
        address,
        notes: input.notes?.trim() ?? "",
        amount: service.price,
        status: "PENDING",
        timeline: initialTimeline(now.toISOString()),
        createdAt: now,
        updatedAt: now
      }
    });
    await tx.payment.create({
      data: {
        id: `p-${bookingId}`,
        ref: paymentRef,
        bookingId,
        customerId: customer.id,
        providerId: service.providerId,
        amount: service.price,
        status: "PENDING",
        paymentMethod: "\u2014",
        gateway: "STRIPE",
        refundState: "NONE",
        createdAt: now,
        updatedAt: now
      }
    });
    return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: bookingInclude2 });
  });
  return toBooking(booking);
};
function scopeWhere(actor) {
  if (actor.role === "ADMIN") return {};
  if (actor.role === "PROVIDER") return { providerId: actor.userId };
  return { customerId: actor.userId };
}
var listBookings3 = async (actor, query) => {
  const where = { ...scopeWhere(actor) };
  if (query.status) where.status = query.status;
  if (query.serviceId) where.serviceId = query.serviceId;
  if (query.search) {
    const search = query.search;
    where.OR = [
      { ref: { contains: search, mode: "insensitive" } },
      { serviceTitle: { contains: search, mode: "insensitive" } },
      { customerName: { contains: search, mode: "insensitive" } },
      { providerName: { contains: search, mode: "insensitive" } },
      { address: { contains: search, mode: "insensitive" } }
    ];
  }
  const skip = (query.page - 1) * query.limit;
  const [total, bookings] = await prisma.$transaction([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      include: bookingInclude2,
      orderBy: orderByFor(query.sort),
      skip,
      take: query.limit
    })
  ]);
  return {
    items: bookings.map(toBooking),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit))
    }
  };
};
var getBooking = async (actor, idOrRef) => {
  const booking = await findBookingRecord(idOrRef);
  const canView = actor.role === "ADMIN" || booking.customerId === actor.userId || booking.providerId === actor.userId;
  if (!canView) throw new AppError_default(status7.FORBIDDEN, "You do not have access to this booking.");
  return toBooking(booking);
};
async function requireOwnedProviderBooking(providerId, idOrRef) {
  const provider = await prisma.user.findUnique({ where: { id: providerId } });
  if (!provider) throw new AppError_default(status7.NOT_FOUND, "Account not found.");
  if (provider.appRole !== "PROVIDER") {
    throw new AppError_default(status7.FORBIDDEN, "Provider access is required.");
  }
  const booking = await findBookingRecord(idOrRef);
  if (booking.providerId !== provider.id) {
    throw new AppError_default(status7.FORBIDDEN, "You can only manage your own bookings.");
  }
  return booking;
}
var acceptBooking = async (providerId, idOrRef) => {
  const booking = await requireOwnedProviderBooking(providerId, idOrRef);
  if (booking.status !== "PENDING") {
    throw new AppError_default(status7.BAD_REQUEST, "Only pending requests can be accepted.");
  }
  const provider = await prisma.user.findUniqueOrThrow({ where: { id: providerId } });
  const overlap = await findProviderOverlap(providerId, booking.scheduledAt, booking.duration, booking.id);
  if (overlap) {
    throw new AppError_default(
      status7.CONFLICT,
      `This job overlaps with ${overlap.ref} (${overlap.serviceTitle}). You cannot take overlapping bookings.`
    );
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      status: "ACCEPTED",
      timeline: appendTimeline(booking.timeline, {
        status: "ACCEPTED",
        label: `Accepted by ${provider.businessName ?? provider.name}`,
        at: nowIso
      })
    },
    include: bookingInclude2
  });
  return toBooking(updated);
};
var rejectBooking = async (providerId, idOrRef, noteInput) => {
  const booking = await requireOwnedProviderBooking(providerId, idOrRef);
  if (booking.status !== "PENDING") {
    throw new AppError_default(status7.BAD_REQUEST, "Only pending requests can be declined.");
  }
  const note = noteInput.trim();
  if (!note) {
    throw new AppError_default(status7.BAD_REQUEST, "Add a short note so the customer knows why.");
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const updated = await prisma.$transaction(async (tx) => {
    if (booking.payment && booking.payment.status === "PENDING") {
      await tx.payment.update({
        where: { id: booking.payment.id },
        data: { status: "FAILED", updatedAt: new Date(nowIso) }
      });
    }
    return tx.booking.update({
      where: { id: booking.id },
      data: {
        status: "REJECTED",
        rejectionNote: note,
        timeline: appendTimeline(booking.timeline, {
          status: "REJECTED",
          label: "Request declined by provider",
          at: nowIso,
          note
        })
      },
      include: bookingInclude2
    });
  });
  return toBooking(updated);
};
var completeBooking = async (providerId, idOrRef) => {
  const booking = await requireOwnedProviderBooking(providerId, idOrRef);
  if (booking.status !== "PAID") {
    throw new AppError_default(status7.BAD_REQUEST, "Unpaid bookings cannot be completed.");
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      status: "COMPLETED",
      timeline: appendTimeline(booking.timeline, {
        status: "COMPLETED",
        label: "Service completed",
        at: nowIso,
        note: "Marked complete by the provider."
      })
    },
    include: bookingInclude2
  });
  return toBooking(updated);
};
var cancelBooking = async (customerId, idOrRef) => {
  const customer = await prisma.user.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError_default(status7.NOT_FOUND, "Account not found.");
  if (customer.banned) throw new AppError_default(status7.FORBIDDEN, "This account has been blocked.");
  const booking = await findBookingRecord(idOrRef);
  if (booking.customerId !== customer.id) {
    throw new AppError_default(status7.FORBIDDEN, "You can only cancel your own bookings.");
  }
  if (!OPEN_BOOKING_STATUSES.includes(booking.status)) {
    throw new AppError_default(status7.BAD_REQUEST, "This booking can no longer be cancelled.");
  }
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const payment = booking.payment;
  const wasPaid = booking.status === "PAID" && payment?.status === "PAID";
  const hoursToStart = (booking.scheduledAt.getTime() - now) / 36e5;
  const refundEligible = wasPaid && hoursToStart >= 24;
  let note = "No payment was captured.";
  if (wasPaid && refundEligible && payment) {
    note = "Full refund requested. Our team processes refunds within 5\u20137 working days.";
  } else if (wasPaid) {
    note = "Cancelled within 24 hours of the service \u2014 not eligible for a refund under the policy.";
  }
  const updated = await prisma.$transaction(async (tx) => {
    if (payment) {
      if (wasPaid && refundEligible) {
        await tx.payment.update({
          where: { id: payment.id },
          data: { refundState: "REQUESTED", refundRequestedAt: new Date(nowIso), updatedAt: new Date(nowIso) }
        });
      } else if (payment.status === "PENDING") {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: "FAILED", updatedAt: new Date(nowIso) }
        });
      }
    }
    return tx.booking.update({
      where: { id: booking.id },
      data: {
        status: "CANCELLED",
        timeline: appendTimeline(booking.timeline, {
          status: "CANCELLED",
          label: "Booking cancelled by customer",
          at: nowIso,
          note
        })
      },
      include: bookingInclude2
    });
  });
  return { booking: toBooking(updated), refundEligible, note };
};
function countByStatus(bookings) {
  const counts = Object.fromEntries(BOOKING_STATUSES.map((item) => [item, 0]));
  for (const booking of bookings) counts[booking.status] += 1;
  return counts;
}
var getBookingStats = async (actor) => {
  const now = Date.now();
  if (actor.role === "ADMIN") {
    const [bookings2, users, services] = await Promise.all([
      prisma.booking.findMany({ include: bookingInclude2, orderBy: { createdAt: "desc" } }),
      prisma.user.findMany({ select: { appRole: true, banned: true } }),
      prisma.service.findMany({ select: { status: true } })
    ]);
    const recentBookings = bookings2.slice(0, 6).map(toBooking);
    return {
      role: "ADMIN",
      totalBookings: bookings2.length,
      byStatus: countByStatus(bookings2),
      bookingsThisMonth: bookings2.filter((booking) => isSameMonth(booking.createdAt)).length,
      series: buildMonthlySeries(bookings2.map((booking) => ({ date: booking.createdAt, value: 1 })), 6),
      recentBookings,
      users: {
        total: users.length,
        customers: users.filter((user) => user.appRole === "CUSTOMER").length,
        providers: users.filter((user) => user.appRole === "PROVIDER").length,
        admins: users.filter((user) => user.appRole === "ADMIN").length,
        blocked: users.filter((user) => user.banned).length
      },
      services: {
        total: services.length,
        active: services.filter((service) => service.status === "ACTIVE").length
      }
    };
  }
  if (actor.role === "PROVIDER") {
    const [bookings2, payments2, services] = await Promise.all([
      prisma.booking.findMany({
        where: { providerId: actor.userId },
        include: bookingInclude2,
        orderBy: { scheduledAt: "asc" }
      }),
      prisma.payment.findMany({ where: { providerId: actor.userId } }),
      prisma.service.findMany({ where: { providerId: actor.userId }, select: { status: true } })
    ]);
    const pending = bookings2.filter((booking) => booking.status === "PENDING");
    const upcoming2 = bookings2.filter(
      (booking) => (booking.status === "ACCEPTED" || booking.status === "PAID") && endOf(booking.scheduledAt, booking.duration) > now
    );
    const awaitingPayment = bookings2.filter((booking) => booking.status === "ACCEPTED");
    const completed2 = bookings2.filter((booking) => booking.status === "COMPLETED");
    const recentCompleted = [...completed2].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 4);
    const earned = payments2.filter((payment) => payment.status === "PAID");
    const totalEarned = sum(earned.map((payment) => Number(payment.amount)));
    const monthEarned = sum(
      earned.filter((payment) => isSameMonth(payment.paidAt ?? payment.updatedAt)).map((payment) => Number(payment.amount))
    );
    const securedUpcoming = sum(
      payments2.filter((payment) => payment.status === "PAID" && payment.refundState === "NONE").map((payment) => Number(payment.amount))
    );
    return {
      role: "PROVIDER",
      totalBookings: bookings2.length,
      byStatus: countByStatus(bookings2),
      totalServices: services.length,
      activeServices: services.filter((service) => service.status === "ACTIVE").length,
      pending: pending.map(toBooking),
      pendingTotal: sum(pending.map((booking) => Number(booking.amount))),
      upcoming: upcoming2.map(toBooking),
      awaitingPayment: awaitingPayment.map(toBooking),
      completedCount: completed2.length,
      recentCompleted: recentCompleted.map(toBooking),
      totalEarned,
      monthEarned,
      securedUpcoming,
      series: buildMonthlySeries(
        earned.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
        6
      )
    };
  }
  const [bookings, payments] = await Promise.all([
    prisma.booking.findMany({
      where: { customerId: actor.userId },
      include: bookingInclude2,
      orderBy: { createdAt: "desc" }
    }),
    prisma.payment.findMany({ where: { customerId: actor.userId } })
  ]);
  const active = bookings.filter(
    (booking) => OPEN_BOOKING_STATUSES.includes(booking.status) && booking.scheduledAt.getTime() >= now - 3 * 36e5
  );
  const upcoming = [...active].sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  const nextVisit = upcoming.find((booking) => booking.status === "PAID") ?? upcoming.find((booking) => booking.status === "ACCEPTED") ?? upcoming[0] ?? null;
  const awaiting = active.filter((booking) => booking.status === "ACCEPTED");
  const completed = bookings.filter((booking) => booking.status === "COMPLETED");
  const paidPayments = payments.filter((payment) => payment.status === "PAID");
  return {
    role: "CUSTOMER",
    totalBookings: bookings.length,
    byStatus: countByStatus(bookings),
    upcoming: upcoming.map(toBooking),
    nextVisit: nextVisit ? toBooking(nextVisit) : null,
    awaitingPayment: awaiting.map(toBooking),
    awaitingTotal: sum(awaiting.map((booking) => Number(booking.amount))),
    completedCount: completed.length,
    totalPaid: sum(paidPayments.map((payment) => Number(payment.amount))),
    paidCount: paidPayments.length,
    recentBookings: bookings.slice(0, 5).map(toBooking),
    series: buildMonthlySeries(
      paidPayments.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
      6
    )
  };
};
var bookingsService = {
  createBooking,
  listBookings: listBookings3,
  getBooking,
  acceptBooking,
  rejectBooking,
  completeBooking,
  cancelBooking,
  getBookingStats
};

// src/modules/bookings/bookings.controller.ts
var actorOf = (req) => ({
  userId: req.user.userId,
  role: req.user.role
});
var create = catchAsync(async (req, res) => {
  const booking = await bookingsService.createBooking(req.user.userId, req.body);
  sendResponse(res, {
    status: status8.CREATED,
    success: true,
    message: "Booking requested. The provider will respond shortly.",
    data: booking
  });
});
var list = catchAsync(async (req, res) => {
  const result = await bookingsService.listBookings(
    actorOf(req),
    req.query
  );
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Bookings retrieved successfully.",
    data: result.items,
    meta: result.meta
  });
});
var get = catchAsync(async (req, res) => {
  const booking = await bookingsService.getBooking(actorOf(req), String(req.params.id));
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Booking retrieved successfully.",
    data: booking
  });
});
var accept = catchAsync(async (req, res) => {
  const booking = await bookingsService.acceptBooking(req.user.userId, String(req.params.id));
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Booking accepted. The customer can now pay.",
    data: booking
  });
});
var reject = catchAsync(async (req, res) => {
  const booking = await bookingsService.rejectBooking(
    req.user.userId,
    String(req.params.id),
    req.body.note
  );
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Booking declined.",
    data: booking
  });
});
var complete = catchAsync(async (req, res) => {
  const booking = await bookingsService.completeBooking(req.user.userId, String(req.params.id));
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Booking marked as completed.",
    data: booking
  });
});
var cancel = catchAsync(async (req, res) => {
  const result = await bookingsService.cancelBooking(req.user.userId, String(req.params.id));
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: result.refundEligible ? "Booking cancelled. Your refund request has been submitted." : "Booking cancelled.",
    data: result
  });
});
var stats = catchAsync(async (req, res) => {
  const result = await bookingsService.getBookingStats(actorOf(req));
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Booking statistics retrieved successfully.",
    data: result
  });
});
var bookingsController = {
  create,
  list,
  get,
  accept,
  reject,
  complete,
  cancel,
  stats
};

// src/modules/bookings/bookings.validation.ts
import { z as z3 } from "zod";
var bookingIdParam = z3.object({
  id: z3.string().trim().min(1, "Booking identifier is required.")
});
var createBookingSchema = z3.object({
  body: z3.object({
    serviceId: z3.string({ error: "Choose a service to book." }).trim().min(1, "Choose a service to book."),
    scheduledAt: z3.string({ error: "Choose a date and time for the visit." }).trim().min(1, "Choose a date and time for the visit.").refine((value) => !Number.isNaN(Date.parse(value)), "Choose a valid date and time."),
    address: z3.string({ error: "Add the service address." }).trim().min(10, "Add a complete address (at least 10 characters).").max(240, "Keep the address under 240 characters."),
    notes: z3.string().trim().max(300, "Keep notes under 300 characters.").optional().default("")
  })
});
var bookingListQuerySchema = z3.object({
  query: z3.object({
    status: z3.enum(["PENDING", "ACCEPTED", "PAID", "COMPLETED", "REJECTED", "CANCELLED"]).optional(),
    serviceId: z3.string().trim().max(120).optional(),
    search: z3.string().trim().max(120).optional(),
    sort: z3.enum(["newest", "oldest", "scheduled-asc", "scheduled-desc"]).optional().default("newest"),
    page: z3.coerce.number().int().min(1).optional().default(1),
    limit: z3.coerce.number().int().min(1).max(50).optional().default(10)
  })
});
var bookingIdParamSchema = z3.object({
  params: bookingIdParam
});
var rejectBookingSchema = z3.object({
  params: bookingIdParam,
  body: z3.object({
    note: z3.string({ error: "Add a short note so the customer knows why." }).trim().min(3, "Add a short note so the customer knows why.").max(240, "Keep the note under 240 characters.")
  })
});

// src/modules/bookings/bookings.route.ts
var router3 = Router3();
router3.use(checkAuth());
router3.get("/stats", bookingsController.stats);
router3.get("/", validateRequest(bookingListQuerySchema), bookingsController.list);
router3.post(
  "/",
  checkAuth(AppRole.CUSTOMER),
  denyReadOnly,
  validateRequest(createBookingSchema),
  bookingsController.create
);
router3.get("/:id", validateRequest(bookingIdParamSchema), bookingsController.get);
router3.post(
  "/:id/accept",
  checkAuth(AppRole.PROVIDER),
  denyReadOnly,
  validateRequest(bookingIdParamSchema),
  bookingsController.accept
);
router3.post(
  "/:id/reject",
  checkAuth(AppRole.PROVIDER),
  denyReadOnly,
  validateRequest(rejectBookingSchema),
  bookingsController.reject
);
router3.post(
  "/:id/complete",
  checkAuth(AppRole.PROVIDER),
  denyReadOnly,
  validateRequest(bookingIdParamSchema),
  bookingsController.complete
);
router3.post(
  "/:id/cancel",
  checkAuth(AppRole.CUSTOMER),
  denyReadOnly,
  validateRequest(bookingIdParamSchema),
  bookingsController.cancel
);
var bookingsRouter = router3;

// src/modules/categories/categories.route.ts
import { Router as Router4 } from "express";

// src/modules/categories/categories.controller.ts
import status10 from "http-status";

// src/modules/categories/categories.service.ts
import status9 from "http-status";
var activeServiceCount = {
  _count: { select: { services: { where: { status: "ACTIVE" } } } }
};
var listCategories = async () => {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: activeServiceCount
  });
  return categories.map((category) => ({
    ...toCategory(category),
    serviceCount: category._count.services
  }));
};
var getCategory = async (idOrSlug) => {
  const category = await prisma.category.findFirst({
    where: {
      isActive: true,
      OR: [{ id: idOrSlug }, { slug: idOrSlug }]
    },
    include: activeServiceCount
  });
  if (!category) throw new AppError_default(status9.NOT_FOUND, "Category not found.");
  return { ...toCategory(category), serviceCount: category._count.services };
};
var categoriesService = {
  listCategories,
  getCategory
};

// src/modules/categories/categories.controller.ts
var list2 = catchAsync(async (_req, res) => {
  const categories = await categoriesService.listCategories();
  sendResponse(res, {
    status: status10.OK,
    success: true,
    message: "Categories retrieved successfully.",
    data: categories,
    meta: { total: categories.length }
  });
});
var get2 = catchAsync(async (req, res) => {
  const category = await categoriesService.getCategory(String(req.params.idOrSlug));
  sendResponse(res, {
    status: status10.OK,
    success: true,
    message: "Category retrieved successfully.",
    data: category
  });
});
var categoriesController = { list: list2, get: get2 };

// src/modules/categories/categories.validation.ts
import { z as z4 } from "zod";
var categoryIdParamSchema = z4.object({
  params: z4.object({
    idOrSlug: z4.string().trim().min(1, "Category identifier is required.")
  })
});

// src/modules/categories/categories.route.ts
var router4 = Router4();
router4.get("/", categoriesController.list);
router4.get("/:idOrSlug", validateRequest(categoryIdParamSchema), categoriesController.get);
var categoriesRouter = router4;

// src/modules/chat/chat.route.ts
import { Router as Router5 } from "express";

// src/middleware/optionalAuth.ts
var optionalAuth = async (req, _res, next) => {
  try {
    const accessToken = extractAccessToken(req);
    if (!accessToken) return next();
    const verifiedToken = jwtUtils.vefifyToken(accessToken, envVars.ACCESS_TOKEN_SECRET);
    if (!verifiedToken.success || !verifiedToken.data) return next();
    const payload = verifiedToken.data;
    if (!payload.userId || payload.tokenType && payload.tokenType !== "access") return next();
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        appRole: true,
        banned: true,
        readOnly: true
      }
    });
    if (!user || user.banned) return next();
    req.user = {
      userId: user.id,
      role: user.appRole,
      email: user.email,
      name: user.name,
      readOnly: user.readOnly
    };
    return next();
  } catch {
    return next();
  }
};

// src/modules/chat/chat.controller.ts
import status12 from "http-status";

// src/modules/chat/chat.service.ts
import { randomUUID } from "crypto";
import status11 from "http-status";
var GUEST_CHAT_LIMIT = 3;
var GUEST_CHAT_COOKIE = "availcore_chat_guest";
var GUEST_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1e3;
function readGuestState(req) {
  const token = cookieUtils.getCookie(req, GUEST_CHAT_COOKIE);
  if (!token) return { guestId: randomUUID(), used: 0 };
  const verified2 = jwtUtils.vefifyToken(token, envVars.ACCESS_TOKEN_SECRET);
  if (!verified2.success || !verified2.data) return { guestId: randomUUID(), used: 0 };
  const payload = verified2.data;
  if (payload.tokenType !== "chat-guest" || typeof payload.guestId !== "string" || typeof payload.count !== "number" || !Number.isFinite(payload.count)) {
    return { guestId: randomUUID(), used: 0 };
  }
  return {
    guestId: payload.guestId,
    used: Math.max(0, Math.min(GUEST_CHAT_LIMIT, Math.floor(payload.count)))
  };
}
function guestUsage(used) {
  const safe = Math.max(0, Math.min(GUEST_CHAT_LIMIT, used));
  return { used: safe, limit: GUEST_CHAT_LIMIT, remaining: Math.max(0, GUEST_CHAT_LIMIT - safe) };
}
function writeGuestCookie(res, guestId, used) {
  const token = jwtUtils.createToken(
    { tokenType: "chat-guest", guestId, count: used },
    envVars.ACCESS_TOKEN_SECRET,
    { expiresIn: "30d" }
  );
  cookieUtils.setCookie(res, GUEST_CHAT_COOKIE, token, {
    ...tokenUtils.baseCookieOptions,
    maxAge: GUEST_COOKIE_MAX_AGE_MS
  });
}
var CATEGORY_LABELS = {
  cleaning: "home cleaning",
  plumbing: "plumbing",
  electrical: "electrical repair",
  ac: "AC servicing",
  appliance: "appliance repair",
  painting: "painting",
  carpentry: "carpentry",
  pest: "pest control"
};
var CATEGORY_RULES = [
  {
    category: "cleaning",
    pattern: /\b(clean(ing|er)?|deep clean|house clean(ing)?|housekeep(ing)?|maid|kitchen clean|bathroom clean)\b/i
  },
  {
    category: "plumbing",
    pattern: /\b(plumb(er|ing)?|leak(ing|age)?|pipe(s)?|tap|geyser|water heater|drain(age)?|sink|toilet|bathroom fitting(s)?)\b/i
  },
  {
    category: "ac",
    pattern: /\b(ac|air ?condition(er|ing)?|aircon|air-con|cooling|gas refill|jet service|ac tune[- ]?up)\b/i
  },
  {
    category: "appliance",
    pattern: /\b(appliance(s)?|washing machine|fridge|refrigerator|oven|microwave|dishwasher)\b/i
  },
  {
    category: "electrical",
    pattern: /\b(electric(ian|al)?|wiring|switch(board)?|socket|fan|light(s)?|mcb|fuse|power outlet)\b/i
  },
  {
    category: "painting",
    pattern: /\b(paint(ing|er)?|wall colou?r|texture finish|accent wall)\b/i
  },
  {
    category: "carpentry",
    pattern: /\b(carpent(er|ry)?|shelf|shelves|cabinet|door|lock|furniture|woodwork)\b/i
  },
  {
    category: "pest",
    pattern: /\b(pest(s)?|termite(s)?|cockroach(es)?|insect(s)?|mosquito(es)?|rodent(s)?|ant(s)?)\b/i
  }
];
var SERVICE_PATTERN = /\b(service(s)?|book(ing)?|hire|clean(ing|er)?|deep clean|plumb(er|ing)?|leak|pipe|tap|geyser|electric(ian|al)?|wiring|switch|socket|fan|light|mcb|\bac\b|air ?condition(er|ing)?|aircon|cooling|gas refill|jet service|appliance|washing machine|fridge|refrigerator|paint(ing|er)?|carpent(er|ry)?|shelf|cabinet|door|lock|furniture|pest|termite|cockroach|insect|mosquito|rodent|repair|fix|maintenance|tune[- ]?up|installation|technician|professional|home help|help at home|sink|drain|toilet)\b/i;
var TERM_RULES = [
  [/\bdeep clean(ing)?\b/i, "deep clean"],
  [/\bkitchen\b/i, "kitchen"],
  [/\bbathroom\b/i, "bathroom"],
  [/\bleak(ing|age)?\b/i, "leak"],
  [/\bpipe(s)?\b/i, "pipe"],
  [/\bgeyser|water heater\b/i, "geyser"],
  [/\bwiring\b/i, "wiring"],
  [/\bfan\b/i, "fan"],
  [/\bswitch(board)?\b/i, "switch"],
  [/\bmcb\b/i, "mcb"],
  [/\bgas refill\b/i, "gas refill"],
  [/\bjet service\b/i, "jet"],
  [/\bwashing machine\b/i, "washing machine"],
  [/\bfridge|refrigerator\b/i, "refrigerator"],
  [/\bwall\b/i, "wall"],
  [/\bshelf|shelves\b/i, "shelf"],
  [/\bcabinet\b/i, "cabinet"],
  [/\bdoor\b/i, "door"],
  [/\block\b/i, "lock"],
  [/\btermite\b/i, "termite"],
  [/\binterior\b/i, "interior"]
];
var AVAILABLE_AREAS = [
  "Dhanmondi",
  "Mohammadpur",
  "Jatrabari",
  "Bashundhara",
  "Uttara",
  "Lalmatia",
  "Banani",
  "Gulshan",
  "Baridhara",
  "Mohakhali",
  "Mirpur"
];
var NEAREST_AREA_MAP = [
  ["Old Dhaka", "Jatrabari"],
  ["New Market", "Dhanmondi"],
  ["Green Road", "Dhanmondi"],
  ["Badda", "Gulshan"],
  ["Rampura", "Gulshan"],
  ["Banasree", "Gulshan"],
  ["Aftabnagar", "Gulshan"],
  ["Niketan", "Gulshan"],
  ["Khilgaon", "Jatrabari"],
  ["Motijheel", "Jatrabari"],
  ["Wari", "Jatrabari"],
  ["Sayedabad", "Jatrabari"],
  ["Demra", "Jatrabari"],
  ["Paltan", "Jatrabari"],
  ["Kakrail", "Jatrabari"],
  ["Lalbagh", "Dhanmondi"],
  ["Azimpur", "Dhanmondi"],
  ["Kalabagan", "Dhanmondi"],
  ["Panthapath", "Dhanmondi"],
  ["Shahbagh", "Dhanmondi"],
  ["Farmgate", "Dhanmondi"],
  ["Zigatala", "Dhanmondi"],
  ["Jigatola", "Dhanmondi"],
  ["Hazaribagh", "Dhanmondi"],
  ["Tejgaon", "Mohakhali"],
  ["Moghbazar", "Mohakhali"],
  ["Malibagh", "Mohakhali"],
  ["Shantinagar", "Mohakhali"],
  ["Shyamoli", "Mohammadpur"],
  ["Adabor", "Mohammadpur"],
  ["Agargaon", "Mohammadpur"],
  ["Kallyanpur", "Mohammadpur"],
  ["Bosila", "Mohammadpur"],
  ["Savar", "Mirpur"],
  ["Pallabi", "Mirpur"],
  ["Kazipara", "Mirpur"],
  ["Shewrapara", "Mirpur"],
  ["Kafrul", "Mirpur"],
  ["Cantonment", "Banani"],
  ["Nikunja", "Uttara"],
  ["Khilkhet", "Uttara"],
  ["Airport", "Uttara"],
  ["Tongi", "Uttara"],
  ["Gazipur", "Uttara"],
  ["Kuril", "Bashundhara"],
  ["Vatara", "Bashundhara"],
  ["Nadda", "Bashundhara"]
];
var PRICE_LABELS = {
  "under-1000": "under \u09F31,000",
  "1000-2000": "between \u09F31,000 and \u09F32,000",
  "2000-3000": "between \u09F32,000 and \u09F33,000",
  "3000-plus": "over \u09F33,000"
};
var SORT_LABELS = {
  recommended: "recommended",
  "price-asc": "lowest price first",
  "price-desc": "highest price first",
  rating: "top rated",
  duration: "quickest first"
};
var ALLOWED_CATEGORIES = new Set(Object.keys(CATEGORY_LABELS));
var ALLOWED_PRICES = /* @__PURE__ */ new Set(["under-1000", "1000-2000", "2000-3000", "3000-plus"]);
var ALLOWED_SORTS = /* @__PURE__ */ new Set(["recommended", "price-asc", "price-desc", "rating", "duration"]);
var AUTH_PATTERN = /\b(log ?in|sign ?in|sign ?up|sign ?out|log ?out|register|create (an? )?account|new account|forgot( my)? password|reset( my)? password|password|otp|verification|verify (my )?email|email verification|two[- ]?factor|2fa|authenticat(e|ion)|account (is )?blocked|blocked account|demo login|demo account|demo session)\b/i;
var GENERAL_FAQ_PATTERN = /\b(payment|pay|stripe|card|checkout|charge|receipt|refund|cancel|cancellation|contact|support|human|agent|how (does|do|it works)|how it works)\b/i;
var GREETING_PATTERN = /^\s*(hi|hello|hey|salam|assalamu alaikum|good (morning|afternoon|evening))\b/i;
var THANKS_PATTERN = /\b(thanks|thank you|thik ache|ok thanks|great)\b/i;
function authActionFor(message2) {
  const text = message2.toLowerCase();
  if (/\b(blocked|suspend(ed)?|banned)\b/.test(text)) {
    return { label: "Contact support", href: "/contact" };
  }
  if (/\b(log ?out|sign ?out)\b/.test(text)) {
    return { label: "Open dashboard", href: "/dashboard" };
  }
  if (/\b(register|sign ?up|create (an? )?account|new account)\b/.test(text)) {
    return { label: "Create an account", href: "/register" };
  }
  if (/\b(forgot|forgotten|reset|change).*password\b|\bpassword.*(forgot|forgotten|reset|change)\b/.test(text)) {
    return { label: "Reset your password", href: "/forgot-password" };
  }
  if (/\b(verify|verification|otp|email verification)\b/.test(text)) {
    return { label: "Verify your email", href: "/verify-email" };
  }
  if (/\b(two[- ]?factor|2fa|authenticator)\b/.test(text)) {
    return { label: "Sign in to manage 2FA", href: "/login" };
  }
  return { label: "Go to login", href: "/login" };
}
function authReplyFor(message2, action) {
  const text = message2.toLowerCase();
  if (action.href === "/contact") {
    return "If your account has been blocked, sign-in and private actions are disabled for security. Please contact support@availcore.com so the team can review your account and restore access if appropriate.";
  }
  if (action.href === "/dashboard") {
    return "You can end your session at any time with the Sign out button in your dashboard sidebar or header. On a shared device, always sign out after use.";
  }
  if (action.href === "/register") {
    return "Creating an AvailCore account is simple. Select Create an account, enter your name, email and password, then verify the 6-digit code sent to your email. New accounts start as customers; providers and admins are assigned by the AvailCore team.";
  }
  if (action.href === "/forgot-password") {
    return "You can reset your password securely from the Forgot password page. Enter your account email, verify the one-time code we send you, then choose a new password. If the email does not arrive, check your spam folder or request a new code.";
  }
  if (action.href === "/verify-email") {
    return "Please verify your email address with the 6-digit code we sent you. If the code has expired, request a new one from the verification page and enter it promptly.";
  }
  if (/\b(two[- ]?factor|2fa|authenticator)\b/.test(text)) {
    return "Two-factor authentication adds a 6-digit authenticator code after your password. Sign in with your email and password, then enter the current code from your authenticator app to finish signing in.";
  }
  if (/\b(demo|demo login|demo account)\b/.test(text)) {
    return "You can explore AvailCore instantly with the Customer, Provider or Admin demo buttons on the login page. The server signs you in securely with the seeded demo account for that role.";
  }
  return "You can sign in with your email and password on the login page, or create a new account in under a minute. If you have forgotten your password, use the Forgot password link to reset it securely.";
}
function authRule(message2) {
  if (!AUTH_PATTERN.test(message2)) return null;
  const action = authActionFor(message2);
  return {
    reply: authReplyFor(message2, action),
    intent: "AUTH",
    action,
    source: "rules"
  };
}
function detectCategory(text) {
  return CATEGORY_RULES.find((rule) => rule.pattern.test(text))?.category;
}
function areaBoundaryMatch(lowerText, name) {
  const escaped = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`).test(lowerText);
}
function detectArea(text) {
  const lower = text.toLowerCase();
  const available = [...AVAILABLE_AREAS].sort((a, b) => b.length - a.length).find((item) => areaBoundaryMatch(lower, item));
  if (available) return { area: available };
  const mapped = [...NEAREST_AREA_MAP].sort((a, b) => b[0].length - a[0].length).find(([unsupported]) => areaBoundaryMatch(lower, unsupported));
  if (mapped) {
    return { area: mapped[1], requestedArea: mapped[0] };
  }
  return void 0;
}
function detectTerm(text) {
  return TERM_RULES.find(([pattern]) => pattern.test(text))?.[1];
}
function bandForBudget(amount) {
  if (amount < 1e3) return "under-1000";
  if (amount <= 2e3) return "1000-2000";
  if (amount <= 3e3) return "2000-3000";
  return "3000-plus";
}
function detectPriceBand(text) {
  const normalized = text.toLowerCase().replace(/,/g, "");
  const range = normalized.match(/\b(\d{3,6})\s*(?:-|to|and)\s*(\d{3,6})\b/);
  if (range) {
    const low = Number(range[1]);
    const high = Number(range[2]);
    if (Number.isFinite(low) && Number.isFinite(high) && high >= low) {
      if (low < 1e3 && high < 1e3) return "under-1000";
      if (low >= 1e3 && high <= 2e3) return "1000-2000";
      if (low >= 2e3 && high <= 3e3) return "2000-3000";
      if (low >= 3e3) return "3000-plus";
      return bandForBudget(high);
    }
  }
  const under = normalized.match(
    /\b(?:under|below|less than|max(?:imum)?|within|up ?to|upto|budget(?: of)?|<=?)\s*(?:৳|tk\.?|bdt)?\s*(\d{3,6})\b/
  );
  if (under) {
    const amount = Number(under[1]);
    if (Number.isFinite(amount)) return bandForBudget(amount);
  }
  const suffix = normalized.match(/\b(\d{3,6})\s*(?:৳|tk\.?|bdt)?\s*(?:or less|max(?:imum)?|budget|limit)\b/);
  if (suffix) {
    const amount = Number(suffix[1]);
    if (Number.isFinite(amount)) return bandForBudget(amount);
  }
  return void 0;
}
function detectSort(text) {
  if (/\b(cheap(est)?|lowest price|low price|budget|affordable|low cost|low-cost)\b/i.test(text)) {
    return "price-asc";
  }
  if (/\b(premium|luxury|high end|high-end|expensive|best quality)\b/i.test(text)) return "price-desc";
  if (/\b(top[- ]?rated|highest rated|best|reliable|trusted|good rating)\b/i.test(text)) return "rating";
  if (/\b(quick(est)?|fast(est)?|urgent|today|shortest|as soon as possible|asap)\b/i.test(text)) {
    return "duration";
  }
  return void 0;
}
function buildServiceQuery(message2) {
  const query = {};
  const category = detectCategory(message2);
  const areaMatch = detectArea(message2);
  const price = detectPriceBand(message2);
  const sort = detectSort(message2);
  const term = detectTerm(message2);
  if (term) query.q = term;
  if (category) query.category = category;
  if (areaMatch) query.area = areaMatch.area;
  if (price) query.price = price;
  if (sort) query.sort = sort;
  return areaMatch?.requestedArea ? { query, requestedArea: areaMatch.requestedArea } : { query };
}
function hasQueryPreferences(query) {
  return Boolean(query.q || query.category || query.area || query.price || query.sort);
}
function serviceHref(query) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.area) params.set("area", query.area);
  if (query.price) params.set("price", query.price);
  if (query.sort && query.sort !== "recommended") params.set("sort", query.sort);
  const search = params.toString();
  return `/services${search ? `?${search}` : ""}`;
}
function describeQuery(query) {
  const parts = [];
  if (query.category) parts.push(CATEGORY_LABELS[query.category] ?? query.category);
  else if (query.q) parts.push(query.q);
  if (query.area) parts.push(`in ${query.area}`);
  if (query.price) parts.push(PRICE_LABELS[query.price]);
  if (query.sort && query.sort !== "recommended") parts.push(`sorted by ${SORT_LABELS[query.sort]}`);
  return parts.join(" ");
}
function serviceReply(query, requestedArea) {
  const href = serviceHref(query);
  if (!hasQueryPreferences(query)) {
    return {
      reply: "Tell me the service type, your area or your budget and I will build a tailored search for you. Opening the full service directory now.",
      intent: "SERVICE",
      action: { label: "Browse services", href },
      query,
      source: "rules"
    };
  }
  if (requestedArea && query.area) {
    return {
      reply: `We don't have services in ${requestedArea} yet, so I've selected ${query.area} (nearest available area) for ${describeQuery(query)}. Opening matching services now.`,
      intent: "SERVICE",
      action: { label: `View services in ${query.area}`, href },
      query,
      source: "rules"
    };
  }
  return {
    reply: `I have prepared a tailored search for ${describeQuery(query)}. Opening the matching services now.`,
    intent: "SERVICE",
    action: { label: "View matching services", href },
    query,
    source: "rules"
  };
}
function generalFaqRule(message2) {
  const text = message2.toLowerCase();
  if (/\b(refund|cancel|cancellation)\b/.test(text)) {
    return {
      reply: "You can cancel from your booking details. Paid bookings cancelled at least 24 hours before the visit can request a full refund, which an admin reviews and processes within 5 to 7 working days.",
      intent: "GENERAL",
      action: { label: "Read how it works", href: "/how-it-works" },
      source: "rules"
    };
  }
  if (/\b(payment|pay|stripe|card|checkout|charge|receipt)\b/.test(text)) {
    return {
      reply: "AvailCore shows prices up front in BDT. You request a slot first, and payment opens only after the provider accepts. Card payments are verified securely by Stripe before your booking is marked paid.",
      intent: "GENERAL",
      action: { label: "How it works", href: "/how-it-works" },
      source: "rules"
    };
  }
  if (/\b(contact|support|human|agent|email|phone)\b/.test(text)) {
    return {
      reply: "Our support team can help with account, booking or payment questions. Send a message from the contact page and include your booking reference if your question is about a visit.",
      intent: "GENERAL",
      action: { label: "Contact support", href: "/contact" },
      source: "rules"
    };
  }
  if (/\b(how (does|do|it works)|how it works)\b/.test(text)) {
    return {
      reply: "AvailCore works in four steps: choose a service, request a time, pay once the provider accepts, then the provider completes the visit. You can track every step from your dashboard.",
      intent: "GENERAL",
      action: { label: "See how it works", href: "/how-it-works" },
      source: "rules"
    };
  }
  return null;
}
function smallTalkRule(message2) {
  if (GREETING_PATTERN.test(message2)) {
    return {
      reply: "Hello! I am the AvailCore assistant. Tell me what home service you need, your area or budget, and I will prepare a matching search. I can also help with login and registration.",
      intent: "GENERAL",
      action: { label: "Browse services", href: "/services" },
      source: "rules"
    };
  }
  if (THANKS_PATTERN.test(message2)) {
    return {
      reply: "You are welcome. Ask anytime if you need help finding a home service or managing your AvailCore account.",
      intent: "GENERAL",
      source: "rules"
    };
  }
  return null;
}
function defaultGeneralReply() {
  return {
    reply: "I can help you find a home service by category, area or budget, or guide you through login, registration and password reset. What would you like help with?",
    intent: "GENERAL",
    action: { label: "Browse services", href: "/services" },
    source: "rules"
  };
}
var AI_SYSTEM_PROMPT = [
  "You are AvailCore's concise home-services assistant for Dhaka, Bangladesh (currency BDT, symbol \u09F3).",
  "Return JSON only with keys: intent, reply, query.",
  'intent is "AUTH", "SERVICE" or "GENERAL".',
  "reply: professional, helpful, at most 55 words, no markdown.",
  "query is only for SERVICE: optional q, category, area, price, sort.",
  "category must be one of: cleaning, plumbing, electrical, ac, appliance, painting, carpentry, pest.",
  "price must be one of: under-1000, 1000-2000, 2000-3000, 3000-plus.",
  "sort must be one of: recommended, price-asc, price-desc, rating, duration.",
  "Never invent services, prices, bookings or account details. For AUTH, explain the relevant login/register/reset step professionally."
].join(" ");
function sanitizeQuery(raw2) {
  if (!raw2 || typeof raw2 !== "object") return {};
  const source = raw2;
  const query = {};
  if (typeof source.q === "string") {
    const q = source.q.trim().slice(0, 60);
    if (q) query.q = q;
  }
  if (typeof source.category === "string" && ALLOWED_CATEGORIES.has(source.category)) {
    query.category = source.category;
  }
  if (typeof source.area === "string") {
    const matched = detectArea(source.area);
    if (matched) query.area = matched.area;
  }
  if (typeof source.price === "string" && ALLOWED_PRICES.has(source.price)) {
    query.price = source.price;
  }
  if (typeof source.sort === "string" && ALLOWED_SORTS.has(source.sort)) {
    query.sort = source.sort;
  }
  return query;
}
function normalizeAiPayload(raw2, message2) {
  if (!raw2 || typeof raw2 !== "object") return null;
  const payload = raw2;
  const intent = payload.intent === "AUTH" || payload.intent === "SERVICE" || payload.intent === "GENERAL" ? payload.intent : null;
  if (!intent) return null;
  const reply = typeof payload.reply === "string" ? payload.reply.trim().slice(0, 600) : "";
  if (!reply) return null;
  if (intent === "AUTH") {
    const action = authActionFor(message2);
    return { reply, intent, action, source: "ai" };
  }
  if (intent === "SERVICE") {
    const query = sanitizeQuery(payload.query);
    const href = serviceHref(query);
    return {
      reply,
      intent,
      action: {
        label: hasQueryPreferences(query) ? "View matching services" : "Browse services",
        href
      },
      query,
      source: "ai"
    };
  }
  return { reply, intent, source: "ai" };
}
async function askAi(message2, history) {
  if (!envVars.OpenRouter_API_KEY) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7e3);
  try {
    const recentHistory = history.slice(-4).map((item) => ({ role: item.role, content: item.content.trim().slice(0, 320) }));
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${envVars.OpenRouter_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": envVars.CLIENT_URL,
        "X-Title": "AvailCore Assistant"
      },
      body: JSON.stringify({
        model: envVars.CHAT_AI_MODEL,
        messages: [
          { role: "system", content: AI_SYSTEM_PROMPT },
          ...recentHistory,
          { role: "user", content: message2.trim().slice(0, 500) }
        ],
        temperature: 0.2,
        max_tokens: 180,
        response_format: { type: "json_object" }
      }),
      signal: controller.signal
    });
    if (!response.ok) return null;
    const json = await response.json();
    const content = json.choices?.[0]?.message?.content;
    if (!content) return null;
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    return normalizeAiPayload(JSON.parse(cleaned), message2);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
async function generateReply(message2, history) {
  const auth2 = authRule(message2);
  if (auth2) return auth2;
  const { query: serviceQuery, requestedArea } = buildServiceQuery(message2);
  const serviceIntent = SERVICE_PATTERN.test(message2);
  const hasPrefs = hasQueryPreferences(serviceQuery);
  if (hasPrefs && (serviceIntent || !GENERAL_FAQ_PATTERN.test(message2))) {
    return serviceReply(serviceQuery, requestedArea);
  }
  const faq = generalFaqRule(message2);
  if (faq) return faq;
  if (serviceIntent) return serviceReply(serviceQuery, requestedArea);
  const smallTalk = smallTalkRule(message2);
  if (smallTalk) return smallTalk;
  const ai = await askAi(message2, history);
  if (ai) return ai;
  return defaultGeneralReply();
}
async function sendMessage(input) {
  const authenticated = Boolean(input.user);
  if (!authenticated && input.guest.used >= GUEST_CHAT_LIMIT) {
    throw new AppError_default(
      status11.TOO_MANY_REQUESTS,
      "You have used all 3 free guest messages. Log in or create a free account to keep chatting."
    );
  }
  const reply = await generateReply(input.message, input.history);
  const nextUsed = authenticated ? input.guest.used : Math.min(GUEST_CHAT_LIMIT, input.guest.used + 1);
  return {
    ...reply,
    guest: authenticated ? null : guestUsage(nextUsed)
  };
}
function getChatStatus(user, guestUsed) {
  return {
    authenticated: Boolean(user),
    guest: user ? null : guestUsage(guestUsed),
    aiEnabled: Boolean(envVars.OpenRouter_API_KEY)
  };
}
var chatService = {
  readGuestState,
  writeGuestCookie,
  sendMessage,
  getChatStatus
};

// src/modules/chat/chat.controller.ts
var message = catchAsync(async (req, res) => {
  const { message: text, history } = req.body;
  const guest = chatService.readGuestState(req);
  const result = await chatService.sendMessage({
    message: text,
    history,
    user: req.user,
    guest
  });
  if (!req.user && result.guest) {
    chatService.writeGuestCookie(res, guest.guestId, result.guest.used);
  }
  sendResponse(res, {
    status: status12.OK,
    success: true,
    message: "Assistant replied successfully.",
    data: result
  });
});
var chatStatus = catchAsync(async (req, res) => {
  const guest = chatService.readGuestState(req);
  const data = chatService.getChatStatus(req.user, guest.used);
  sendResponse(res, {
    status: status12.OK,
    success: true,
    message: "Chat status retrieved successfully.",
    data
  });
});
var chatController = {
  message,
  status: chatStatus
};

// src/modules/chat/chat.validation.ts
import { z as z5 } from "zod";
var chatMessageSchema = z5.object({
  body: z5.object({
    message: z5.string({ error: "Type a message to chat." }).trim().min(1, "Type a message to chat.").max(500, "Keep messages under 500 characters."),
    history: z5.array(
      z5.object({
        role: z5.enum(["user", "assistant"]),
        content: z5.string().trim().min(1).max(600)
      })
    ).max(6, "Keep up to 6 recent messages.").optional().default([])
  })
});

// src/modules/chat/chat.route.ts
var router5 = Router5();
router5.get("/status", optionalAuth, chatController.status);
router5.post("/message", optionalAuth, validateRequest(chatMessageSchema), chatController.message);
var chatRouter = router5;

// src/modules/payments/payments.route.ts
import { Router as Router6 } from "express";

// src/modules/payments/payments.controller.ts
import status14 from "http-status";

// src/modules/payments/payments.service.ts
import crypto4 from "crypto";
import status13 from "http-status";

// src/config/stripe.config.ts
import Stripe from "stripe";
var client = null;
var isStripeConfigured = () => Boolean(envVars.STRIPE_SECRET_KEY && envVars.STRIPE_PUBLISHABLE_KEY);
function getStripe() {
  if (!envVars.STRIPE_SECRET_KEY) return null;
  if (!client) {
    client = new Stripe(envVars.STRIPE_SECRET_KEY);
  }
  return client;
}

// src/modules/payments/payments.service.ts
var paymentInclude2 = { booking: true };
var CHECKOUT_TOKEN_TTL_MS = 10 * 60 * 1e3;
function sign(body) {
  return crypto4.createHmac("sha256", envVars.STRIPE_WEBHOOK_SECRET).update(body).digest("base64url");
}
function createCheckoutToken(payload) {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}
function verifyCheckoutToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new AppError_default(status13.BAD_REQUEST, "Invalid webhook signature.");
  }
  const [body, signature] = parts;
  const expected = sign(body);
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (receivedBuffer.length !== expectedBuffer.length || !crypto4.timingSafeEqual(receivedBuffer, expectedBuffer)) {
    throw new AppError_default(status13.BAD_REQUEST, "Invalid webhook signature.");
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    throw new AppError_default(status13.BAD_REQUEST, "Invalid webhook signature.");
  }
  if (!payload || typeof payload.paymentId !== "string" || typeof payload.bookingId !== "string" || payload.outcome !== "SUCCEEDED" && payload.outcome !== "FAILED" || typeof payload.exp !== "number") {
    throw new AppError_default(status13.BAD_REQUEST, "Invalid webhook signature.");
  }
  if (payload.exp < Date.now()) {
    throw new AppError_default(status13.BAD_REQUEST, "This checkout session has expired. Start the payment again.");
  }
  return payload;
}
var checkout = async (customerId, input) => {
  const customer = await prisma.user.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError_default(status13.NOT_FOUND, "Account not found.");
  if (customer.banned) throw new AppError_default(status13.FORBIDDEN, "This account has been blocked.");
  const booking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: { payment: true }
  });
  if (!booking) throw new AppError_default(status13.NOT_FOUND, "Booking not found.");
  if (booking.customerId !== customer.id) {
    throw new AppError_default(status13.FORBIDDEN, "You can only pay for your own bookings.");
  }
  if (booking.status === "PAID" || booking.status === "COMPLETED") {
    throw new AppError_default(status13.BAD_REQUEST, "This booking is already paid.");
  }
  if (booking.status !== "ACCEPTED") {
    throw new AppError_default(status13.BAD_REQUEST, "Payment opens once the provider accepts your booking.");
  }
  let payment = booking.payment;
  if (!payment) {
    const now = /* @__PURE__ */ new Date();
    payment = await prisma.$transaction(async (tx) => {
      const ref = await nextPaymentRef(tx);
      return tx.payment.create({
        data: {
          id: `p-${shortId("pay")}`,
          ref,
          bookingId: booking.id,
          customerId: customer.id,
          providerId: booking.providerId,
          amount: booking.amount,
          status: "PENDING",
          paymentMethod: "\u2014",
          gateway: "STRIPE",
          refundState: "NONE",
          createdAt: now,
          updatedAt: now
        }
      });
    });
  }
  const outcome = input.simulateFailure ? "FAILED" : "SUCCEEDED";
  const cardLast4 = input.cardLast4 ?? (input.simulateFailure ? "0002" : "4242");
  const payload = {
    paymentId: payment.id,
    bookingId: booking.id,
    outcome,
    cardLast4,
    exp: Date.now() + CHECKOUT_TOKEN_TTL_MS,
    nonce: crypto4.randomUUID()
  };
  const checkoutToken = createCheckoutToken(payload);
  return {
    payment: toPayment(payment),
    booking: toBooking({ ...booking, payment: null }),
    checkoutToken,
    outcome,
    amount: Number(payment.amount),
    currency: "BDT",
    expiresAt: new Date(payload.exp).toISOString(),
    webhookEndpoint: "/api/v1/payments/webhook"
  };
};
var webhook = async (token) => {
  const payload = verifyCheckoutToken(token);
  const payment = await prisma.payment.findUnique({
    where: { id: payload.paymentId },
    include: paymentInclude2
  });
  if (!payment || payment.bookingId !== payload.bookingId) {
    throw new AppError_default(status13.NOT_FOUND, "Payment not found.");
  }
  const booking = payment.booking;
  if (payload.outcome === "SUCCEEDED") {
    if (payment.status === "PAID") {
      return {
        success: true,
        outcome: "SUCCEEDED",
        message: "Payment confirmed.",
        payment: toPayment(payment),
        booking: toBooking(booking)
      };
    }
    if (booking.status === "PAID" || booking.status === "COMPLETED") {
      throw new AppError_default(status13.BAD_REQUEST, "This booking is already paid.");
    }
    if (booking.status !== "ACCEPTED") {
      throw new AppError_default(status13.BAD_REQUEST, "Payment opens once the provider accepts your booking.");
    }
    const now2 = /* @__PURE__ */ new Date();
    const nowIso = now2.toISOString();
    const method = `Visa \u2022\u2022\u2022\u2022 ${payload.cardLast4}`;
    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          paymentMethod: method,
          transactionId: stripePaymentIntentId(),
          paidAt: now2,
          updatedAt: now2
        }
      });
      return tx.booking.update({
        where: { id: booking.id },
        data: {
          status: "PAID",
          timeline: appendTimeline(booking.timeline, {
            status: "PAID",
            label: "Payment confirmed by Stripe",
            at: nowIso,
            note: "Verified through the Stripe webhook before the booking was marked paid."
          })
        },
        include: { payment: true }
      });
    });
    return {
      success: true,
      outcome: "SUCCEEDED",
      message: "Payment confirmed.",
      payment: toPayment(updated.payment),
      booking: toBooking(updated)
    };
  }
  if (payment.status === "PAID") {
    throw new AppError_default(status13.CONFLICT, "This payment has already been processed.");
  }
  const now = /* @__PURE__ */ new Date();
  const failed = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "FAILED",
      paymentMethod: `Visa \u2022\u2022\u2022\u2022 ${payload.cardLast4}`,
      updatedAt: now
    },
    include: paymentInclude2
  });
  return {
    success: false,
    outcome: "FAILED",
    message: "Your card was declined by the issuer. No money was taken.",
    payment: toPayment(failed),
    booking: toBooking(failed.booking)
  };
};
function cardMethodLabel(brand, last4) {
  const label = brand ? brand.charAt(0).toUpperCase() + brand.slice(1) : "Card";
  return last4 ? `${label} **** ${last4}` : label;
}
async function createPaymentIntent(customerId, input) {
  if (!isStripeConfigured()) {
    throw new AppError_default(
      status13.SERVICE_UNAVAILABLE,
      "Stripe checkout is not configured. Add STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY to the server environment."
    );
  }
  const stripe = getStripe();
  if (!stripe) {
    throw new AppError_default(status13.SERVICE_UNAVAILABLE, "Stripe checkout is not configured.");
  }
  const customer = await prisma.user.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError_default(status13.NOT_FOUND, "Account not found.");
  if (customer.banned) throw new AppError_default(status13.FORBIDDEN, "This account has been blocked.");
  const booking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: { payment: true }
  });
  if (!booking) throw new AppError_default(status13.NOT_FOUND, "Booking not found.");
  if (booking.customerId !== customer.id) {
    throw new AppError_default(status13.FORBIDDEN, "You can only pay for your own bookings.");
  }
  if (booking.status === "PAID" || booking.status === "COMPLETED") {
    throw new AppError_default(status13.BAD_REQUEST, "This booking is already paid.");
  }
  if (booking.status !== "ACCEPTED") {
    throw new AppError_default(status13.BAD_REQUEST, "Payment opens once the provider accepts your booking.");
  }
  let payment = booking.payment;
  if (!payment) {
    const now = /* @__PURE__ */ new Date();
    payment = await prisma.$transaction(async (tx) => {
      const ref = await nextPaymentRef(tx);
      return tx.payment.create({
        data: {
          id: `p-${shortId("pay")}`,
          ref,
          bookingId: booking.id,
          customerId: customer.id,
          providerId: booking.providerId,
          amount: booking.amount,
          status: "PENDING",
          paymentMethod: "-",
          gateway: "STRIPE",
          refundState: "NONE",
          createdAt: now,
          updatedAt: now
        }
      });
    });
  }
  const currency = envVars.STRIPE_CURRENCY;
  const amountMinor = Math.round(Number(booking.amount) * 100);
  if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
    throw new AppError_default(status13.BAD_REQUEST, "This booking has an invalid payable amount.");
  }
  let intent;
  try {
    intent = await stripe.paymentIntents.create({
      amount: amountMinor,
      currency,
      receipt_email: customer.email,
      description: `AvailCore booking ${booking.ref} - ${booking.serviceTitle}`.slice(0, 200),
      metadata: {
        bookingId: booking.id,
        paymentId: payment.id,
        customerId: customer.id,
        bookingRef: booking.ref
      },
      automatic_payment_methods: { enabled: true }
    });
  } catch (error) {
    console.error("[stripe] PaymentIntent create failed:", error instanceof Error ? error.message : error);
    throw new AppError_default(
      status13.BAD_GATEWAY,
      "Stripe could not start the payment. Check the Stripe keys and try again."
    );
  }
  if (!intent.client_secret) {
    throw new AppError_default(status13.BAD_GATEWAY, "Stripe did not return a payment client secret.");
  }
  const updatedPayment = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "PENDING",
      gateway: "STRIPE",
      paymentMethod: "-",
      transactionId: intent.id,
      updatedAt: /* @__PURE__ */ new Date()
    }
  });
  return {
    mode: "stripe",
    payment: toPayment(updatedPayment),
    booking: toBooking({ ...booking, payment: null }),
    clientSecret: intent.client_secret,
    paymentIntentId: intent.id,
    publishableKey: envVars.STRIPE_PUBLISHABLE_KEY,
    amount: Number(booking.amount),
    currency: currency.toUpperCase()
  };
}
async function confirmPaymentIntent(customerId, input) {
  if (!isStripeConfigured()) {
    throw new AppError_default(
      status13.SERVICE_UNAVAILABLE,
      "Stripe checkout is not configured. Add STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY to the server environment."
    );
  }
  const stripe = getStripe();
  if (!stripe) {
    throw new AppError_default(status13.SERVICE_UNAVAILABLE, "Stripe checkout is not configured.");
  }
  const payment = await prisma.payment.findFirst({
    where: { transactionId: input.paymentIntentId, customerId },
    include: paymentInclude2
  });
  if (!payment) throw new AppError_default(status13.NOT_FOUND, "Payment not found for this payment intent.");
  if (input.bookingId && input.bookingId !== payment.bookingId) {
    throw new AppError_default(status13.BAD_REQUEST, "This payment does not belong to that booking.");
  }
  const booking = payment.booking;
  const alreadyPaid = payment.status === "PAID" || booking.status === "PAID" || booking.status === "COMPLETED";
  if (alreadyPaid) {
    if (payment.status === "PAID") {
      return {
        success: true,
        outcome: "SUCCEEDED",
        message: "Payment confirmed.",
        payment: toPayment(payment),
        booking: toBooking(booking)
      };
    }
    throw new AppError_default(status13.CONFLICT, "This booking has already been paid.");
  }
  if (booking.status !== "ACCEPTED") {
    throw new AppError_default(status13.BAD_REQUEST, "Payment opens once the provider accepts your booking.");
  }
  let intent;
  try {
    intent = await stripe.paymentIntents.retrieve(input.paymentIntentId);
  } catch (error) {
    console.error("[stripe] PaymentIntent retrieve failed:", error instanceof Error ? error.message : error);
    throw new AppError_default(status13.BAD_REQUEST, "We could not verify this payment with Stripe. Try again.");
  }
  if (intent.metadata?.paymentId !== payment.id || intent.metadata?.bookingId !== booking.id || intent.metadata?.customerId !== customerId) {
    throw new AppError_default(status13.BAD_REQUEST, "This payment intent does not match the booking.");
  }
  const expectedMinor = Math.round(Number(payment.amount) * 100);
  if (intent.amount !== expectedMinor || intent.currency.toLowerCase() !== envVars.STRIPE_CURRENCY) {
    throw new AppError_default(status13.BAD_REQUEST, "The Stripe payment amount does not match this booking.");
  }
  if (intent.status !== "succeeded") {
    const declined = intent.status === "requires_payment_method" || intent.status === "canceled";
    let latest = payment;
    if (declined) {
      latest = await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED", gateway: "STRIPE", updatedAt: /* @__PURE__ */ new Date() },
        include: paymentInclude2
      });
    }
    const processing = intent.status === "processing" || intent.status === "requires_action";
    return {
      success: false,
      outcome: declined ? "FAILED" : processing ? "PENDING" : "PENDING",
      message: declined ? "Your card was declined by the issuer. No money was taken." : "Payment is still processing. Refresh in a moment to check the final status.",
      payment: toPayment(latest),
      booking: toBooking(latest.booking)
    };
  }
  let method = "Card";
  if (intent.payment_method) {
    try {
      const paymentMethod = typeof intent.payment_method === "string" ? await stripe.paymentMethods.retrieve(intent.payment_method) : intent.payment_method;
      if (paymentMethod.card) {
        method = cardMethodLabel(paymentMethod.card.brand, paymentMethod.card.last4);
      }
    } catch {
    }
  }
  const latestChargeId = typeof intent.latest_charge === "string" ? intent.latest_charge : intent.latest_charge?.id ?? intent.id;
  const now = /* @__PURE__ */ new Date();
  const nowIso = now.toISOString();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        paymentMethod: method,
        gateway: "STRIPE",
        transactionId: latestChargeId,
        paidAt: now,
        updatedAt: now
      }
    });
    return tx.booking.update({
      where: { id: booking.id },
      data: {
        status: "PAID",
        timeline: appendTimeline(booking.timeline, {
          status: "PAID",
          label: "Payment confirmed by Stripe",
          at: nowIso,
          note: "PaymentIntent verified server-side with Stripe before marking the booking paid."
        })
      },
      include: { payment: true }
    });
  });
  return {
    success: true,
    outcome: "SUCCEEDED",
    message: "Payment confirmed.",
    payment: toPayment(updated.payment),
    booking: toBooking(updated)
  };
}
function paymentScopeWhere(actor) {
  if (actor.role === "ADMIN") return {};
  if (actor.role === "PROVIDER") return { providerId: actor.userId };
  return { customerId: actor.userId };
}
var listPayments3 = async (actor, query) => {
  const where = { ...paymentScopeWhere(actor) };
  if (query.status) where.status = query.status;
  if (query.refundState) where.refundState = query.refundState;
  if (query.bookingId) where.bookingId = query.bookingId;
  const skip = (query.page - 1) * query.limit;
  const [total, payments] = await prisma.$transaction([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      include: paymentInclude2,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.limit
    })
  ]);
  return {
    items: payments.map(toPayment),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit))
    }
  };
};
var getPayment = async (actor, paymentId) => {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: paymentInclude2 });
  if (!payment) throw new AppError_default(status13.NOT_FOUND, "Payment not found.");
  const canView = actor.role === "ADMIN" || payment.customerId === actor.userId || payment.providerId === actor.userId;
  if (!canView) throw new AppError_default(status13.FORBIDDEN, "You do not have access to this payment.");
  return toPayment(payment);
};
var getPaymentStats = async (actor) => {
  if (actor.role === "ADMIN") {
    const payments2 = await prisma.payment.findMany({ include: paymentInclude2 });
    const paid2 = payments2.filter((payment) => payment.status === "PAID");
    const refunded2 = payments2.filter((payment) => payment.status === "REFUNDED");
    const refundRequests = payments2.filter((payment) => payment.refundState === "REQUESTED").sort(
      (a, b) => (b.refundRequestedAt ?? b.updatedAt).getTime() - (a.refundRequestedAt ?? a.updatedAt).getTime()
    );
    return {
      role: "ADMIN",
      paidVolume: sum(paid2.map((payment) => Number(payment.amount))),
      paidCount: paid2.length,
      refundedTotal: sum(refunded2.map((payment) => Number(payment.amount))),
      refundedCount: refunded2.length,
      refundRequests: refundRequests.map((payment) => toPayment(payment)),
      pendingRefundTotal: sum(refundRequests.map((payment) => Number(payment.amount))),
      failedCount: payments2.filter((payment) => payment.status === "FAILED").length,
      pendingCount: payments2.filter((payment) => payment.status === "PENDING").length,
      series: buildMonthlySeries(
        paid2.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
        6
      )
    };
  }
  if (actor.role === "PROVIDER") {
    const payments2 = await prisma.payment.findMany({
      where: {
        providerId: actor.userId,
        status: { in: ["PAID", "REFUNDED"] }
      },
      include: paymentInclude2,
      orderBy: [{ paidAt: "desc" }, { updatedAt: "desc" }]
    });
    const rows = payments2.map((payment) => ({ payment, booking: payment.booking })).sort(
      (a, b) => (b.payment.paidAt ?? b.payment.updatedAt).getTime() - (a.payment.paidAt ?? a.payment.updatedAt).getTime()
    ).map((row) => ({ payment: toPayment(row.payment), booking: toBookingSummary(row.booking) }));
    const paid2 = payments2.filter((payment) => payment.status === "PAID");
    const totalEarned = sum(paid2.map((payment) => Number(payment.amount)));
    const monthRows = paid2.filter((payment) => isSameMonth(payment.paidAt ?? payment.updatedAt));
    const monthEarned = sum(monthRows.map((payment) => Number(payment.amount)));
    const refundedTotal = sum(
      payments2.filter((payment) => payment.status === "REFUNDED").map((payment) => Number(payment.amount))
    );
    const pendingRefundRows = await prisma.payment.findMany({
      where: { providerId: actor.userId, refundState: "REQUESTED" },
      select: { amount: true }
    });
    const byService = /* @__PURE__ */ new Map();
    for (const payment of paid2) {
      const title = payment.booking.serviceTitle || "Service booking";
      const current = byService.get(title) ?? { title, count: 0, revenue: 0 };
      current.count += 1;
      current.revenue += Number(payment.amount);
      byService.set(title, current);
    }
    const topServices = [...byService.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    return {
      role: "PROVIDER",
      rows,
      paidCount: paid2.length,
      totalEarned,
      monthEarned,
      monthCount: monthRows.length,
      refundedTotal,
      average: paid2.length ? Math.round(totalEarned / paid2.length) : 0,
      series: buildMonthlySeries(
        paid2.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
        6
      ),
      topServices,
      topMax: topServices[0]?.revenue ?? 1,
      pendingRefundCount: pendingRefundRows.length,
      pendingRefundTotal: sum(pendingRefundRows.map((payment) => Number(payment.amount)))
    };
  }
  const payments = await prisma.payment.findMany({
    where: { customerId: actor.userId },
    include: paymentInclude2,
    orderBy: [{ createdAt: "desc" }]
  });
  const paid = payments.filter((payment) => payment.status === "PAID");
  const refunded = payments.filter((payment) => payment.status === "REFUNDED");
  const requested = payments.filter((payment) => payment.refundState === "REQUESTED");
  return {
    role: "CUSTOMER",
    totalPaid: sum(paid.map((payment) => Number(payment.amount))),
    paidCount: paid.length,
    monthSpent: sum(
      paid.filter((payment) => isSameMonth(payment.paidAt ?? payment.updatedAt)).map((payment) => Number(payment.amount))
    ),
    totalRefunded: sum(refunded.map((payment) => Number(payment.amount))),
    refundedCount: refunded.length,
    pendingRefunds: requested.map((payment) => toPayment(payment)),
    pendingRefundTotal: sum(requested.map((payment) => Number(payment.amount))),
    failedCount: payments.filter((payment) => payment.status === "FAILED").length,
    series: buildMonthlySeries(
      paid.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
      6
    )
  };
};
var paymentsService = {
  checkout,
  webhook,
  createPaymentIntent,
  confirmPaymentIntent,
  listPayments: listPayments3,
  getPayment,
  getPaymentStats
};

// src/modules/payments/payments.controller.ts
var actorOf2 = (req) => ({
  userId: req.user.userId,
  role: req.user.role
});
var checkout2 = catchAsync(async (req, res) => {
  const result = await paymentsService.checkout(req.user.userId, req.body);
  sendResponse(res, {
    status: status14.OK,
    success: true,
    message: result.outcome === "FAILED" ? "Checkout session created (declined-card simulation)." : "Checkout session created. Confirm it through the simulated Stripe webhook.",
    data: result
  });
});
var createIntent = catchAsync(async (req, res) => {
  const result = await paymentsService.createPaymentIntent(
    req.user.userId,
    req.body
  );
  sendResponse(res, {
    status: status14.OK,
    success: true,
    message: "Stripe PaymentIntent created.",
    data: result
  });
});
var confirmIntent = catchAsync(async (req, res) => {
  const result = await paymentsService.confirmPaymentIntent(
    req.user.userId,
    req.body
  );
  sendResponse(res, {
    status: status14.OK,
    success: result.success,
    message: result.message,
    data: {
      verified: true,
      outcome: result.outcome,
      payment: result.payment,
      booking: result.booking
    }
  });
});
var webhook2 = catchAsync(async (req, res) => {
  const body = req.body;
  const headerToken = req.header("x-availcore-signature") ?? req.header("stripe-signature") ?? void 0;
  const token = body?.token ?? headerToken;
  if (!token) {
    throw new AppError_default(status14.BAD_REQUEST, "Missing webhook signature.");
  }
  const result = await paymentsService.webhook(token);
  sendResponse(res, {
    status: status14.OK,
    success: result.success,
    message: result.message,
    data: {
      verified: true,
      outcome: result.outcome,
      payment: result.payment,
      booking: result.booking
    }
  });
});
var list3 = catchAsync(async (req, res) => {
  const result = await paymentsService.listPayments(
    actorOf2(req),
    req.query
  );
  sendResponse(res, {
    status: status14.OK,
    success: true,
    message: "Payments retrieved successfully.",
    data: result.items,
    meta: result.meta
  });
});
var get3 = catchAsync(async (req, res) => {
  const payment = await paymentsService.getPayment(actorOf2(req), String(req.params.id));
  sendResponse(res, {
    status: status14.OK,
    success: true,
    message: "Payment retrieved successfully.",
    data: payment
  });
});
var stats2 = catchAsync(async (req, res) => {
  const result = await paymentsService.getPaymentStats(actorOf2(req));
  sendResponse(res, {
    status: status14.OK,
    success: true,
    message: "Payment statistics retrieved successfully.",
    data: result
  });
});
var paymentsController = {
  checkout: checkout2,
  createIntent,
  confirmIntent,
  webhook: webhook2,
  list: list3,
  get: get3,
  stats: stats2
};

// src/modules/payments/payments.validation.ts
import { z as z6 } from "zod";
var checkoutSchema = z6.object({
  body: z6.object({
    bookingId: z6.string({ error: "Choose a booking to pay for." }).trim().min(1, "Choose a booking to pay for."),
    simulateFailure: z6.boolean().optional().default(false),
    cardLast4: z6.string().trim().regex(/^\d{4}$/, "The card's last 4 digits must be 4 numbers.").optional()
  })
});
var webhookSchema = z6.object({
  body: z6.object({
    token: z6.string().trim().min(1, "Missing webhook signature.").optional()
  })
});
var createIntentSchema = z6.object({
  body: z6.object({
    bookingId: z6.string({ error: "Choose a booking to pay for." }).trim().min(1, "Choose a booking to pay for.")
  })
});
var confirmIntentSchema = z6.object({
  body: z6.object({
    paymentIntentId: z6.string({ error: "Missing Stripe payment intent." }).trim().min(3, "Missing Stripe payment intent.").max(120, "Invalid Stripe payment intent."),
    bookingId: z6.string().trim().max(120).optional()
  })
});
var paymentListQuerySchema = z6.object({
  query: z6.object({
    status: z6.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
    refundState: z6.enum(["NONE", "REQUESTED", "REFUNDED"]).optional(),
    bookingId: z6.string().trim().max(120).optional(),
    page: z6.coerce.number().int().min(1).optional().default(1),
    limit: z6.coerce.number().int().min(1).max(50).optional().default(10)
  })
});
var paymentIdParamSchema = z6.object({
  params: z6.object({
    id: z6.string().trim().min(1, "Payment identifier is required.")
  })
});

// src/modules/payments/payments.route.ts
var router6 = Router6();
router6.post("/webhook", validateRequest(webhookSchema), paymentsController.webhook);
router6.use(checkAuth());
router6.post(
  "/checkout",
  checkAuth(AppRole.CUSTOMER),
  denyReadOnly,
  validateRequest(checkoutSchema),
  paymentsController.checkout
);
router6.post(
  "/create-intent",
  checkAuth(AppRole.CUSTOMER),
  denyReadOnly,
  validateRequest(createIntentSchema),
  paymentsController.createIntent
);
router6.post(
  "/confirm-intent",
  checkAuth(AppRole.CUSTOMER),
  denyReadOnly,
  validateRequest(confirmIntentSchema),
  paymentsController.confirmIntent
);
router6.get("/stats", paymentsController.stats);
router6.get("/", validateRequest(paymentListQuerySchema), paymentsController.list);
router6.get("/:id", validateRequest(paymentIdParamSchema), paymentsController.get);
var paymentsRouter = router6;

// src/modules/services/services.route.ts
import { Router as Router7 } from "express";

// src/modules/services/services.controller.ts
import status16 from "http-status";

// src/modules/services/services.service.ts
import status15 from "http-status";

// src/utils/slug.ts
function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
async function uniqueServiceSlug(db, title, ignoreId) {
  const base = slugify(title) || "service";
  const candidates = [base];
  for (let i = 2; i <= 100; i += 1) candidates.push(`${base}-${i}`);
  const taken = await db.findMany({
    where: { slug: { in: candidates } },
    select: { slug: true, id: true }
  });
  const takenSet = new Set(taken.filter((row) => row.id !== ignoreId).map((row) => row.slug));
  const free = candidates.find((candidate) => !takenSet.has(candidate));
  if (free) return free;
  return `${base}-${Date.now()}`;
}

// src/modules/services/services.service.ts
var serviceInclude2 = {
  category: true,
  provider: true
};
var OPEN_SERVICE_BOOKING_STATUSES = ["PENDING", "ACCEPTED", "PAID"];
function orderByFor2(sort) {
  switch (sort) {
    case "price-asc":
      return [{ price: "asc" }, { createdAt: "desc" }];
    case "price-desc":
      return [{ price: "desc" }, { createdAt: "desc" }];
    case "rating":
      return [{ provider: { rating: "desc" } }, { createdAt: "desc" }];
    case "newest":
    default:
      return [{ createdAt: "desc" }];
  }
}
function buildListWhere(query) {
  const where = { status: "ACTIVE" };
  const and = [];
  if (query.category) {
    and.push({
      OR: [{ categoryId: query.category }, { category: { slug: query.category } }]
    });
  }
  if (query.providerId) {
    where.providerId = query.providerId;
  }
  if (query.minPrice !== void 0 || query.maxPrice !== void 0) {
    where.price = {
      ...query.minPrice !== void 0 ? { gte: query.minPrice } : {},
      ...query.maxPrice !== void 0 ? { lte: query.maxPrice } : {}
    };
  }
  if (query.area) {
    where.areas = { has: query.area };
  }
  if (query.search) {
    const search = query.search;
    and.push({
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { category: { name: { contains: search, mode: "insensitive" } } },
        { provider: { name: { contains: search, mode: "insensitive" } } },
        { provider: { businessName: { contains: search, mode: "insensitive" } } }
      ]
    });
  }
  if (and.length > 0) where.AND = and;
  return where;
}
var listServices3 = async (query) => {
  const where = buildListWhere(query);
  const skip = (query.page - 1) * query.limit;
  const [total, services] = await prisma.$transaction([
    prisma.service.count({ where }),
    prisma.service.findMany({
      where,
      include: serviceInclude2,
      orderBy: orderByFor2(query.sort),
      skip,
      take: query.limit
    })
  ]);
  return {
    items: services.map(toService),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit))
    }
  };
};
var featuredServices = async (limit2) => {
  const services = await prisma.service.findMany({
    where: { status: "ACTIVE" },
    include: serviceInclude2,
    orderBy: [{ provider: { rating: "desc" } }, { createdAt: "desc" }],
    take: limit2
  });
  return services.map(toService);
};
var getService = async (idOrSlug) => {
  const service = await prisma.service.findFirst({
    where: {
      status: "ACTIVE",
      OR: [{ id: idOrSlug }, { slug: idOrSlug }]
    },
    include: serviceInclude2
  });
  if (!service) throw new AppError_default(status15.NOT_FOUND, "Service not found.");
  return toService(service);
};
var listMyServices = async (providerId) => {
  const services = await prisma.service.findMany({
    where: { providerId },
    include: serviceInclude2,
    orderBy: [{ updatedAt: "desc" }]
  });
  return services.map(toService);
};
var assertCategory = async (categoryId) => {
  const category = await prisma.category.findFirst({ where: { id: categoryId, isActive: true } });
  if (!category) throw new AppError_default(status15.BAD_REQUEST, "Category not found.");
  return category;
};
var createService = async (providerId, input) => {
  const provider = await prisma.user.findUnique({ where: { id: providerId } });
  if (!provider) throw new AppError_default(status15.NOT_FOUND, "Account not found.");
  if (provider.appRole !== "PROVIDER") {
    throw new AppError_default(status15.FORBIDDEN, "Provider access is required.");
  }
  await assertCategory(input.categoryId);
  const service = await prisma.$transaction(async (tx) => {
    const slug = await uniqueServiceSlug(tx.service, input.title);
    return tx.service.create({
      data: {
        id: shortId("s"),
        title: input.title.trim(),
        slug,
        description: input.description.trim(),
        price: input.price,
        duration: input.duration,
        image: input.image.trim() || null,
        areas: input.areas.length > 0 ? input.areas : ["Dhaka"],
        highlights: input.highlights,
        status: input.status,
        providerId,
        categoryId: input.categoryId
      },
      include: serviceInclude2
    });
  });
  return toService(service);
};
var updateService = async (providerId, serviceId, input) => {
  const existing = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!existing) throw new AppError_default(status15.NOT_FOUND, "Service not found.");
  if (existing.providerId !== providerId) {
    throw new AppError_default(status15.FORBIDDEN, "You can only edit your own services.");
  }
  await assertCategory(input.categoryId);
  const updated = await prisma.$transaction(async (tx) => {
    const slug = await uniqueServiceSlug(tx.service, input.title, serviceId);
    return tx.service.update({
      where: { id: serviceId },
      data: {
        title: input.title.trim(),
        slug,
        description: input.description.trim(),
        price: input.price,
        duration: input.duration,
        image: input.image.trim() || null,
        areas: input.areas.length > 0 ? input.areas : ["Dhaka"],
        highlights: input.highlights,
        status: input.status,
        categoryId: input.categoryId
      },
      include: serviceInclude2
    });
  });
  return toService(updated);
};
var deleteService = async (providerId, serviceId) => {
  const existing = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!existing) throw new AppError_default(status15.NOT_FOUND, "Service not found.");
  if (existing.providerId !== providerId) {
    throw new AppError_default(status15.FORBIDDEN, "You can only delete your own services.");
  }
  const blocking = await prisma.booking.findFirst({
    where: {
      serviceId,
      status: { in: [...OPEN_SERVICE_BOOKING_STATUSES] }
    },
    select: { ref: true }
  });
  if (blocking) {
    throw new AppError_default(
      status15.CONFLICT,
      `This service has an open booking (${blocking.ref}). Resolve it before deleting the service.`
    );
  }
  await prisma.service.delete({ where: { id: serviceId } });
  return { success: true };
};
var servicesService = {
  listServices: listServices3,
  featuredServices,
  getService,
  listMyServices,
  createService,
  updateService,
  deleteService
};

// src/modules/services/services.controller.ts
var list4 = catchAsync(async (req, res) => {
  const result = await servicesService.listServices(req.query);
  sendResponse(res, {
    status: status16.OK,
    success: true,
    message: "Services retrieved successfully.",
    data: result.items,
    meta: result.meta
  });
});
var featured = catchAsync(async (req, res) => {
  const { limit: limit2 } = req.query;
  const services = await servicesService.featuredServices(limit2);
  sendResponse(res, {
    status: status16.OK,
    success: true,
    message: "Featured services retrieved successfully.",
    data: services,
    meta: { total: services.length }
  });
});
var get4 = catchAsync(async (req, res) => {
  const service = await servicesService.getService(String(req.params.id));
  sendResponse(res, {
    status: status16.OK,
    success: true,
    message: "Service retrieved successfully.",
    data: service
  });
});
var mine = catchAsync(async (req, res) => {
  const services = await servicesService.listMyServices(req.user.userId);
  sendResponse(res, {
    status: status16.OK,
    success: true,
    message: "Your services retrieved successfully.",
    data: services,
    meta: { total: services.length }
  });
});
var create2 = catchAsync(async (req, res) => {
  const service = await servicesService.createService(req.user.userId, req.body);
  sendResponse(res, {
    status: status16.CREATED,
    success: true,
    message: "Service created successfully.",
    data: service
  });
});
var update = catchAsync(async (req, res) => {
  const service = await servicesService.updateService(
    req.user.userId,
    String(req.params.id),
    req.body
  );
  sendResponse(res, {
    status: status16.OK,
    success: true,
    message: "Service updated successfully.",
    data: service
  });
});
var remove = catchAsync(async (req, res) => {
  const result = await servicesService.deleteService(req.user.userId, String(req.params.id));
  sendResponse(res, {
    status: status16.OK,
    success: true,
    message: "Service deleted successfully.",
    data: result
  });
});
var servicesController = {
  list: list4,
  featured,
  get: get4,
  mine,
  create: create2,
  update,
  remove
};

// src/modules/services/services.validation.ts
import { z as z7 } from "zod";
var areasField = z7.preprocess(
  (value) => {
    if (value === void 0 || value === null) return ["Dhaka"];
    if (typeof value === "string") {
      return value.split(",").map((part) => part.trim()).filter(Boolean);
    }
    if (Array.isArray(value)) {
      const cleaned = value.filter((item) => typeof item === "string").map((item) => item.trim()).filter(Boolean);
      return cleaned.length > 0 ? cleaned : ["Dhaka"];
    }
    return value;
  },
  z7.array(
    z7.string().min(2, "Each area must be at least 2 characters.").max(60, "Keep each area under 60 characters.")
  ).min(1, "Add at least one area you cover.").max(12, "List up to 12 areas.").default(["Dhaka"])
);
var highlightsField = z7.preprocess(
  (value) => {
    if (value === void 0 || value === null) return [];
    if (typeof value === "string") {
      return value.split("\n").map((line) => line.trim()).filter(Boolean);
    }
    if (Array.isArray(value)) {
      return value.filter((item) => typeof item === "string").map((item) => item.trim()).filter(Boolean);
    }
    return value;
  },
  z7.array(z7.string().max(90, "Keep each highlight under 90 characters.")).max(8, "Add up to 8 highlights.").default([])
);
var serviceBodySchema = z7.object({
  title: z7.string({ error: "Give the service a clear title." }).trim().min(4, "Give the service a clear title of at least 4 characters.").max(80, "Keep the title under 80 characters."),
  categoryId: z7.string({ error: "Choose a category." }).trim().min(1, "Choose the category this service belongs to."),
  description: z7.string({ error: "Describe the service." }).trim().min(20, "Describe the service in at least 20 characters so customers know what's included.").max(1200, "Keep the description under 1,200 characters."),
  price: z7.coerce.number({ error: "Enter a valid price." }).refine((value) => Number.isFinite(value), "Enter a valid price.").refine((value) => Number.isInteger(value), "Use a whole number, like 2500.").min(100, "Price must be at least \u09F3100.").max(5e5, "Keep the price at or under \u09F35,00,000."),
  duration: z7.coerce.number({ error: "Choose how long a visit takes." }).int("Choose a whole number of minutes.").min(30, "Duration must be at least 30 minutes.").max(720, "Keep the duration at or under 12 hours."),
  areas: areasField,
  highlights: highlightsField,
  image: z7.string().trim().max(500, "Keep the image URL under 500 characters.").refine((value) => value === "" || /^https?:\/\//.test(value) || value.startsWith("/"), {
    message: "Use a full https:// image URL or a local path starting with /."
  }).optional().default(""),
  status: z7.enum(["ACTIVE", "INACTIVE"], { error: "Status must be ACTIVE or INACTIVE." }).optional().default("ACTIVE")
});
var createServiceSchema = z7.object({ body: serviceBodySchema });
var updateServiceSchema = z7.object({ body: serviceBodySchema });
var optionalNumber2 = (label) => z7.preprocess(
  (value) => value === "" || value === void 0 || value === null ? void 0 : value,
  z7.coerce.number({ error: `${label} must be a number.` }).min(0, `${label} cannot be negative.`).optional()
);
var serviceListQuerySchema = z7.object({
  query: z7.object({
    search: z7.string().trim().max(120).optional(),
    category: z7.string().trim().max(120).optional(),
    providerId: z7.string().trim().max(120).optional(),
    minPrice: optionalNumber2("Minimum price"),
    maxPrice: optionalNumber2("Maximum price"),
    area: z7.string().trim().max(80).optional(),
    sort: z7.enum(["newest", "price-asc", "price-desc", "rating"]).optional().default("newest"),
    page: z7.coerce.number().int().min(1).optional().default(1),
    limit: z7.coerce.number().int().min(1).max(50).optional().default(6)
  })
});
var featuredQuerySchema = z7.object({
  query: z7.object({
    limit: z7.coerce.number().int().min(1).max(24).optional().default(6)
  })
});
var serviceIdParamSchema = z7.object({
  params: z7.object({
    id: z7.string().trim().min(1, "Service identifier is required.")
  })
});
var updateServiceRequestSchema = z7.object({
  params: z7.object({
    id: z7.string().trim().min(1, "Service identifier is required.")
  }),
  body: serviceBodySchema
});

// src/modules/services/services.route.ts
var router7 = Router7();
router7.get("/featured", validateRequest(featuredQuerySchema), servicesController.featured);
router7.get("/", validateRequest(serviceListQuerySchema), servicesController.list);
router7.get("/mine", checkAuth(AppRole.PROVIDER), servicesController.mine);
router7.post(
  "/",
  checkAuth(AppRole.PROVIDER),
  denyReadOnly,
  validateRequest(createServiceSchema),
  servicesController.create
);
router7.get("/:id", validateRequest(serviceIdParamSchema), servicesController.get);
router7.patch(
  "/:id",
  checkAuth(AppRole.PROVIDER),
  denyReadOnly,
  validateRequest(updateServiceRequestSchema),
  servicesController.update
);
router7.delete(
  "/:id",
  checkAuth(AppRole.PROVIDER),
  denyReadOnly,
  validateRequest(serviceIdParamSchema),
  servicesController.remove
);
var servicesRouter = router7;

// src/modules/uploads/uploads.route.ts
import { Router as Router8 } from "express";
import multer from "multer";
import status19 from "http-status";

// src/modules/uploads/uploads.controller.ts
import status18 from "http-status";

// src/modules/uploads/uploads.service.ts
import status17 from "http-status";
async function uploadImageToImgbb(file) {
  if (!file) {
    throw new AppError_default(status17.BAD_REQUEST, "Choose an image file to upload.");
  }
  if (!envVars.IMGBB_API_KEY) {
    throw new AppError_default(
      status17.SERVICE_UNAVAILABLE,
      "Image uploads are not configured. Add IMGBB_API_KEY to the server environment."
    );
  }
  const form = new FormData();
  form.append("image", file.buffer.toString("base64"));
  form.append("name", `availcore-${Date.now()}`);
  let response;
  try {
    response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(envVars.IMGBB_API_KEY)}`,
      {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(2e4)
      }
    );
  } catch (error) {
    console.error("[imgbb] Upload request failed:", error instanceof Error ? error.message : error);
    throw new AppError_default(
      status17.BAD_GATEWAY,
      "Could not reach ImgBB. Check your connection and try again."
    );
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError_default(status17.BAD_GATEWAY, "ImgBB returned an unreadable response.");
  }
  if (!response.ok || !payload.success || !payload.data?.url) {
    const detail = payload.error?.message ? ` (${payload.error.message})` : "";
    console.error("[imgbb] Upload rejected:", response.status, payload.error?.message ?? "");
    throw new AppError_default(
      status17.BAD_GATEWAY,
      `ImgBB could not store the image${detail}. Check IMGBB_API_KEY and try again.`
    );
  }
  return {
    url: payload.data.url,
    displayUrl: payload.data.display_url ?? payload.data.url,
    deleteUrl: payload.data.delete_url ?? "",
    thumbUrl: payload.data.thumb?.url ?? payload.data.url,
    width: payload.data.width ?? null,
    height: payload.data.height ?? null,
    size: payload.data.size ?? file.size,
    provider: "imgbb"
  };
}

// src/modules/uploads/uploads.controller.ts
var image = catchAsync(async (req, res) => {
  const result = await uploadImageToImgbb(req.file);
  sendResponse(res, {
    status: status18.CREATED,
    success: true,
    message: "Image uploaded successfully.",
    data: result
  });
});
var uploadsController = {
  image
};

// src/modules/uploads/uploads.route.ts
var ALLOWED_MIME_TYPES = /* @__PURE__ */ new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif"
]);
var MAX_FILE_SIZE = 5 * 1024 * 1024;
var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      callback(
        new AppError_default(
          status19.BAD_REQUEST,
          "Upload a JPG, PNG, WebP, GIF or AVIF image."
        )
      );
      return;
    }
    callback(null, true);
  }
});
function singleImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (!error) return next();
    if (error instanceof AppError_default) return next(error);
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new AppError_default(status19.BAD_REQUEST, "Image must be 5 MB or smaller."));
      }
      if (error.code === "LIMIT_UNEXPECTED_FILE") {
        return next(new AppError_default(status19.BAD_REQUEST, "Attach one image using the 'image' field."));
      }
      return next(new AppError_default(status19.BAD_REQUEST, error.message));
    }
    return next(error);
  });
}
var router8 = Router8();
router8.post("/image", checkAuth(), denyReadOnly, singleImage, uploadsController.image);
var uploadsRouter = router8;

// src/modules/users/users.route.ts
import { Router as Router9 } from "express";

// src/modules/users/users.controller.ts
import status21 from "http-status";

// src/modules/users/users.service.ts
import status20 from "http-status";
async function requireActiveUser(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError_default(status20.NOT_FOUND, "Account not found.");
  if (user.banned) {
    throw new AppError_default(
      status20.FORBIDDEN,
      "This account has been blocked. Contact support@availcore.com for help."
    );
  }
  return user;
}
var getMe2 = async (userId) => {
  const user = await requireActiveUser(userId);
  return toPublicUser(user);
};
var updateProfile = async (userId, input) => {
  await requireActiveUser(userId);
  const data = {};
  if (input.name !== void 0) data.name = input.name.trim();
  if (input.phone !== void 0) data.phone = input.phone.trim();
  if (input.address !== void 0) data.address = input.address.trim();
  if (input.image !== void 0) data.image = input.image.trim() || null;
  const updated = await prisma.user.update({ where: { id: userId }, data });
  return toPublicUser(updated);
};
var changePassword = async (userId, input) => {
  await requireActiveUser(userId);
  const account = await prisma.account.findFirst({
    where: { userId, providerId: "credential" }
  });
  const matches = await verifyPassword(input.currentPassword, account?.password);
  if (!account || !matches) {
    throw new AppError_default(status20.BAD_REQUEST, "Your current password is incorrect.");
  }
  if (input.currentPassword === input.newPassword) {
    throw new AppError_default(
      status20.BAD_REQUEST,
      "Choose a new password that is different from your current one."
    );
  }
  const passwordHash = await hashPassword(input.newPassword);
  await prisma.account.update({ where: { id: account.id }, data: { password: passwordHash } });
  return { success: true };
};
var beginTotpSetup = async (userId) => {
  const user = await requireActiveUser(userId);
  if (user.twoFactorEnabled) {
    throw new AppError_default(status20.BAD_REQUEST, "Two-factor authentication is already on.");
  }
  const secret = generateTotpSecret();
  const expiresAt = new Date(Date.now() + envVars.TOTP_PENDING_EXPIRES_MINUTES * 60 * 1e3);
  await prisma.user.update({
    where: { id: userId },
    data: { totpPendingSecret: secret, totpPendingExpiresAt: expiresAt }
  });
  return {
    secret,
    otpauthUrl: buildOtpauthUrl(secret, user.email),
    issuer: "AvailCore",
    account: user.email
  };
};
var confirmTotpSetup = async (userId, code) => {
  const user = await requireActiveUser(userId);
  if (user.twoFactorEnabled) {
    throw new AppError_default(status20.BAD_REQUEST, "Two-factor authentication is already on.");
  }
  if (!user.totpPendingSecret || !user.totpPendingExpiresAt || user.totpPendingExpiresAt.getTime() < Date.now()) {
    throw new AppError_default(status20.BAD_REQUEST, "Your setup session has expired. Start again.");
  }
  if (!verifyTotp(user.totpPendingSecret, code)) {
    throw new AppError_default(
      status20.BAD_REQUEST,
      "That code did not match. Check your authenticator and try again."
    );
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorEnabled: true,
      totpSecret: user.totpPendingSecret,
      totpPendingSecret: null,
      totpPendingExpiresAt: null
    }
  });
  return toPublicUser(updated);
};
var disableTotp = async (userId, code) => {
  const user = await requireActiveUser(userId);
  if (!user.twoFactorEnabled || !user.totpSecret) {
    throw new AppError_default(status20.BAD_REQUEST, "Two-factor authentication is already off.");
  }
  if (!verifyTotp(user.totpSecret, code)) {
    throw new AppError_default(status20.BAD_REQUEST, "That code is not valid. Try again.");
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorEnabled: false,
      totpSecret: null,
      totpPendingSecret: null,
      totpPendingExpiresAt: null
    }
  });
  return toPublicUser(updated);
};
var usersService = {
  getMe: getMe2,
  updateProfile,
  changePassword,
  beginTotpSetup,
  confirmTotpSetup,
  disableTotp
};

// src/modules/users/users.controller.ts
var getMe3 = catchAsync(async (req, res) => {
  const user = await usersService.getMe(req.user.userId);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Profile retrieved successfully.",
    data: { user }
  });
});
var updateMe = catchAsync(async (req, res) => {
  const user = await usersService.updateProfile(req.user.userId, req.body);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Profile updated successfully.",
    data: { user }
  });
});
var changePassword2 = catchAsync(async (req, res) => {
  const result = await usersService.changePassword(req.user.userId, req.body);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Password updated successfully.",
    data: result
  });
});
var beginTotpSetup2 = catchAsync(async (req, res) => {
  const result = await usersService.beginTotpSetup(req.user.userId);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Scan or copy the setup key, then confirm with a 6-digit code.",
    data: result
  });
});
var confirmTotpSetup2 = catchAsync(async (req, res) => {
  const user = await usersService.confirmTotpSetup(req.user.userId, req.body.code);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Two-factor authentication is now on.",
    data: { user }
  });
});
var disableTotp2 = catchAsync(async (req, res) => {
  const user = await usersService.disableTotp(req.user.userId, req.body.code);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Two-factor authentication is now off.",
    data: { user }
  });
});
var usersController = {
  getMe: getMe3,
  updateMe,
  changePassword: changePassword2,
  beginTotpSetup: beginTotpSetup2,
  confirmTotpSetup: confirmTotpSetup2,
  disableTotp: disableTotp2
};

// src/modules/users/users.validation.ts
import { z as z8 } from "zod";
var imageField = z8.string().trim().max(500, "Keep the image URL under 500 characters.").refine((value) => value === "" || /^https?:\/\//.test(value) || value.startsWith("/"), {
  message: "Use a full https:// image URL or a local path starting with /."
});
var totpCode = z8.string({ error: "Enter the 6-digit code." }).trim().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app.");
var updateProfileSchema = z8.object({
  body: z8.object({
    name: z8.string().trim().min(2, "Enter your full name.").max(60, "Keep your name under 60 characters.").optional(),
    phone: z8.string().trim().max(20, "Keep the phone number under 20 characters.").refine((value) => value === "" || /^[+0-9()\-\s]{7,20}$/.test(value), {
      message: "Use a valid phone number, like +880 1712-345678."
    }).optional(),
    address: z8.string().trim().max(240, "Keep the address under 240 characters.").optional(),
    image: imageField.optional()
  })
});
var changePasswordSchema = z8.object({
  body: z8.object({
    currentPassword: z8.string({ error: "Enter your current password." }).min(1, "Enter your current password."),
    newPassword: z8.string({ error: "Enter a new password." }).min(8, "Use at least 8 characters.").max(72, "Keep your password under 72 characters.").regex(/[A-Za-z]/, "Include at least one letter.").regex(/\d/, "Include at least one number.")
  })
});
var totpCodeSchema = z8.object({
  body: z8.object({ code: totpCode })
});

// src/modules/users/users.route.ts
var router9 = Router9();
router9.use(checkAuth());
router9.get("/me", usersController.getMe);
router9.patch("/me", denyReadOnly, validateRequest(updateProfileSchema), usersController.updateMe);
router9.patch(
  "/me/password",
  denyReadOnly,
  validateRequest(changePasswordSchema),
  usersController.changePassword
);
router9.post("/me/2fa/setup", denyReadOnly, usersController.beginTotpSetup);
router9.post("/me/2fa/confirm", denyReadOnly, validateRequest(totpCodeSchema), usersController.confirmTotpSetup);
router9.post("/me/2fa/disable", denyReadOnly, validateRequest(totpCodeSchema), usersController.disableTotp);
var usersRouter = router9;

// src/index.ts
var router10 = Router10();
router10.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "AvailCore API is healthy",
    data: { status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() }
  });
});
router10.use("/auth", authRouter);
router10.use("/users", usersRouter);
router10.use("/categories", categoriesRouter);
router10.use("/services", servicesRouter);
router10.use("/bookings", bookingsRouter);
router10.use("/payments", paymentsRouter);
router10.use("/uploads", uploadsRouter);
router10.use("/chat", chatRouter);
router10.use("/admin", adminRouter);
var indexRouter = router10;

// src/lib/auth.ts
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
var auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql"
  }),
  emailAndPassword: {
    enabled: true
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60
      // 5 minutes
    }
  },
  advanced: {
    cookiePrefix: "better-auth",
    useSecureCookies: process.env.NODE_ENV === "production",
    crossSubDomainCookies: {
      enabled: false
    },
    disableCSRFCheck: true,
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      httpOnly: false
    }
  }
});

// src/middleware/globalErrorHandler.ts
import status24 from "http-status";
import z9 from "zod";
import jwt2 from "jsonwebtoken";

// src/errorHelpers/handleZodError.ts
import status22 from "http-status";
var handleZodError = (err) => {
  const statusCode = status22.BAD_REQUEST;
  const message2 = "Validation failed. Please check the highlighted fields.";
  const errorSources = [];
  err.issues.forEach((issue) => {
    errorSources.push({
      path: issue.path.join(" => "),
      message: issue.message
    });
  });
  return {
    success: false,
    message: message2,
    errorSources,
    statusCode
  };
};

// src/config/cloudinary.config.ts
import { v2 as cloudinary } from "cloudinary";
import status23 from "http-status";
cloudinary.config({
  cloud_name: envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME,
  api_key: envVars.CLOUDINARY.CLOUDINARY_API_KEY,
  api_secret: envVars.CLOUDINARY.CLOUDINARY_API_SECRET
});
var deleteFileFromCloudinary = async (url) => {
  try {
    const regex = /\/v\d+\/(.+?)(?:\.[a-zA-Z0-9]+)+$/;
    const match = url.match(regex);
    if (match && match[1]) {
      const publicId = match[1];
      const isRaw = url.includes("/raw/upload/");
      const resourceType = isRaw ? "raw" : "image";
      await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType
      });
    }
  } catch (error) {
    console.error("Error deleting file from Cloudinary:", error);
    throw new AppError_default(status23.INTERNAL_SERVER_ERROR, "Failed to delete file from Cloudinary");
  }
};

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = async (err, req, res, _next) => {
  const uploadReq = req;
  try {
    if (uploadReq.file?.path) {
      await deleteFileFromCloudinary(uploadReq.file.path);
    }
    if (Array.isArray(uploadReq.files) && uploadReq.files.length > 0) {
      await Promise.all(
        uploadReq.files.filter((file) => file.path).map((file) => deleteFileFromCloudinary(file.path))
      );
    }
  } catch (cleanupError) {
    console.error("Failed to clean up uploaded files:", cleanupError);
  }
  let errorSources = [];
  let statusCode = status24.INTERNAL_SERVER_ERROR;
  let message2 = "Internal Server Error";
  let stack = void 0;
  const isPrismaKnownError = (error) => typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" && String(error.code).startsWith("P");
  if (err instanceof z9.ZodError) {
    const simplifiedError = handleZodError(err);
    statusCode = simplifiedError.statusCode;
    message2 = simplifiedError.message;
    errorSources = [...simplifiedError.errorSources];
    stack = err.stack;
  } else if (err instanceof AppError_default) {
    statusCode = err.statusCode;
    message2 = err.message;
    stack = err.stack;
    errorSources = [{ path: "", message: err.message }];
  } else if (err instanceof jwt2.TokenExpiredError) {
    statusCode = status24.UNAUTHORIZED;
    message2 = "Your session has expired. Please log in again.";
    errorSources = [{ path: "", message: message2 }];
  } else if (err instanceof jwt2.JsonWebTokenError) {
    statusCode = status24.UNAUTHORIZED;
    message2 = "Invalid authentication token. Please log in again.";
    errorSources = [{ path: "", message: message2 }];
  } else if (isPrismaKnownError(err)) {
    stack = err instanceof Error ? err.stack : void 0;
    if (err.code === "P2002") {
      statusCode = status24.CONFLICT;
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(", ") : "record";
      message2 = `A record with this ${target} already exists.`;
      errorSources = [{ path: typeof err.meta?.target === "string" ? err.meta.target : "", message: message2 }];
    } else if (err.code === "P2025") {
      statusCode = status24.NOT_FOUND;
      message2 = "The requested record was not found.";
      errorSources = [{ path: "", message: message2 }];
    } else if (err.code === "P2003") {
      statusCode = status24.BAD_REQUEST;
      message2 = "This record is still referenced by other data and cannot be changed.";
      errorSources = [{ path: "", message: message2 }];
    } else {
      statusCode = status24.BAD_REQUEST;
      message2 = "The database rejected this request.";
      errorSources = [{ path: "", message: message2 }];
    }
  } else if (err instanceof SyntaxError && "status" in err && err.status === 400) {
    statusCode = status24.BAD_REQUEST;
    message2 = "Malformed JSON in the request body.";
    errorSources = [{ path: "", message: message2 }];
  } else if (err instanceof Error) {
    statusCode = status24.INTERNAL_SERVER_ERROR;
    message2 = err.message || "Internal Server Error";
    stack = err.stack;
    errorSources = [{ path: "", message: message2 }];
  }
  void prisma;
  if (statusCode >= 500) {
    console.error("[error]", statusCode, message2, err);
  } else if (envVars.NODE_ENV === "development") {
    console.warn(`[error] ${statusCode} ${message2} (${req.method} ${req.originalUrl})`);
  }
  const errorResponse = {
    success: false,
    message: message2,
    errorSources,
    ...envVars.NODE_ENV === "development" ? { error: err, stack } : {}
  };
  res.status(statusCode).json(errorResponse);
};

// src/app.ts
var app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
var allowedOrigins = Array.from(
  new Set(
    [envVars.CLIENT_URL, envVars.FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"].filter(
      Boolean
    )
  )
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const isAllowed = allowedOrigins.includes(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);
      if (isAllowed) return callback(null, true);
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie", "X-AvailCore-Signature", "Stripe-Signature"],
    exposedHeaders: ["Set-Cookie"]
  })
);
app.use(cookieParser());
var skipLimiter = () => envVars.NODE_ENV === "test";
var apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1e3,
  limit: 1e3,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: skipLimiter,
  message: { success: false, message: "Too many requests. Please wait a few minutes and try again." }
});
var authLimiter = rateLimit({
  windowMs: 15 * 60 * 1e3,
  limit: 150,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: skipLimiter,
  message: { success: false, message: "Too many sign-in attempts. Please wait a few minutes and try again." }
});
app.use("/api", apiLimiter);
app.use("/api/v1/auth", authLimiter);
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "AvailCore API is running successfully",
    service: "AvailCore Home-Service Booking API",
    version: "1.0.0",
    environment: envVars.NODE_ENV,
    docs: "/api/v1/health",
    uptime: process.uptime(),
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.use("/api/v1", indexRouter);
app.use((req, _res, next) => {
  next(new AppError_default(status25.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`));
});
app.use(globalErrorHandler);
var app_default = app;

// src/server.ts
var PORT = envVars.PORT || 5e3;
async function main() {
  try {
    await prisma.$connect();
    console.log("Connected to the database successfully.");
    app_default.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
      console.log(`API base URL: http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    console.error("An error occurred:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}
main();
