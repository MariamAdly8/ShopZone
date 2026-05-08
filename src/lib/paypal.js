const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_SECRET = process.env.PAYPAL_SECRET;
const PAYPAL_API_BASE = process.env.PAYPAL_MODE === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com';

async function generateAccessToken() {
  if (!PAYPAL_CLIENT_ID || PAYPAL_CLIENT_ID.startsWith('mock_')) {
    return 'mock_access_token';
  }

  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString('base64');
  
  const response = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    body: 'grant_type=client_credentials',
    headers: {
      Authorization: `Basic ${auth}`,
    },
  });

  const data = await response.json();
  return data.access_token;
}

export async function createPayPalOrder(amount, currency = 'USD', orderId = 'new_order') {
  if (!PAYPAL_CLIENT_ID || PAYPAL_CLIENT_ID.startsWith('mock_')) {
    console.log(`[PAYPAL MOCK] Creating order for $${amount} ${currency}`);
    const mockId = `mock_paypal_${Date.now()}`;
    return {
      payPalOrderId: mockId,
      approvalLink: `https://sandbox.paypal.com/checkoutnow?token=${mockId}`, // الوهمي
    };
  }

  const accessToken = await generateAccessToken();

  const response = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: orderId,
          amount: {
            currency_code: currency.toUpperCase(),
            value: Number(amount).toFixed(2), 
          },
        },
      ],
    }),
  });

  const data = await response.json();
    const approvalLink = data.links?.find((link) => link.rel === 'approve')?.href;

  return {
    payPalOrderId: data.id,
    approvalLink: approvalLink || null,
  };
}
export async function capturePayPalOrder(orderId) {
  if (orderId.startsWith('mock_paypal_')) {
    return { status: 'COMPLETED', id: orderId };
  }

  const accessToken = await generateAccessToken();
  
  const response = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${orderId}/capture`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.json();
}