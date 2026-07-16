// Transactional email. Uses SMTP (nodemailer) when configured; otherwise logs
// the message so dev/staging still shows what would have been sent. Email
// failures are swallowed — they must never break the user's request.

import { env } from "@/lib/env";
import { brand } from "@/lib/brand";

export type Mail = { to: string; subject: string; html: string; text?: string };

// Lazily create a single transporter (only when SMTP is configured).
let transporterPromise: Promise<import("nodemailer").Transporter> | null = null;

async function getTransporter(): Promise<import("nodemailer").Transporter | null> {
  if (!env.smtp) return null;
  if (!transporterPromise) {
    transporterPromise = import("nodemailer").then((nm) =>
      nm.createTransport({
        host: env.smtp!.host,
        port: env.smtp!.port,
        secure: env.smtp!.port === 465,
        auth: env.smtp!.user ? { user: env.smtp!.user, pass: env.smtp!.pass } : undefined,
      }),
    );
  }
  return transporterPromise;
}

function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function sendMail(mail: Mail): Promise<{ sent: boolean }> {
  try {
    const transporter = await getTransporter();
    if (!transporter) {
      console.log(
        `[email:skipped] to=${mail.to} subject="${mail.subject}" — SMTP not configured (set SMTP_HOST to enable).`,
      );
      return { sent: false };
    }
    await transporter.sendMail({
      from: env.smtp!.from,
      to: mail.to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text ?? htmlToText(mail.html),
    });
    return { sent: true };
  } catch (err) {
    console.error("[email:error]", err);
    return { sent: false };
  }
}

// ── Templates ───────────────────────────────────────────────────────────────

function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#F1ECE3;padding:24px;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#2A1E18">
    <div style="max-width:560px;margin:0 auto;background:#F8F7F3;border:1px solid #e6ddcf;border-radius:18px;overflow:hidden">
      <div style="background:#2A1E18;padding:20px 28px;color:#F8F7F3;font-size:18px;font-weight:600;letter-spacing:.5px">
        BREW<span style="color:#C8A36A">from</span>HOME
      </div>
      <div style="padding:28px">
        <h1 style="margin:0 0 14px;font-size:20px">${title}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:16px 28px;border-top:1px solid #e6ddcf;font-size:12px;color:#8a7d72">
        ${brand.name} · This is an automated message.
      </div>
    </div>
  </body></html>`;
}

const peso = (n: number) => `${brand.currency}${n.toFixed(2)}`;

export type OrderEmailItem = { label: string; quantity: number; lineTotal: number };

export async function sendOrderConfirmation(input: {
  to: string;
  orderNumber: string;
  customerName: string;
  items: OrderEmailItem[];
  subtotal: number;
  discount: number;
  total: number;
  type: string;
  tableNumber: string | null;
}): Promise<void> {
  const rows = input.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${i.quantity}× ${i.label}</td><td style="padding:6px 0;text-align:right">${peso(i.lineTotal)}</td></tr>`,
    )
    .join("");
  const discountRow =
    input.discount > 0
      ? `<tr><td style="padding:4px 0;color:#7a6a5d">Loyalty discount</td><td style="padding:4px 0;text-align:right;color:#7a6a5d">−${peso(input.discount)}</td></tr>`
      : "";
  const fulfillment = input.tableNumber
    ? `Dine-in · Table ${input.tableNumber}`
    : input.type === "DINE_IN"
      ? "Dine-in"
      : "Pickup";
  const body = `
    <p>Hi ${input.customerName}, thanks for your order! We've got it and will start brewing shortly.</p>
    <p style="margin:12px 0"><strong>Order ${input.orderNumber}</strong><br/><span style="color:#7a6a5d">${fulfillment}</span></p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
      <tr><td style="padding-top:10px;border-top:1px solid #e6ddcf">Subtotal</td><td style="padding-top:10px;border-top:1px solid #e6ddcf;text-align:right">${peso(input.subtotal)}</td></tr>
      ${discountRow}
      <tr><td style="padding-top:6px;font-weight:600">Total</td><td style="padding-top:6px;text-align:right;font-weight:600">${peso(input.total)}</td></tr>
    </table>
    <p style="margin-top:18px"><a href="${env.appUrl}/order/${input.orderNumber}" style="color:#7A4A2B">Track your order →</a></p>`;
  await sendMail({
    to: input.to,
    subject: `Your ${brand.name} order ${input.orderNumber}`,
    html: layout("Order confirmed", body),
  });
}

export async function sendReservationConfirmation(input: {
  to: string;
  reference: string;
  customerName: string;
  dateLabel: string;
  partySize: number;
}): Promise<void> {
  const body = `
    <p>Hi ${input.customerName}, your reservation request is in. We'll confirm it shortly.</p>
    <p style="margin:12px 0"><strong>Reference ${input.reference}</strong><br/>
      <span style="color:#7a6a5d">${input.dateLabel} · party of ${input.partySize}</span></p>
    <p style="margin-top:18px"><a href="${env.appUrl}/reserve/${input.reference}" style="color:#7A4A2B">View your reservation →</a></p>`;
  await sendMail({
    to: input.to,
    subject: `Your ${brand.name} reservation ${input.reference}`,
    html: layout("Reservation received", body),
  });
}

export async function sendPasswordReset(input: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<void> {
  const body = `
    <p>Hi ${input.name}, we received a request to reset your password.</p>
    <p style="margin:16px 0"><a href="${input.resetUrl}" style="display:inline-block;background:#2A1E18;color:#F8F7F3;text-decoration:none;padding:11px 22px;border-radius:999px">Reset password</a></p>
    <p style="color:#7a6a5d;font-size:13px">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>`;
  await sendMail({
    to: input.to,
    subject: `Reset your ${brand.name} password`,
    html: layout("Reset your password", body),
  });
}
