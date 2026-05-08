import { NextResponse } from 'next/server';
import { createPaymentIntent } from '@/lib/stripe';
import { createPayPalOrder } from '@/lib/paypal'; 
import { getAuthUser } from '@/lib/auth';

// POST /api/payment — create payment intent or order based on provider
export async function POST(request) {
  try {
    const { amount, currency, orderId, provider } = await request.json();
    const authUser = getAuthUser();

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Valid amount is required' }, { status: 400 });
    }

    if (provider === 'stripe') {
      const { clientSecret, paymentIntentId } = await createPaymentIntent(amount, currency || 'usd', {
        orderId: orderId || 'new_order',
        userId: authUser?.userId || 'guest',
      });
      return NextResponse.json({ clientSecret, paymentIntentId, provider: 'stripe' });
    }

    if (provider === 'paypal') {
      const formattedAmount = Number(amount).toFixed(2).toString();
      const { payPalOrderId, approvalLink } = await createPayPalOrder(formattedAmount, currency || 'USD', orderId);
      
      return NextResponse.json({ 
        payPalOrderId, 
        approvalLink,
        provider: 'paypal' 
      });
    }

    return NextResponse.json({ error: 'Invalid payment provider specified' }, { status: 400 });

  } catch (error) {
    console.error('Payment error:', error);
    return NextResponse.json({ error: 'Payment initialization failed' }, { status: 500 });
  }
}