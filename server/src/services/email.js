import nodemailer from 'nodemailer';

const STORE = "Minahkin's Closet";

export const mailConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

let transport;
export function mailer() {
  const port = Number(process.env.SMTP_PORT || 465);
  transport ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    // never leave a customer waiting on a slow mail server
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    // Google shows app passwords with spaces; they aren't part of the password
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS.replace(/\s/g, '') },
  });
  return transport;
}

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** First name only, and nothing that could pass for a link: the name is typed by whoever signs up. */
export function greetingName(name) {
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  return /^[\p{L}\p{M}'’-]{1,30}$/u.test(first) ? first : 'there';
}

export function verificationEmail({ name, link, site }) {
  const who = greetingName(name);
  const url = escapeHtml(link);
  const perk = (title, text) => `
    <tr>
      <td width="34" valign="top" style="padding:0 0 14px">
        <div style="width:24px;height:24px;border-radius:12px;background:#E2F1EC;color:#0F5D4B;font-size:14px;font-weight:bold;line-height:24px;text-align:center">&#10003;</div>
      </td>
      <td style="padding:0 0 14px;font-size:14px;line-height:1.5;color:#4A5651"><strong style="color:#17181C">${title}</strong><br>${text}</td>
    </tr>`;

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Verify your email</title></head>
<body style="margin:0;padding:0;background:#FAF7F2;font-family:Helvetica,Arial,sans-serif;color:#17181C">
<div style="display:none;max-height:0;overflow:hidden">Welcome! Confirm your email to start shopping.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F2">
  <tr><td align="center" style="padding:32px 14px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:1px solid #EBE3D8;border-radius:20px;overflow:hidden">
      <tr><td align="center" style="background:#0F5D4B;padding:34px 24px">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:28px;color:#FFFFFF">${escapeHtml(STORE)}</div>
        <div style="margin-top:8px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#BFE3D8">Dressed for the days you remember</div>
      </td></tr>
      <tr><td style="padding:32px 28px 8px">
        <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px">Welcome, ${escapeHtml(who)}!</h1>
        <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#4A5651">Thank you for joining ${escapeHtml(STORE)}. We're so happy to have you.</p>
        <p style="margin:0;font-size:15px;line-height:1.65;color:#4A5651">Please verify your account to enjoy the best of the platform.</p>
      </td></tr>
      <tr><td align="center" style="padding:22px 28px 26px">
        <a href="${url}" style="display:inline-block;background:#0F5D4B;color:#FFFFFF;text-decoration:none;font-weight:bold;font-size:15px;padding:15px 34px;border-radius:30px">Verify my account</a>
      </td></tr>
      <tr><td style="padding:0 28px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #EBE3D8">
          <tr><td colspan="2" style="padding:20px 0 14px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#0F5D4B;font-weight:bold">Once you're verified</td></tr>
          ${perk('Place orders', 'Check out your favourite pieces in a few taps.')}
          ${perk('Follow your payments', 'Get notified when your payment is confirmed.')}
          ${perk('Keep your order history', 'See every order and its status in one place.')}
        </table>
      </td></tr>
      <tr><td style="padding:8px 28px 28px">
        <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:#6B746F">Button not working? Copy this link into your browser:</p>
        <p style="margin:0;font-size:12px;line-height:1.6;word-break:break-all"><a href="${url}" style="color:#0F5D4B">${url}</a></p>
      </td></tr>
      <tr><td align="center" style="background:#F3EEE6;padding:18px 24px;font-size:12px;line-height:1.6;color:#6B746F">
        If you didn't create this account, you can safely ignore this email.<br>
        <a href="${escapeHtml(site)}" style="color:#0F5D4B;font-weight:bold;text-decoration:none">Visit ${escapeHtml(STORE)}</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = `Welcome, ${who}!

Thank you for joining ${STORE}. Please verify your account to enjoy the best of the platform:

${link}

If you didn't create this account, you can safely ignore this email.`;

  return { subject: `Welcome to ${STORE}: please verify your account`, html, text };
}

export async function sendVerificationEmail({ to, name, link, site }) {
  await mailer().sendMail({ from: { name: STORE, address: process.env.SMTP_USER }, to, ...verificationEmail({ name, link, site }) });
}
