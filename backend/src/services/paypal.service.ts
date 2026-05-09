import axios from 'axios';

const PAYPAL_API = process.env.PAYPAL_MODE === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com';

async function getAccessToken(): Promise<string> {
  const { data } = await axios.post(
    `${PAYPAL_API}/v1/oauth2/token`,
    'grant_type=client_credentials',
    {
      auth: {
        username: process.env.PAYPAL_CLIENT_ID || 'placeholder',
        password: process.env.PAYPAL_CLIENT_SECRET || 'placeholder',
      },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }
  );
  return data.access_token;
}

export async function createPayPalOrder(amount: number, currency = 'USD') {
  try {
    const token = await getAccessToken();
    const { data } = await axios.post(
      `${PAYPAL_API}/v2/checkout/orders`,
      {
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: currency,
              value: amount.toFixed(2),
            },
          },
        ],
        application_context: {
          return_url: `${process.env.CLIENT_URL}/checkout/paypal-success`,
          cancel_url: `${process.env.CLIENT_URL}/checkout`,
          brand_name: 'ShopHub',
          user_action: 'PAY_NOW',
        },
      },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );
    return data;
  } catch (err: any) {
    // In dev without real credentials, return mock
    if (process.env.NODE_ENV === 'development') {
      return {
        id: `PAYPAL_MOCK_${Date.now()}`,
        status: 'CREATED',
        links: [{ rel: 'approve', href: '#mock-paypal-approval' }],
      };
    }
    throw err;
  }
}

export async function capturePayPalOrder(paypalOrderId: string) {
  try {
    const token = await getAccessToken();
    const { data } = await axios.post(
      `${PAYPAL_API}/v2/checkout/orders/${paypalOrderId}/capture`,
      {},
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );
    return data;
  } catch (err: any) {
    if (process.env.NODE_ENV === 'development') {
      return { id: paypalOrderId, status: 'COMPLETED' };
    }
    throw err;
  }
}
