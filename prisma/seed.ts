import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import type { Prisma } from "../generated/prisma/client";

/**
 * Seeds the AvailCore Postgres database with the same demo data the frontend
 * local-demo layer uses (users, categories, services, bookings, payments).
 * Run with: npm run seeding
 */

type Role = "CUSTOMER" | "PROVIDER" | "ADMIN";
type ServiceStatus = "ACTIVE" | "INACTIVE";
type BookingStatus = "PENDING" | "ACCEPTED" | "PAID" | "COMPLETED" | "REJECTED" | "CANCELLED";
type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";
type RefundState = "NONE" | "REQUESTED" | "REFUNDED";
type OtpPurpose = "EMAIL" | "RESET";

interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: Role;
  phone: string;
  address: string;
  image: string;
  isBlocked: boolean;
  twoFactorEnabled: boolean;
  totpSecret?: string;
  emailVerified: boolean;
  createdAt: string;
  businessName?: string;
  bio?: string;
  rating?: number;
  jobsDone?: number;
  since?: number;
  readOnly?: boolean;
  isDemo?: boolean;
}
interface Category { id: string; name: string; slug: string; description: string; tagline: string; }
interface Service { id: string; title: string; slug: string; description: string; price: number; duration: number; image: string; categoryId: string; providerId: string; areas: string[]; status: ServiceStatus; highlights: string[]; createdAt: string; updatedAt: string; }
interface TimelineEvent { status: BookingStatus | "CREATED"; label: string; at: string; note?: string; }
interface Booking { id: string; ref: string; customerId: string; providerId: string; serviceId: string; categoryId: string; serviceTitle: string; serviceImage: string; providerName: string; customerName: string; customerPhone: string; scheduledAt: string; duration: number; address: string; notes: string; amount: number; status: BookingStatus; rejectionNote?: string; createdAt: string; updatedAt: string; timeline: TimelineEvent[]; }
interface Payment { id: string; ref: string; bookingId: string; customerId: string; providerId: string; amount: number; status: PaymentStatus; method: string; stripeRef: string; paidAt?: string; refundState: RefundState; refundRequestedAt?: string; refundedAt?: string; createdAt: string; updatedAt: string; }
interface OtpRecord { code: string; purpose: OtpPurpose; expiresAt: string; }
interface DbState { version: number; seededAt: string; users: User[]; categories: Category[]; services: Service[]; bookings: Booking[]; payments: Payment[]; otps: Record<string, OtpRecord>; totpPending: Record<string, string>; }

export const DB_VERSION = 1;

const now = new Date();

function at(dayOffset: number, hour: number, minute = 0) {
  const d = new Date(now);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function hoursAgo(hours: number) {
  return new Date(now.getTime() - hours * 3600000).toISOString();
}

function daysAgo(days: number, hour = 10, minute = 0) {
  return at(-days, hour, minute);
}

function monthBack(months: number, day: number, hour = 11) {
  return new Date(now.getFullYear(), now.getMonth() - months, day, hour, 0, 0, 0).toISOString();
}

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const categories: Category[] = [
  {
    id: "cat-cleaning",
    name: "Home Cleaning",
    slug: "cleaning",
    tagline: "A fresher home, without lifting a finger.",
    description: "Deep cleans, kitchen resets and regular upkeep by trained home-care crews.",
  },
  {
    id: "cat-plumbing",
    name: "Plumbing",
    slug: "plumbing",
    tagline: "Leaks fixed before they become problems.",
    description: "Leak repairs, fittings, geysers and everyday pipe work done cleanly.",
  },
  {
    id: "cat-electrical",
    name: "Electrical Repair",
    slug: "electrical",
    tagline: "Safe hands for every wire and switch.",
    description: "Fault finding, installations and switchboard repairs by licensed electricians.",
  },
  {
    id: "cat-ac",
    name: "AC Servicing",
    slug: "ac",
    tagline: "Cool, quiet air all year round.",
    description: "Jet servicing, gas refills and seasonal maintenance for split and window ACs.",
  },
  {
    id: "cat-appliance",
    name: "Appliance Repair",
    slug: "appliance",
    tagline: "Bring your everyday machines back to life.",
    description: "Diagnosis and repair for washing machines, refrigerators and small appliances.",
  },
  {
    id: "cat-painting",
    name: "Painting",
    slug: "painting",
    tagline: "New colour, neatly applied.",
    description: "Room refreshes, feature walls and full interior painting with tidy finishing.",
  },
  {
    id: "cat-carpentry",
    name: "Carpentry",
    slug: "carpentry",
    tagline: "Built to fit your space.",
    description: "Shelves, cabinets, doors and furniture repairs finished with a careful eye.",
  },
  {
    id: "cat-pest",
    name: "Pest Control",
    slug: "pest",
    tagline: "A home that stays yours.",
    description: "Odourless, family-safe treatments for common household pests and termites.",
  },
];

const users: User[] = [
  {
    id: "u-customer",
    name: "Nusrat Jahan",
    email: "customer@availcore.com",
    password: "Demo@1234",
    role: "CUSTOMER",
    phone: "+880 1712-345678",
    address: "House 12, Road 5, Dhanmondi, Dhaka 1205",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(190),
    isDemo: true,
  },
  {
    id: "u-provider",
    name: "Rafiq Hasan",
    email: "provider@availcore.com",
    password: "Demo@1234",
    role: "PROVIDER",
    phone: "+880 1711-204588",
    address: "Block C, Mirpur 10, Dhaka 1216",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(420),
    businessName: "Fixwell Home Services",
    bio: "Licensed plumber and home-care specialist. I lead a small crew that treats every home like our own — shoe covers on, workspace left cleaner than we found it.",
    rating: 4.9,
    jobsDone: 312,
    since: 2019,
    isDemo: true,
  },
  {
    id: "u-provider-2",
    name: "Ayesha Rahman",
    email: "ayesha@brightspark.com",
    password: "Demo@1234",
    role: "PROVIDER",
    phone: "+880 1813-550120",
    address: "Road 8, Dhanmondi, Dhaka 1209",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(330),
    businessName: "BrightSpark Electricals",
    bio: "Licensed electrician with a soft spot for old switchboards and tricky faults. Clear explanations, safe work and no unnecessary replacements.",
    rating: 4.8,
    jobsDone: 184,
    since: 2020,
  },
  {
    id: "u-provider-3",
    name: "Imran Kabir",
    email: "imran@coolairpro.com",
    password: "Demo@1234",
    role: "PROVIDER",
    phone: "+880 1912-771034",
    address: "Road 11, Banani, Dhaka 1213",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(510),
    businessName: "CoolAir Pro",
    bio: "HVAC technician since 2018. We service split and window units with calibrated gauges, and we always show you the readings before we leave.",
    rating: 4.9,
    jobsDone: 427,
    since: 2018,
  },
  {
    id: "u-provider-4",
    name: "Shafiq Ahmed",
    email: "shafiq@finishlinebd.com",
    password: "Demo@1234",
    role: "PROVIDER",
    phone: "+880 1611-892045",
    address: "Block D, Bashundhara R/A, Dhaka 1229",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(260),
    businessName: "FinishLine Home Studio",
    bio: "Painter and carpenter with twelve years on the tools. We plan the dust, protect your furniture and finish on the day we promise.",
    rating: 4.7,
    jobsDone: 96,
    since: 2021,
  },
  {
    id: "u-provider-5",
    name: "Maya Das",
    email: "maya@pestawaydhaka.com",
    password: "Demo@1234",
    role: "PROVIDER",
    phone: "+880 1755-309112",
    address: "Road 3, Uttara Sector 7, Dhaka 1230",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(300),
    businessName: "PestAway Dhaka",
    bio: "Certified pest management technician. Family-safe, low-odour treatments with a written follow-up plan and a 30-day service guarantee.",
    rating: 4.8,
    jobsDone: 203,
    since: 2019,
  },
  {
    id: "u-provider-6",
    name: "Tanvir Alam",
    email: "tanvir@alamappliance.com",
    password: "Demo@1234",
    role: "PROVIDER",
    phone: "+880 1814-665290",
    address: "Tajmahal Road, Mohammadpur, Dhaka 1207",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(215),
    businessName: "Alam Appliance Care",
    bio: "Factory-trained on washing machines and refrigerators. I carry common spares on the first visit, so most jobs are done the same day.",
    rating: 4.7,
    jobsDone: 148,
    since: 2020,
  },
  {
    id: "u-customer-2",
    name: "Farhana Akter",
    email: "farhana@example.com",
    password: "Demo@1234",
    role: "CUSTOMER",
    phone: "+880 1722-118844",
    address: "Flat 4B, Road 11, Banani, Dhaka 1213",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(120),
  },
  {
    id: "u-customer-3",
    name: "Sakib Chowdhury",
    email: "sakib@example.com",
    password: "Demo@1234",
    role: "CUSTOMER",
    phone: "+880 1911-630921",
    address: "House 27, Road 7, Sector 4, Uttara, Dhaka 1230",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(85),
  },
  {
    id: "u-customer-4",
    name: "Mehjabin Rahman",
    email: "mehjabin@example.com",
    password: "Demo@1234",
    role: "CUSTOMER",
    phone: "+880 1611-447700",
    address: "Apartment 6A, Road 51, Gulshan 2, Dhaka 1212",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(150),
  },
  {
    id: "u-customer-5",
    name: "Rezaul Karim",
    email: "rezaul@example.com",
    password: "Demo@1234",
    role: "CUSTOMER",
    phone: "+880 1755-902310",
    address: "House 9, Block C, Tajmahal Road, Mohammadpur, Dhaka 1207",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(65),
  },
  {
    id: "u-google",
    name: "Arif Mahmud",
    email: "arif.mahmud@gmail.com",
    password: "Demo@1234",
    role: "CUSTOMER",
    phone: "+880 1710-778899",
    address: "Flat 3C, Road 27, Gulshan 1, Dhaka 1212",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(40),
  },
  {
    id: "u-2fa",
    name: "Rumana Islam",
    email: "twofactor@availcore.com",
    password: "Demo@1234",
    role: "CUSTOMER",
    phone: "+880 1733-445566",
    address: "House 5, Road 2, Lalmatia, Dhaka 1207",
    image: "",
    isBlocked: false,
    twoFactorEnabled: true,
    totpSecret: "JBSWY3DPEHPK3PXP",
    emailVerified: true,
    createdAt: daysAgo(55),
  },
  {
    id: "u-blocked",
    name: "Jahid Hossain",
    email: "jahid@example.com",
    password: "Demo@1234",
    role: "CUSTOMER",
    phone: "+880 1599-000111",
    address: "Mirpur 1, Dhaka 1216",
    image: "",
    isBlocked: true,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(30),
  },
  {
    id: "u-admin",
    name: "Sadia Karim",
    email: "admin@availcore.com",
    password: "Admin@1234",
    role: "ADMIN",
    phone: "+880 1700-112233",
    address: "AvailCore HQ, Gulshan Avenue, Dhaka 1212",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(600),
  },
  {
    id: "u-admin-demo",
    name: "Demo Admin",
    email: "demo-admin@availcore.com",
    password: "Demo@1234",
    role: "ADMIN",
    phone: "+880 1700-000000",
    address: "AvailCore HQ, Gulshan Avenue, Dhaka 1212",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(600),
    readOnly: true,
    isDemo: true,
  },
  {
    id: "u-availcore-admin",
    name: "AvailCore Admin",
    email: "availcore.admin@gmail.com",
    password: "As1234567890",
    role: "ADMIN",
    phone: "+880 1700-445566",
    address: "AvailCore HQ, Gulshan Avenue, Dhaka 1212",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(180),
  },
  {
    id: "u-availcore-provider",
    name: "AvailCore Provider",
    email: "availcore.provider@gmail.com",
    password: "As1234567890",
    role: "PROVIDER",
    phone: "+880 1711-778899",
    address: "House 18, Road 9, Dhanmondi, Dhaka 1209",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(150),
    businessName: "AvailCore Home Services",
    bio: "Reliable home maintenance team covering cleaning, electrical, AC and plumbing fixes across central Dhaka.",
    rating: 4.9,
    jobsDone: 64,
    since: 2022,
  },
  {
    id: "u-availcore-customer",
    name: "AvailCore Customer",
    email: "availcore.customer@gmail.com",
    password: "As1234567890",
    role: "CUSTOMER",
    phone: "+880 1811-223344",
    address: "Flat 3A, House 12, Road 5, Banani, Dhaka 1213",
    image: "",
    isBlocked: false,
    twoFactorEnabled: false,
    emailVerified: true,
    createdAt: daysAgo(90),
  },
];

type ServiceSeed = Omit<Service, "slug" | "createdAt" | "updatedAt"> & { createdAt?: string };

const serviceSeeds: ServiceSeed[] = [
  {
    id: "s-deep-clean",
    title: "Full Home Deep Cleaning",
    categoryId: "cat-cleaning",
    providerId: "u-provider",
    price: 3499,
    duration: 240,
    image: "/images/cleaning.jpg",
    areas: ["Dhanmondi", "Mohammadpur", "Jatrabari", "Bashundhara"],
    status: "ACTIVE",
    description:
      "A top-to-bottom reset for your whole home. Our crew handles dusting, floor scrubbing, bathroom sanitising and a detailed kitchen clean — with all supplies included.",
    highlights: [
      "All rooms, balconies and corridors",
      "Bathroom and kitchen degreasing",
      "Eco-safe supplies and microfibre tools",
      "Team of 2–3 professionals with supervisor",
    ],
  },
  {
    id: "s-kitchen-clean",
    title: "Kitchen & Bathroom Deep Clean",
    categoryId: "cat-cleaning",
    providerId: "u-provider",
    price: 1899,
    duration: 150,
    image: "/images/cleaning.jpg",
    areas: ["Dhanmondi", "Mohammadpur", "Jatrabari"],
    status: "ACTIVE",
    description:
      "The two hardest-working rooms in your home, taken apart, degreased and sanitised. Ideal before guests, after renovation or as a quarterly refresh.",
    highlights: [
      "Stovetop, counters and cabinet fronts",
      "Tiles, grout and glass screens",
      "Sink, drain and tap descaling",
      "Bathroom sanitisation included",
    ],
  },
  {
    id: "s-leak-repair",
    title: "Leak Repair & Pipe Fitting",
    categoryId: "cat-plumbing",
    providerId: "u-provider",
    price: 699,
    duration: 60,
    image: "/images/plumbing.jpg",
    areas: ["Dhanmondi", "Mohammadpur", "Jatrabari", "Bashundhara", "Uttara"],
    status: "ACTIVE",
    description:
      "Visible drip, damp wall or a pipe that will not stop singing? We trace the source, repair or replace the faulty section and test the line before leaving.",
    highlights: [
      "Leak detection and pipe repair",
      "Tap, valve and connector replacement",
      "Pressure test after the fix",
      "30-day workmanship guarantee",
    ],
  },
  {
    id: "s-bathroom-plumbing",
    title: "Bathroom Fittings & Geyser Service",
    categoryId: "cat-plumbing",
    providerId: "u-provider",
    price: 1299,
    duration: 90,
    image: "/images/plumbing.jpg",
    areas: ["Dhanmondi", "Mohammadpur"],
    status: "INACTIVE",
    description:
      "Shower, basin and geyser servicing in one visit. We descale outlets, check seals and make sure your hot-water line is safe and leak-free.",
    highlights: [
      "Shower and basin fitting check",
      "Geyser flush and safety test",
      "Seal and washer replacement",
      "Parts quoted before work begins",
    ],
  },
  {
    id: "s-wiring",
    title: "Wiring Fault Diagnosis & Repair",
    categoryId: "cat-electrical",
    providerId: "u-provider-2",
    price: 899,
    duration: 60,
    image: "/images/electrical.jpg",
    areas: ["Dhanmondi", "Mohammadpur", "Lalmatia", "Banani"],
    status: "ACTIVE",
    description:
      "Tripping breakers, flickering lights or a socket that has given up? We diagnose the circuit with proper test equipment and fix only what needs fixing.",
    highlights: [
      "Circuit and earthing tests",
      "Fault tracing behind panels",
      "Safe replacement of damaged wire",
      "Written summary of the repair",
    ],
  },
  {
    id: "s-fan-light",
    title: "Fan, Light & Switch Installation",
    categoryId: "cat-electrical",
    providerId: "u-provider-2",
    price: 499,
    duration: 45,
    image: "/images/electrical.jpg",
    areas: ["Dhanmondi", "Mohammadpur", "Lalmatia", "Banani", "Gulshan"],
    status: "ACTIVE",
    description:
      "New ceiling fan, statement pendant or a row of downlights — mounted level, wired safely and tested with you watching.",
    highlights: [
      "Ceiling fan and light mounting",
      "Switch and socket replacement",
      "Load check after installation",
      "Old fixture removal included",
    ],
  },
  {
    id: "s-mcb",
    title: "Switchboard & MCB Replacement",
    categoryId: "cat-electrical",
    providerId: "u-provider-2",
    price: 1199,
    duration: 90,
    image: "/images/electrical.jpg",
    areas: ["Dhanmondi", "Mohammadpur", "Lalmatia"],
    status: "ACTIVE",
    description:
      "An ageing switchboard is more than an eyesore. We replace worn boards and breakers with certified components and label every circuit clearly.",
    highlights: [
      "Certified MCB and RCCB options",
      "Circuit labelling and load balance",
      "Neat concealed conduit finishing",
      "Safety certificate on request",
    ],
  },
  {
    id: "s-ac-jet",
    title: "AC Deep Jet Service",
    categoryId: "cat-ac",
    providerId: "u-provider-3",
    price: 1599,
    duration: 90,
    image: "/images/ac.jpg",
    areas: ["Gulshan", "Banani", "Baridhara", "Mohakhali", "Uttara"],
    status: "ACTIVE",
    description:
      "A proper high-pressure service for split and window ACs. We flush the indoor and outdoor coils, clear the drain line and verify cooling performance with gauges.",
    highlights: [
      "High-pressure coil and filter wash",
      "Drain line and blower cleaning",
      "Gas pressure and cooling check",
      "Outdoor unit bracket inspection",
    ],
  },
  {
    id: "s-ac-gas",
    title: "AC Gas Refill & Leak Test",
    categoryId: "cat-ac",
    providerId: "u-provider-3",
    price: 2999,
    duration: 120,
    image: "/images/ac.jpg",
    areas: ["Gulshan", "Banani", "Baridhara", "Mohakhali"],
    status: "ACTIVE",
    description:
      "Not cooling enough? We pressure-test the system, locate leaks, vacuum the line and refill refrigerant to the manufacturer's specification.",
    highlights: [
      "Nitrogen leak test and vacuum",
      "R32 / R410a refrigerant refill",
      "Flare and joint inspection",
      "Pressure readings shared with you",
    ],
  },
  {
    id: "s-washer",
    title: "Washing Machine Repair",
    categoryId: "cat-appliance",
    providerId: "u-provider-6",
    price: 999,
    duration: 90,
    image: "/images/appliance.jpg",
    areas: ["Mohammadpur", "Dhanmondi", "Lalmatia", "Mirpur"],
    status: "ACTIVE",
    description:
      "Drum not spinning, water not draining or an error code on the display? We diagnose front-load and top-load machines and carry common spares on the first visit.",
    highlights: [
      "Diagnosis for all major brands",
      "Drain pump and inlet valve repair",
      "Drum, belt and bearing check",
      "15-day repair warranty",
    ],
  },
  {
    id: "s-fridge",
    title: "Refrigerator Diagnostic & Repair",
    categoryId: "cat-appliance",
    providerId: "u-provider-6",
    price: 1199,
    duration: 90,
    image: "/images/appliance.jpg",
    areas: ["Mohammadpur", "Dhanmondi", "Lalmatia", "Mirpur", "Uttara"],
    status: "ACTIVE",
    description:
      "Weak cooling, frosting or a noisy compressor? Our technician checks gas pressure, thermostat and compressor health, then quotes any parts upfront.",
    highlights: [
      "Cooling and gas pressure test",
      "Thermostat, relay and fan check",
      "Compressor health assessment",
      "Upfront parts quotation",
    ],
  },
  {
    id: "s-room-paint",
    title: "Interior Room Painting",
    categoryId: "cat-painting",
    providerId: "u-provider-4",
    price: 2499,
    duration: 360,
    image: "/images/painting.jpg",
    areas: ["Bashundhara", "Gulshan", "Banani", "Mohammadpur"],
    status: "ACTIVE",
    description:
      "One room, freshly painted in a day. Includes surface patching, masking, two coats of premium emulsion and a full clean-up before we leave.",
    highlights: [
      "Putty touch-up and sanding",
      "Furniture covered and masked",
      "Two coats of premium emulsion",
      "Final clean-up included",
    ],
  },
  {
    id: "s-accent-wall",
    title: "Accent Wall & Texture Finish",
    categoryId: "cat-painting",
    providerId: "u-provider-4",
    price: 1899,
    duration: 240,
    image: "/images/painting.jpg",
    areas: ["Bashundhara", "Gulshan", "Banani"],
    status: "ACTIVE",
    description:
      "Give a room a focal point with a deep accent colour, lime wash or a soft textured finish. We bring swatches, help you choose and leave crisp edges.",
    highlights: [
      "Colour consultation and swatches",
      "Lime wash or textured options",
      "Crisp tape-finished edges",
      "Low-VOC premium paints",
    ],
  },
  {
    id: "s-shelf",
    title: "Custom Shelf & Cabinet Fitting",
    categoryId: "cat-carpentry",
    providerId: "u-provider-4",
    price: 1499,
    duration: 180,
    image: "/images/carpentry.jpg",
    areas: ["Bashundhara", "Gulshan", "Banani", "Mohammadpur"],
    status: "ACTIVE",
    description:
      "Floating shelves, a bathroom cabinet or a wardrobe organiser — measured, levelled and anchored properly for your wall type.",
    highlights: [
      "Site measurement before install",
      "Floating and bracket shelves",
      "Concealed fixings and edging",
      "Wall-type appropriate anchors",
    ],
  },
  {
    id: "s-door-repair",
    title: "Door, Lock & Furniture Repair",
    categoryId: "cat-carpentry",
    providerId: "u-provider-4",
    price: 799,
    duration: 90,
    image: "/images/carpentry.jpg",
    areas: ["Bashundhara", "Gulshan", "Banani", "Mohammadpur", "Dhanmondi"],
    status: "ACTIVE",
    description:
      "Sagging door, sticky lock or a chair that wobbles? We adjust hinges, align frames, fit new locks and tighten joints so furniture feels solid again.",
    highlights: [
      "Hinge and door alignment",
      "Lock and handle replacement",
      "Chair, table and cabinet fixes",
      "Hardware quoted separately",
    ],
  },
  {
    id: "s-pest-general",
    title: "General Pest Control",
    categoryId: "cat-pest",
    providerId: "u-provider-5",
    price: 1799,
    duration: 120,
    image: "/images/pest.jpg",
    areas: ["Uttara", "Gulshan", "Banani", "Dhanmondi", "Mohammadpur"],
    status: "ACTIVE",
    description:
      "A full-home treatment for cockroaches, ants, spiders and mosquitoes using low-odour, family-safe formulations. Includes a 30-day follow-up visit.",
    highlights: [
      "Crack, crevice and drain treatment",
      "Family and pet-safe formulation",
      "Low-odour, no-mess application",
      "Free follow-up within 30 days",
    ],
  },
  {
    id: "s-termite",
    title: "Termite Treatment",
    categoryId: "cat-pest",
    providerId: "u-provider-5",
    price: 3999,
    duration: 240,
    image: "/images/pest.jpg",
    areas: ["Uttara", "Gulshan", "Banani", "Dhanmondi"],
    status: "ACTIVE",
    description:
      "Targeted termite management for wooden furniture, skirting boards and door frames. We locate the colony, treat affected areas and seal entry points.",
    highlights: [
      "Inspection and colony mapping",
      "Drill-and-fill or gel treatment",
      "One-year service warranty",
      "Post-treatment advisory",
    ],
  },
  {
    id: "s-availcore-deep-clean",
    title: "AvailCore Signature Deep Cleaning",
    categoryId: "cat-cleaning",
    providerId: "u-availcore-provider",
    price: 3299,
    duration: 210,
    image: "/images/cleaning.jpg",
    areas: ["Dhanmondi", "Banani", "Gulshan", "Mohammadpur"],
    status: "ACTIVE",
    description:
      "The flagship AvailCore whole-home clean. A trained crew resets every room, sanitises bathrooms and degreases the kitchen with eco-safe supplies included.",
    highlights: [
      "All rooms, balconies and corridors",
      "Kitchen and bathroom deep sanitisation",
      "Eco-safe supplies and microfibre tools",
      "Team of 2-3 professionals with supervisor",
    ],
  },
  {
    id: "s-availcore-plumbing",
    title: "AvailCore Rapid Plumbing Fix",
    categoryId: "cat-plumbing",
    providerId: "u-availcore-provider",
    price: 799,
    duration: 60,
    image: "/images/plumbing.jpg",
    areas: ["Dhanmondi", "Banani", "Gulshan", "Mohammadpur", "Uttara"],
    status: "ACTIVE",
    description:
      "A fast, tidy visit for drips, blocked drains, leaking taps and faulty valves. We trace the issue, fix it and pressure-test the line before leaving.",
    highlights: [
      "Leak detection and pipe repair",
      "Tap, valve and connector replacement",
      "Drain clearing and pressure test",
      "30-day workmanship guarantee",
    ],
  },
  {
    id: "s-availcore-ac-care",
    title: "AvailCore AC Seasonal Tune-Up",
    categoryId: "cat-ac",
    providerId: "u-availcore-provider",
    price: 1499,
    duration: 90,
    image: "/images/ac.jpg",
    areas: ["Dhanmondi", "Banani", "Gulshan", "Mohakhali", "Uttara"],
    status: "ACTIVE",
    description:
      "A full seasonal service for split and window ACs. Coil wash, filter clean, drain flush and a refrigerant pressure check so your unit cools efficiently.",
    highlights: [
      "Coil, filter and blower cleaning",
      "Drain line flush",
      "Gas pressure and cooling check",
      "Outdoor bracket inspection",
    ],
  },
  {
    id: "s-availcore-electrical",
    title: "AvailCore Electrical Safety Check",
    categoryId: "cat-electrical",
    providerId: "u-availcore-provider",
    price: 999,
    duration: 75,
    image: "/images/electrical.jpg",
    areas: ["Dhanmondi", "Banani", "Gulshan", "Mohammadpur"],
    status: "ACTIVE",
    description:
      "A preventive electrical health check for your home. We test sockets, switchboards, earthing and tripping breakers, then fix minor faults on the spot.",
    highlights: [
      "Socket and switchboard inspection",
      "Circuit and earthing tests",
      "Minor fault repair included",
      "Written safety summary",
    ],
  },
];

const services: Service[] = serviceSeeds.map((service, index) => ({
  ...service,
  slug: slug(service.title),
  createdAt: daysAgo(120 - index * 4),
  updatedAt: daysAgo(20 - (index % 10)),
}));

function userName(id: string) {
  return users.find((u) => u.id === id)?.name ?? "Unknown";
}

type BookingInput = {
  id: string;
  ref: string;
  customerId: string;
  serviceId: string;
  scheduledAt: string;
  status: BookingStatus;
  createdAt: string;
  address?: string;
  notes?: string;
  rejectionNote?: string;
  amount?: number;
  paymentId?: string;
  paymentStatus?: PaymentStatus;
  refundState?: RefundState;
};

const defaultAddress: Record<string, string> = {
  "u-customer": "House 12, Road 5, Dhanmondi, Dhaka 1205",
  "u-customer-2": "Flat 4B, Road 11, Banani, Dhaka 1213",
  "u-customer-3": "House 27, Road 7, Sector 4, Uttara, Dhaka 1230",
  "u-customer-4": "Apartment 6A, Road 51, Gulshan 2, Dhaka 1212",
  "u-customer-5": "House 9, Block C, Tajmahal Road, Mohammadpur, Dhaka 1207",
  "u-availcore-customer": "Flat 3A, House 12, Road 5, Banani, Dhaka 1213",
};

const bookings: Booking[] = [];
const payments: Payment[] = [];

function addBooking(input: BookingInput) {
  const service = services.find((s) => s.id === input.serviceId);
  if (!service) throw new Error(`Unknown service in seed: ${input.serviceId}`);
  const customer = users.find((u) => u.id === input.customerId);
  const provider = users.find((u) => u.id === service.providerId);
  const created = new Date(input.createdAt);
  const add = (hours: number) => new Date(created.getTime() + hours * 3600000).toISOString();

  const timeline: TimelineEvent[] = [
    { status: "CREATED", label: "Booking requested", at: input.createdAt },
  ];

  if (["ACCEPTED", "PAID", "COMPLETED", "CANCELLED"].includes(input.status) || (input.status === "CANCELLED" && input.paymentStatus === "PAID")) {
    timeline.push({
      status: "ACCEPTED",
      label: `Accepted by ${provider?.businessName ?? provider?.name ?? service.providerId}`,
      at: add(2),
    });
  }
  if (["PAID", "COMPLETED"].includes(input.status) || (input.status === "CANCELLED" && input.paymentStatus === "PAID")) {
    timeline.push({ status: "PAID", label: "Payment confirmed by Stripe", at: add(3) });
  }
  if (input.status === "REJECTED") {
    timeline.push({
      status: "REJECTED",
      label: "Request declined by provider",
      at: add(1),
      note: input.rejectionNote,
    });
  }
  if (input.status === "CANCELLED") {
    const paid = input.paymentStatus === "PAID";
    timeline.push({
      status: "CANCELLED",
      label: "Booking cancelled by customer",
      at: add(paid ? 48 : 5),
      note: paid
        ? input.refundState === "REFUNDED"
          ? "Refund processed by AvailCore"
          : "Refund request raised — the team will process it within 5–7 working days"
        : "No payment was captured",
    });
  }
  if (input.status === "COMPLETED") {
    timeline.push({
      status: "COMPLETED",
      label: "Service completed",
      at: input.scheduledAt,
    });
  }

  const booking: Booking = {
    id: input.id,
    ref: input.ref,
    customerId: input.customerId,
    providerId: service.providerId,
    serviceId: service.id,
    categoryId: service.categoryId,
    serviceTitle: service.title,
    serviceImage: service.image,
    providerName: provider?.businessName ?? provider?.name ?? "Provider",
    customerName: customer?.name ?? "Customer",
    customerPhone: customer?.phone ?? "",
    scheduledAt: input.scheduledAt,
    duration: service.duration,
    address: input.address ?? defaultAddress[input.customerId] ?? "Dhaka",
    notes: input.notes ?? "",
    amount: input.amount ?? service.price,
    status: input.status,
    rejectionNote: input.rejectionNote,
    createdAt: input.createdAt,
    updatedAt: timeline[timeline.length - 1]?.at ?? input.createdAt,
    timeline,
  };
  bookings.push(booking);

  const paymentStatus: PaymentStatus =
    input.paymentStatus ?? (input.status === "PAID" || input.status === "COMPLETED" ? "PAID" : "PENDING");
  const paid = paymentStatus === "PAID" || paymentStatus === "REFUNDED";
  const pIndex = payments.length + 1;
  const refundState: RefundState = input.refundState ?? "NONE";
  const payment: Payment = {
    id: input.paymentId ?? `p-${booking.id}`,
    ref: `PAY-${9100 + pIndex}`,
    bookingId: booking.id,
    customerId: booking.customerId,
    providerId: booking.providerId,
    amount: booking.amount,
    status: paymentStatus,
    method: paid ? "Visa •••• 4242" : paymentStatus === "FAILED" ? "Visa •••• 0002" : "—",
    stripeRef: paid ? `pi_3Q${String(7000 + pIndex)}AvailCore${String(100 + pIndex)}` : "",
    paidAt: paid ? timeline.find((t) => t.status === "PAID")?.at ?? input.createdAt : undefined,
    refundState,
    refundRequestedAt: refundState === "REQUESTED" ? add(48) : undefined,
    refundedAt: refundState === "REFUNDED" ? add(72) : undefined,
    createdAt: input.createdAt,
    updatedAt: timeline[timeline.length - 1]?.at ?? input.createdAt,
  };
  payments.push(payment);
}

// Demo customer's bookings
addBooking({
  id: "b-01",
  ref: "AC-2401",
  customerId: "u-customer",
  serviceId: "s-ac-jet",
  scheduledAt: at(1, 10),
  status: "PAID",
  createdAt: at(-2, 14, 20),
  notes: "Two split units — living room and master bedroom. Please call before arriving.",
});
addBooking({
  id: "b-02",
  ref: "AC-2402",
  customerId: "u-customer",
  serviceId: "s-kitchen-clean",
  scheduledAt: at(3, 11),
  status: "PENDING",
  createdAt: hoursAgo(3),
  notes: "Kitchen has a chimney and a greasy backsplash.",
});
addBooking({
  id: "b-03",
  ref: "AC-2403",
  customerId: "u-customer",
  serviceId: "s-leak-repair",
  scheduledAt: at(-6, 15),
  status: "COMPLETED",
  createdAt: daysAgo(9),
});
addBooking({
  id: "b-04",
  ref: "AC-2404",
  customerId: "u-customer",
  serviceId: "s-fan-light",
  scheduledAt: at(-14, 11),
  status: "COMPLETED",
  createdAt: daysAgo(17, 18, 10),
});
addBooking({
  id: "b-05",
  ref: "AC-2405",
  customerId: "u-customer",
  serviceId: "s-room-paint",
  scheduledAt: at(5, 9),
  status: "ACCEPTED",
  createdAt: at(-1, 12),
  notes: "Guest bedroom, soft grey-blue shade. Paint supplied by provider.",
});
addBooking({
  id: "b-06",
  ref: "AC-2406",
  customerId: "u-customer",
  serviceId: "s-pest-general",
  scheduledAt: at(-2, 14),
  status: "CANCELLED",
  createdAt: daysAgo(5, 9, 30),
  paymentStatus: "FAILED",
});

// Fixwell Home Services (demo provider)
addBooking({
  id: "b-07",
  ref: "AC-2407",
  customerId: "u-customer-2",
  serviceId: "s-deep-clean",
  scheduledAt: at(2, 9),
  status: "PENDING",
  createdAt: hoursAgo(1),
  notes: "Please bring a step ladder for the ceiling fans.",
});
addBooking({
  id: "b-08",
  ref: "AC-2408",
  customerId: "u-customer-3",
  serviceId: "s-leak-repair",
  scheduledAt: at(1, 15, 30),
  status: "PENDING",
  createdAt: hoursAgo(4),
  notes: "Kitchen sink drain is slow and there is a drip under the cabinet.",
});
addBooking({
  id: "b-09",
  ref: "AC-2409",
  customerId: "u-customer-4",
  serviceId: "s-deep-clean",
  scheduledAt: at(1, 14),
  status: "PAID",
  createdAt: at(-4, 11),
  notes: "3-bedroom flat. Two balconies need mopping too.",
});
addBooking({
  id: "b-10",
  ref: "AC-2410",
  customerId: "u-customer-5",
  serviceId: "s-deep-clean",
  scheduledAt: at(-10, 9),
  status: "COMPLETED",
  createdAt: daysAgo(13),
});
addBooking({
  id: "b-11",
  ref: "AC-2411",
  customerId: "u-customer-2",
  serviceId: "s-kitchen-clean",
  scheduledAt: at(-20, 11),
  status: "COMPLETED",
  createdAt: daysAgo(23),
});

// BrightSpark Electricals
addBooking({
  id: "b-12",
  ref: "AC-2412",
  customerId: "u-customer-3",
  serviceId: "s-wiring",
  scheduledAt: at(-3, 10),
  status: "COMPLETED",
  createdAt: daysAgo(6, 16),
});
addBooking({
  id: "b-13",
  ref: "AC-2413",
  customerId: "u-customer-4",
  serviceId: "s-fan-light",
  scheduledAt: at(2, 10),
  status: "PAID",
  createdAt: at(-1, 10),
});

// FinishLine Home Studio
addBooking({
  id: "b-14",
  ref: "AC-2414",
  customerId: "u-customer-2",
  serviceId: "s-room-paint",
  scheduledAt: at(4, 10),
  status: "ACCEPTED",
  createdAt: at(-2, 9),
  notes: "Children's room — low-odour paint preferred.",
});
addBooking({
  id: "b-19",
  ref: "AC-2419",
  customerId: "u-customer-2",
  serviceId: "s-accent-wall",
  scheduledAt: at(8, 10),
  status: "REJECTED",
  createdAt: at(-1, 11),
  rejectionNote: "The wall needs a primer coat first. Please rebook after a site visit.",
  paymentStatus: "FAILED",
});
addBooking({
  id: "b-21",
  ref: "AC-2421",
  customerId: "u-customer-3",
  serviceId: "s-shelf",
  scheduledAt: at(4, 13),
  status: "CANCELLED",
  createdAt: daysAgo(6, 13),
  paymentStatus: "PAID",
  refundState: "REQUESTED",
  notes: "Two floating shelves in the study.",
});

// Alam Appliance Care
addBooking({
  id: "b-15",
  ref: "AC-2415",
  customerId: "u-customer-4",
  serviceId: "s-washer",
  scheduledAt: at(-5, 12),
  status: "COMPLETED",
  createdAt: daysAgo(8),
});
addBooking({
  id: "b-16",
  ref: "AC-2416",
  customerId: "u-customer-5",
  serviceId: "s-fridge",
  scheduledAt: at(-8, 15),
  status: "COMPLETED",
  createdAt: daysAgo(11),
});

// CoolAir Pro
addBooking({
  id: "b-18",
  ref: "AC-2418",
  customerId: "u-customer-5",
  serviceId: "s-ac-gas",
  scheduledAt: at(-12, 10),
  status: "COMPLETED",
  createdAt: daysAgo(15),
});

// PestAway Dhaka
addBooking({
  id: "b-17",
  ref: "AC-2417",
  customerId: "u-customer-3",
  serviceId: "s-pest-general",
  scheduledAt: at(6, 14),
  status: "ACCEPTED",
  createdAt: at(-2, 13),
  notes: "Mostly ants in the kitchen and balcony.",
});
addBooking({
  id: "b-20",
  ref: "AC-2420",
  customerId: "u-customer-4",
  serviceId: "s-termite",
  scheduledAt: at(7, 10),
  status: "PAID",
  createdAt: at(-3, 9),
});

// AvailCore seeded customer's bookings on the seeded provider's services
addBooking({
  id: "b-availcore-1",
  ref: "AC-2435",
  customerId: "u-availcore-customer",
  serviceId: "s-availcore-deep-clean",
  scheduledAt: at(2, 10),
  status: "PENDING",
  createdAt: hoursAgo(2),
  notes: "Three-bedroom flat. Please bring a ladder for the ceiling fans.",
});
addBooking({
  id: "b-availcore-2",
  ref: "AC-2436",
  customerId: "u-availcore-customer",
  serviceId: "s-availcore-plumbing",
  scheduledAt: at(4, 15),
  status: "ACCEPTED",
  createdAt: at(-1, 12),
  notes: "Kitchen sink drains slowly and the balcony tap drips.",
});
addBooking({
  id: "b-availcore-3",
  ref: "AC-2437",
  customerId: "u-availcore-customer",
  serviceId: "s-availcore-ac-care",
  scheduledAt: at(-10, 11),
  status: "COMPLETED",
  createdAt: daysAgo(14),
});
addBooking({
  id: "b-availcore-4",
  ref: "AC-2438",
  customerId: "u-availcore-customer",
  serviceId: "s-availcore-electrical",
  scheduledAt: at(5, 9),
  status: "PAID",
  createdAt: at(-2, 10),
  notes: "Check the bedroom circuit that trips when the AC starts.",
});

// Historical completed jobs for charts and earnings
const history: Array<{ serviceId: string; customerId: string; months: number }> = [
  { serviceId: "s-deep-clean", customerId: "u-customer-2", months: 5 },
  { serviceId: "s-ac-jet", customerId: "u-customer-4", months: 5 },
  { serviceId: "s-wiring", customerId: "u-customer", months: 4 },
  { serviceId: "s-room-paint", customerId: "u-customer-3", months: 4 },
  { serviceId: "s-washer", customerId: "u-customer-5", months: 3 },
  { serviceId: "s-pest-general", customerId: "u-customer", months: 3 },
  { serviceId: "s-leak-repair", customerId: "u-customer-4", months: 2 },
  { serviceId: "s-fan-light", customerId: "u-customer-2", months: 2 },
  { serviceId: "s-ac-gas", customerId: "u-customer-3", months: 1 },
  { serviceId: "s-kitchen-clean", customerId: "u-customer-5", months: 1 },
  { serviceId: "s-fridge", customerId: "u-customer", months: 4 },
  { serviceId: "s-door-repair", customerId: "u-customer-2", months: 3 },
];

history.forEach((item, index) => {
  addBooking({
    id: `b-h${index + 1}`,
    ref: `AC-${2422 + index}`,
    customerId: item.customerId,
    serviceId: item.serviceId,
    scheduledAt: monthBack(item.months, 14 + (index % 6), 10 + (index % 4)),
    status: "COMPLETED",
    createdAt: monthBack(item.months, 3 + (index % 4), 9),
  });
});


function createSeedDb(): DbState {
  return {
    version: DB_VERSION,
    seededAt: new Date().toISOString(),
    users: structuredClone(users),
    categories: structuredClone(categories),
    services: structuredClone(services),
    bookings: structuredClone(bookings),
    payments: structuredClone(payments),
    otps: {},
    totpPending: {},
  };
}

async function main() {
  const db = createSeedDb();
  const hashCache = new Map<string, string>();
  const hashFor = async (password: string) => {
    let hash = hashCache.get(password);
    if (!hash) {
      hash = await bcrypt.hash(password, 10);
      hashCache.set(password, hash);
    }
    return hash;
  };

  // Clear in dependency order (safe to run repeatedly).
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.service.deleteMany();
  await prisma.category.deleteMany();
  await prisma.otp.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.verification.deleteMany();
  await prisma.user.deleteMany();

  for (const user of db.users) {
    const createdAt = new Date(user.createdAt);
    await prisma.user.create({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        image: user.image || null,
        phone: user.phone,
        address: user.address,
        role: user.role === "ADMIN" ? "admin" : "user",
        banned: user.isBlocked,
        banReason: user.isBlocked ? "Blocked by AvailCore admin" : null,
        appRole: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
        totpSecret: user.totpSecret ?? null,
        businessName: user.businessName ?? null,
        bio: user.bio ?? null,
        rating: user.rating ?? null,
        jobsDone: user.jobsDone ?? 0,
        since: user.since ?? null,
        readOnly: Boolean(user.readOnly),
        isDemo: Boolean(user.isDemo),
        createdAt,
        updatedAt: createdAt,
        accounts: {
          create: {
            id: "acc-" + user.id,
            accountId: user.id,
            providerId: "credential",
            password: await hashFor(user.password ?? "Demo@1234"),
            createdAt,
            updatedAt: createdAt,
          },
        },
      },
    });
  }

  const seededAt = new Date(db.seededAt);

  await prisma.category.createMany({
    data: db.categories.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      tagline: category.tagline,
      description: category.description,
      isActive: true,
      createdAt: seededAt,
      updatedAt: seededAt,
    })),
  });

  await prisma.service.createMany({
    data: db.services.map((service) => ({
      id: service.id,
      title: service.title,
      slug: service.slug,
      description: service.description,
      price: service.price,
      duration: service.duration,
      image: service.image,
      areas: service.areas,
      highlights: service.highlights,
      status: service.status,
      providerId: service.providerId,
      categoryId: service.categoryId,
      createdAt: new Date(service.createdAt),
      updatedAt: new Date(service.updatedAt),
    })),
  });

  await prisma.booking.createMany({
    data: db.bookings.map((booking) => ({
      id: booking.id,
      ref: booking.ref,
      customerId: booking.customerId,
      providerId: booking.providerId,
      serviceId: booking.serviceId,
      categoryId: booking.categoryId,
      serviceTitle: booking.serviceTitle,
      serviceImage: booking.serviceImage,
      providerName: booking.providerName,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      scheduledAt: new Date(booking.scheduledAt),
      duration: booking.duration,
      address: booking.address,
      notes: booking.notes,
      amount: booking.amount,
      status: booking.status,
      rejectionNote: booking.rejectionNote ?? null,
      timeline: booking.timeline as unknown as Prisma.InputJsonValue,
      createdAt: new Date(booking.createdAt),
      updatedAt: new Date(booking.updatedAt),
    })),
  });

  await prisma.payment.createMany({
    data: db.payments.map((payment) => ({
      id: payment.id,
      ref: payment.ref,
      bookingId: payment.bookingId,
      customerId: payment.customerId,
      providerId: payment.providerId,
      transactionId: payment.stripeRef || null,
      amount: payment.amount,
      status: payment.status,
      paymentMethod: payment.method || "—",
      gateway: "STRIPE",
      paidAt: payment.paidAt ? new Date(payment.paidAt) : null,
      refundState: payment.refundState,
      refundRequestedAt: payment.refundRequestedAt ? new Date(payment.refundRequestedAt) : null,
      refundedAt: payment.refundedAt ? new Date(payment.refundedAt) : null,
      createdAt: new Date(payment.createdAt),
      updatedAt: new Date(payment.updatedAt),
    })),
  });

  const [users, categories, services, bookings, payments] = await Promise.all([
    prisma.user.count(),
    prisma.category.count(),
    prisma.service.count(),
    prisma.booking.count(),
    prisma.payment.count(),
  ]);

  console.log(
    "Seeded AvailCore: " + users + " users, " + categories + " categories, " + services + " services, " + bookings + " bookings, " + payments + " payments.",
  );
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
