import nodemailer from "nodemailer";

// ── Transport ────────────────────────────────────────────────────────────────
// Gmail with an App Password (EMAIL_USER / EMAIL_APP_PASSWORD).
// Timeouts make sure a slow mail server can never hang a request for long.
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
});

// ── Brand ────────────────────────────────────────────────────────────────────
const BRAND = "Yuna";
const PRIMARY = "#D6618A";
const INK = "#3B2430";
const MUTED = "#8A7480";
const PAGE_BG = "#FDF2F6";
const CARD_BG = "#FFFFFF";
const SOFT_BG = "#FBEAF1";
const BORDER = "#F3D9E4";

const clientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/+$/, "");

const trackLink = (orderId) => `${clientUrl()}/track?order=${encodeURIComponent(orderId)}`;

// Same short number the customer sees in the site's notifications, e.g. #3F2A9C1B
const orderNo = (id = "") => `#${String(id).slice(0, 8).toUpperCase()}`;

// Customer names, product names and contact messages are user-supplied: never put them in HTML raw.
const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const money = (n) => `ETB ${Number(n || 0).toLocaleString("en-US")}`;

// ── Shared layout ────────────────────────────────────────────────────────────
const layout = ({ preheader, heading, body }) => `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px 12px;background:${PAGE_BG};font-family:Arial,Helvetica,sans-serif;color:${INK};">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
  <div style="max-width:560px;margin:0 auto;background:${CARD_BG};border:1px solid ${BORDER};border-radius:18px;overflow:hidden;">
    <div style="padding:26px 32px;border-bottom:3px solid ${PRIMARY};">
      <div style="font-size:26px;font-weight:700;letter-spacing:-0.5px;color:${PRIMARY};">${BRAND}</div>
    </div>
    <div style="padding:30px 32px;">
      <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:${INK};">${heading}</h1>
      ${body}
    </div>
    <div style="padding:18px 32px;background:${SOFT_BG};text-align:center;font-size:12px;color:${MUTED};">
      ${BRAND} · Addis Ababa<br/>
      Questions? Reply to this email${process.env.EMAIL_USER ? ` or write to ${esc(process.env.EMAIL_USER)}` : ""}.
    </div>
  </div>
</body>
</html>`;

const button = (href, label) =>
  `<p style="margin:26px 0 4px;text-align:center;">
     <a href="${esc(href)}" style="display:inline-block;background:${PRIMARY};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 30px;border-radius:999px;">${esc(label)}</a>
   </p>`;

// ── Sending ──────────────────────────────────────────────────────────────────
// Order and status emails are sent in the background: the customer's request
// is not held up waiting for Gmail, and a failed email never breaks an order.
const sendInBackground = (mail, label) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    console.log(`Email skipped (${label}): EMAIL_USER / EMAIL_APP_PASSWORD not set`);
    return;
  }
  transporter
    .sendMail(mail)
    .then(() => console.log(`Email sent (${label}) to ${mail.to}`))
    .catch((error) => console.error(`Email send failed (${label}):`, error.message));
};

// ── Order confirmation ───────────────────────────────────────────────────────
export const sendOrderConfirmationEmail = async (toEmail, customerName, order) => {
  try {
    const items = Array.isArray(order.items) ? order.items : [];
    const rows = items
      .map(
        (item) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid ${BORDER};font-size:14px;">${esc(item.name)}${
            [item.size && item.size !== "default" ? item.size : "", item.color].filter(Boolean).length
              ? ` <span style="color:${MUTED};">(${esc([item.size && item.size !== "default" ? item.size : "", item.color].filter(Boolean).join(", "))})</span>`
              : ""
          }</td>
          <td style="padding:10px 0;border-bottom:1px solid ${BORDER};font-size:14px;text-align:center;">×${esc(item.quantity)}</td>
          <td style="padding:10px 0;border-bottom:1px solid ${BORDER};font-size:14px;text-align:right;">${money(
            (item.price || 0) * (item.quantity || 0)
          )}</td>
        </tr>`
      )
      .join("");

    const paymentLine = order.payment
      ? "Paid ✓"
      : order.paymentMethod === "CBE Transfer"
      ? "Transfer received. We are checking it and will confirm shortly."
      : "Pay on delivery";

    const body = `
      <p style="margin:0 0 6px;font-size:15px;">Hi ${esc(customerName)},</p>
      <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:${MUTED};">
        Thank you for your order. We have it and we are getting it ready.
      </p>

      <div style="background:${SOFT_BG};border-radius:12px;padding:16px 20px;margin-bottom:22px;">
        <div style="font-size:12px;color:${MUTED};">Order number</div>
        <div style="font-size:18px;font-weight:700;color:${INK};">${esc(orderNo(order.id))}</div>
      </div>

      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr>
            <th style="text-align:left;font-size:12px;color:${MUTED};font-weight:600;padding-bottom:8px;">Item</th>
            <th style="text-align:center;font-size:12px;color:${MUTED};font-weight:600;padding-bottom:8px;">Qty</th>
            <th style="text-align:right;font-size:12px;color:${MUTED};font-weight:600;padding-bottom:8px;">Price</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      <table style="width:100%;margin-top:14px;">
        <tr>
          <td style="font-size:15px;font-weight:700;">Total</td>
          <td style="text-align:right;font-size:17px;font-weight:700;color:${PRIMARY};">${money(order.amount)}</td>
        </tr>
      </table>

      <p style="margin:20px 0 0;font-size:13px;color:${MUTED};">
        Payment: <strong style="color:${INK};">${esc(order.paymentMethod)}</strong>. ${esc(paymentLine)}
      </p>

      ${button(trackLink(order.id), "Track your order")}
    `;

    sendInBackground(
      {
        from: `"${BRAND}" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: `Order confirmed ${orderNo(order.id)}`,
        html: layout({
          preheader: `We received your order ${orderNo(order.id)}.`,
          heading: "Your order is confirmed",
          body,
        }),
      },
      "order confirmation"
    );
  } catch (error) {
    console.error("Order confirmation email failed:", error.message);
  }
};

// ── Status update ────────────────────────────────────────────────────────────
// Plain wording for each status the admin can set.
const STATUS_COPY = {
  "Order Placed": {
    subject: "Your order is confirmed",
    heading: "Your order is confirmed",
    note: "We have your order and will start getting it ready.",
  },
  Packing: {
    subject: "We are packing your order",
    heading: "We are packing your order",
    note: "Your items are being packed with care.",
  },
  Shipped: {
    subject: "Your order has shipped",
    heading: "Your order has shipped",
    note: "Your order is on its way to you.",
  },
  "Out for delivery": {
    subject: "Your order is out for delivery",
    heading: "Your order is out for delivery",
    note: "Our courier is on the way. Please keep your phone nearby.",
  },
  Delivered: {
    subject: "Your order was delivered",
    heading: "Your order was delivered",
    note: "We hope you love it. If you do, a review helps other shoppers a lot.",
  },
  Cancelled: {
    subject: "Your order was cancelled",
    heading: "Your order was cancelled",
    note: "If you did not ask for this, please contact us.",
  },
  "Payment Rejected": {
    subject: "We could not verify your payment",
    heading: "We could not verify your payment",
    note: "The bank transfer for this order could not be confirmed. Please contact us so we can sort it out.",
  },
};

export const sendStatusUpdateEmail = async (toEmail, customerName, orderId, status) => {
  try {
    const copy = STATUS_COPY[status] || {
      subject: `Order update: ${status}`,
      heading: "Your order was updated",
      note: `The status of your order is now "${status}".`,
    };

    const body = `
      <p style="margin:0 0 6px;font-size:15px;">Hi ${esc(customerName)},</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:${MUTED};">${esc(copy.note)}</p>

      <div style="background:${SOFT_BG};border-radius:12px;padding:18px 20px;text-align:center;">
        <div style="font-size:12px;color:${MUTED};">Order ${esc(orderNo(orderId))}</div>
        <div style="margin-top:4px;font-size:20px;font-weight:700;color:${PRIMARY};">${esc(status)}</div>
      </div>

      ${button(trackLink(orderId), "Track your order")}
    `;

    sendInBackground(
      {
        from: `"${BRAND}" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: `${copy.subject} ${orderNo(orderId)}`,
        html: layout({ preheader: copy.note, heading: copy.heading, body }),
      },
      `status ${status}`
    );
  } catch (error) {
    console.error("Status email failed:", error.message);
  }
};

// ── Contact form ─────────────────────────────────────────────────────────────
// Kept awaited and throwing, because the contact controller reports failure to the visitor.
export const sendContactEmail = async (senderName, senderEmail, message) => {
  try {
    await transporter.sendMail({
      from: `"${BRAND} Contact" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      replyTo: senderEmail,
      subject: `New message from ${String(senderName).replace(/[\r\n]+/g, " ")}`,
      html: layout({
        preheader: `New contact form message from ${senderName}`,
        heading: "New contact form message",
        body: `
          <div style="font-size:12px;color:${MUTED};">From</div>
          <p style="margin:2px 0 0;font-weight:700;">${esc(senderName)}</p>
          <p style="margin:2px 0 20px;font-size:13px;color:${MUTED};">${esc(senderEmail)}</p>
          <div style="font-size:12px;color:${MUTED};">Message</div>
          <div style="margin-top:6px;background:${SOFT_BG};border-radius:12px;padding:18px 20px;font-size:14px;line-height:1.7;white-space:pre-wrap;">${esc(message)}</div>
          <p style="margin:20px 0 0;font-size:12px;color:${MUTED};">Reply to this email to answer ${esc(senderName)} directly.</p>
        `,
      }),
    });

    // Auto-reply to the visitor
    await transporter.sendMail({
      from: `"${BRAND}" <${process.env.EMAIL_USER}>`,
      to: senderEmail,
      subject: `We got your message`,
      html: layout({
        preheader: "Thanks for reaching out. We will reply within 24 hours.",
        heading: "We got your message",
        body: `
          <p style="margin:0 0 6px;font-size:15px;">Hi ${esc(senderName)},</p>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:${MUTED};">
            Thanks for reaching out. We will reply within 24 hours.
          </p>
          <div style="font-size:12px;color:${MUTED};">Your message</div>
          <div style="margin-top:6px;background:${SOFT_BG};border-radius:12px;padding:18px 20px;font-size:14px;line-height:1.7;white-space:pre-wrap;">${esc(message)}</div>
        `,
      }),
    });

    console.log(`Contact email received from ${senderEmail}`);
  } catch (error) {
    console.error("Contact email failed:", error.message);
    throw error;
  }
};

// ── Password reset ───────────────────────────────────────────────────────────
// Sent in the background. The forgot-password page always answers the same way,
// so a failed email must never change the response.
export const sendPasswordResetEmail = (toEmail, customerName, resetUrl, minutes = 30) => {
  try {
    const body = `
      <p style="margin:0 0 6px;font-size:15px;">Hi ${esc(customerName)},</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:${MUTED};">
        We received a request to reset your password. Tap the button below to choose a new one.
        This link works for ${esc(minutes)} minutes and can be used once.
      </p>

      ${button(resetUrl, "Reset my password")}

      <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:${MUTED};">
        If you did not ask for this, you can safely ignore this email. Your password will not change.
      </p>
    `;

    sendInBackground(
      {
        from: `"${BRAND}" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: "Reset your password",
        html: layout({
          preheader: "Use this link to choose a new password.",
          heading: "Reset your password",
          body,
        }),
      },
      "password reset"
    );
  } catch (error) {
    console.error("Password reset email failed:", error.message);
  }
};

export const passwordResetLink = (token) =>
  `${clientUrl()}/reset-password?token=${encodeURIComponent(token)}`;