let transporter = null;

async function getTransporter() {
  if (transporter) return transporter;

  const nodemailer = await import('nodemailer');

  transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

  return transporter;
}

const FROM = process.env.EMAIL_FROM || 'noreply@shopzone.com';
const APP_NAME = process.env.APP_NAME || 'ShopZone';

export async function sendWelcomeEmail(user) {
  const t = await getTransporter();
  await t.sendMail({
    from: `"${APP_NAME}" <${FROM}>`,
    to: user.email,
    subject: `Welcome to ${APP_NAME}!`,
    html: `
      <h2>Welcome, ${user.name}!</h2>
      <p>Thanks for joining ${APP_NAME}. Start exploring our curated collection.</p>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/products" 
         style="background:#c4622d;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">
        Start Shopping
      </a>
    `,
    text: `Welcome to ${APP_NAME}, ${user.name}! Visit ${process.env.NEXT_PUBLIC_APP_URL}/products to start shopping.`,
  });
}

export async function sendOrderConfirmationEmail(user, order) {
  const t = await getTransporter();
  await t.sendMail({
    from: `"${APP_NAME}" <${FROM}>`,
    to: user.email,
    subject: `Order Confirmed — #${String(order._id).slice(-8).toUpperCase()}`,
    html: `
      <h2>Your order is confirmed!</h2>
      <p>Hi ${user.name}, we've received your order and it's being processed.</p>
      <p><strong>Order ID:</strong> #${String(order._id).slice(-8).toUpperCase()}</p>
      <p><strong>Total:</strong> $${order.total.toFixed(2)}</p>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/orders/${order._id}"
         style="background:#c4622d;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">
        Track Order
      </a>
    `,
    text: `Order confirmed! Order ID: #${String(order._id).slice(-8).toUpperCase()}, Total: $${order.total.toFixed(2)}`,
  });
}

export async function sendOrderStatusEmail(user, order) {
  const t = await getTransporter();
  await t.sendMail({
    from: `"${APP_NAME}" <${FROM}>`,
    to: user.email,
    subject: `Order Status Updated — #${String(order._id).slice(-8).toUpperCase()}`,
    html: `
      <h2>Order Status Update</h2>
      <p>Hi ${user.name}, your order status has changed to: <strong>${order.status.toUpperCase()}</strong></p>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/orders/${order._id}"
         style="background:#c4622d;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">
        View Order
      </a>
    `,
    text: `Your order #${String(order._id).slice(-8).toUpperCase()} is now: ${order.status}`,
  });
}

export async function sendPasswordResetEmail(user, resetToken) {
  const t = await getTransporter();
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${resetToken}`;
  await t.sendMail({
    from: `"${APP_NAME}" <${FROM}>`,
    to: user.email,
    subject: 'Reset Your Password',
    html: `
      <h2>Password Reset Request</h2>
      <p>Hi ${user.name}, click the link below to reset your password. This link expires in 1 hour.</p>
      <a href="${resetUrl}" style="background:#c4622d;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">
        Reset Password
      </a>
      <p style="margin-top:16px;color:#999;font-size:12px;">If you didn't request this, ignore this email.</p>
    `,
    text: `Reset your password: ${resetUrl}`,
  });
}
export async function sendVerificationEmail(user) {
  const t = await getTransporter();
  const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/verify?token=${user._id}`;
  
  await t.sendMail({
    from: `"${APP_NAME}" <${FROM}>`,
    to: user.email,
    subject: `Verify Your Email — ${APP_NAME}`,
    html: `
      <h2>Welcome to ${APP_NAME}, ${user.name}! 🎉</h2>
      <p>Please verify your email address to get full access to your account.</p>
      <a href="${verifyUrl}"
         style="background:#c4622d;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;margin-top:10px;">
        Verify Email
      </a>
      <p style="margin-top:20px;color:#999;font-size:12px;">If you didn't create this account, ignore this email.</p>
    `,
    text: `Verify your email by visiting: ${verifyUrl}`,
  });
}