import Stripe from "stripe";

import { envVars } from "./env";

let client: Stripe | null = null;

/** True when real Stripe PaymentIntent checkout can be offered to the browser. */
export const isStripeConfigured = (): boolean =>
    Boolean(envVars.STRIPE_SECRET_KEY && envVars.STRIPE_PUBLISHABLE_KEY);

/** Lazily creates the Stripe SDK client. Returns null when Stripe is not configured. */
export function getStripe(): Stripe | null {
    if (!envVars.STRIPE_SECRET_KEY) return null;
    if (!client) {
        client = new Stripe(envVars.STRIPE_SECRET_KEY);
    }
    return client;
}
