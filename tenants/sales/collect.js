// Sales are pushed: see guides/connect-data.md for Stripe, Shopify and your own database. A reading counts for a day.
import { Misfit } from "../../lib/reading.js";

export const fresh = 25 * 3600;
export function receive(reading) {
    if (!reading.months.length) throw new Misfit('"months" needs at least this month');
    return reading;
}
