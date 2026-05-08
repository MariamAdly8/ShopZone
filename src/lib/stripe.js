let stripeInstance = null;

export function getStripe() {
  if (!stripeInstance) {
    const Stripe = require('stripe');
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2024-06-20',
    });
  }
  return stripeInstance;
}

export async function createPaymentIntent(amount, currency = 'usd', metadata = {}) {
  if (process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_placeholder')) {
    console.log(`[STRIPE MOCK] Creating payment intent for $${(amount / 100).toFixed(2)}`);
    return {
      clientSecret: `pi_mock_${Date.now()}_secret_mock`,
      paymentIntentId: `pi_mock_${Date.now()}`,
    };
  }

  const stripe = getStripe();
  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amount * 100), // convert dollars to cents
    currency,
    metadata,
  });

  return {
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
  };
}

export async function retrievePaymentIntent(paymentIntentId) {
  if (paymentIntentId.startsWith('pi_mock_')) {
    return { status: 'succeeded', id: paymentIntentId };
  }

  const stripe = getStripe();
  return stripe.paymentIntents.retrieve(paymentIntentId);
}
