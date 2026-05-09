import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: EmailOptions) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`\n[EMAIL] ─────────────────────────`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`─────────────────────────────────\n`);
    return;
  }
  await transporter.sendMail({ from: process.env.EMAIL_FROM, to, subject, html });
}

function baseTemplate(content: string) {
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;background:#fff">
      <div style="background:#4f46e5;padding:24px 32px">
        <h1 style="color:#fff;margin:0;font-size:22px;font-weight:600">ShopHub</h1>
      </div>
      <div style="padding:32px">
        ${content}
      </div>
      <div style="padding:24px 32px;background:#f9fafb;text-align:center">
        <p style="color:#9ca3af;font-size:13px;margin:0">© ${new Date().getFullYear()} ShopHub. All rights reserved.</p>
      </div>
    </div>
  `;
}

export function emailVerificationTemplate(name: string, verifyUrl: string) {
  return baseTemplate(`
    <h2 style="color:#111827;margin:0 0 8px">Confirm your email, ${name} 👋</h2>
    <p style="color:#6b7280;line-height:1.6">Thanks for signing up! Click the button below to verify your email address. This link expires in 24 hours.</p>
    <div style="text-align:center;margin:32px 0">
      <a href="${verifyUrl}" style="background:#4f46e5;color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;display:inline-block">
        Verify Email
      </a>
    </div>
    <p style="color:#9ca3af;font-size:13px">Or copy this link: <a href="${verifyUrl}" style="color:#4f46e5">${verifyUrl}</a></p>
  `);
}

export function passwordResetTemplate(name: string, resetUrl: string) {
  return baseTemplate(`
    <h2 style="color:#111827;margin:0 0 8px">Reset your password</h2>
    <p style="color:#6b7280;line-height:1.6">Hi ${name}, we received a request to reset your password. Click below to choose a new one. This link expires in 1 hour.</p>
    <div style="text-align:center;margin:32px 0">
      <a href="${resetUrl}" style="background:#4f46e5;color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;display:inline-block">
        Reset Password
      </a>
    </div>
    <p style="color:#9ca3af;font-size:13px">If you didn't request this, ignore this email.</p>
  `);
}

export function orderConfirmationTemplate(
  orderNumber: string,
  items: { name: string; quantity: number; price: number }[],
  total: number
) {
  const rows = items.map((i) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;color:#374151">${i.name}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;text-align:center;color:#6b7280">×${i.quantity}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;text-align:right;font-weight:600;color:#111827">$${(i.price * i.quantity).toFixed(2)}</td>
    </tr>`).join('');

  return baseTemplate(`
    <h2 style="color:#111827;margin:0 0 4px">Order Confirmed! 🎉</h2>
    <p style="color:#6b7280;margin:0 0 24px">Your order <strong style="color:#4f46e5">${orderNumber}</strong> has been placed successfully.</p>
    <table style="width:100%;border-collapse:collapse">
      <thead>
        <tr style="background:#f9fafb">
          <th style="padding:10px;text-align:left;font-size:13px;color:#6b7280;font-weight:500">Item</th>
          <th style="padding:10px;text-align:center;font-size:13px;color:#6b7280;font-weight:500">Qty</th>
          <th style="padding:10px;text-align:right;font-size:13px;color:#6b7280;font-weight:500">Price</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div style="text-align:right;margin-top:16px;font-size:18px;font-weight:700;color:#111827">
      Total: $${total.toFixed(2)}
    </div>
    <p style="color:#6b7280;font-size:14px;margin-top:24px;line-height:1.6">
      You'll receive updates as your order progresses. Track it anytime in your account.
    </p>
  `);
}

export function orderStatusTemplate(orderNumber: string, status: string, customerName: string) {
  const messages: Record<string, string> = {
    confirmed: 'Your order has been confirmed and is being prepared.',
    processing: 'Your order is being processed and packed.',
    shipped: 'Great news! Your order is on its way.',
    delivered: 'Your order has been delivered. Enjoy!',
    cancelled: 'Your order has been cancelled.',
  };

  return baseTemplate(`
    <h2 style="color:#111827;margin:0 0 4px">Order Update</h2>
    <p style="color:#6b7280;margin:0 0 16px">Hi ${customerName},</p>
    <p style="color:#6b7280;margin:0 0 24px">
      Your order <strong style="color:#4f46e5">${orderNumber}</strong> status is now 
      <strong style="color:#111827;text-transform:capitalize">${status}</strong>.
    </p>
    <p style="color:#6b7280;line-height:1.6">${messages[status] || 'Your order has been updated.'}</p>
  `);
}
