import Stripe from "stripe";
// fetch-based HTTP client: works on Cloudflare Workers and Node
export const getStripe = () =>
  new Stripe(process.env.STRIPE_SECRET_KEY!, { httpClient: Stripe.createFetchHttpClient() });
