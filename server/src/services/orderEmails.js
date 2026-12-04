import { escapeHtml as e, greetingName, mailConfigured, mailer } from './email.js';

const STORE = "Minahkin's Closet";
const money = (n) => `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const site = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
const options = (i) => [i.size && `Size ${i.size}`, i.color].filter(Boolean).join(', ');

function layout({ heading, intro, rows = [], order, button, link }) {
  const line = (a, b, bold) => `<tr><td style="padding:7px 0;font-size:14px;color:${bold ? '#17181C' : '#4A5651'};${bold ? 'font-weight:bold;border-top:1px solid #EBE3D8' : ''}">${a}</td><td align="right" style="padding:7px 0;font-size:14px;white-space:nowrap;${bold ? 'font-weight:bold;border-top:1px solid #EBE3D8' : ''}">${b}</td></tr>`;
  const items = order.items
    .map((i) => line(`${e(i.name)} × ${i.qty}${options(i) ? `<br><span style="font-size:12px;color:#6B746F">${e(options(i))}</span>` : ''}`, money(i.price * i.qty)))
    .join('');
  const delivery = order.deliveryFee > 0 ? money(order.deliveryFee) : 'To be confirmed';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#FAF7F2;font-family:Helvetica,Arial,sans-serif;color:#17181C">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F2"><tr><td align="center" style="padding:32px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:1px solid #EBE3D8;border-radius:20px;overflow:hidden">
<tr><td align="center" style="background:#0F5D4B;padding:26px 24px;font-family:Georgia,'Times New Roman',serif;font-size:24px;color:#FFFFFF">${e(STORE)}</td></tr>
<tr><td style="padding:28px 28px 8px"><h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:23px">${e(heading)}</h1>
<p style="margin:0;font-size:15px;line-height:1.65;color:#4A5651">${e(intro)}</p></td></tr>
<tr><td style="padding:16px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows.map(([a, b]) => line(e(a), e(b))).join('')}${items}${line('Delivery', delivery)}${line('Total', money(order.total), true)}
</table></td></tr>
<tr><td align="center" style="padding:24px 28px 30px"><a href="${e(link)}" style="display:inline-block;background:#0F5D4B;color:#FFFFFF;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 30px;border-radius:30px">${e(button)}</a></td></tr>
<tr><td align="center" style="background:#F3EEE6;padding:16px 24px;font-size:12px;color:#6B746F">Your style, our passion.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [heading, '', intro, '', ...rows.map(([a, b]) => `${a}: ${b}`), ...order.items.map((i) => `${i.name} x ${i.qty} ${options(i)}`.trim()), `Delivery: ${delivery}`, `Total: ${money(order.total)}`, '', `${button}: ${link}`].join('\n');
  return { html, text };
}

export function adminPaymentEmail(order) {
  const p = order.payment || {};
  return {
    subject: `Payment to verify: ${order.orderNumber} (${money(order.total)})`,
    ...layout({
      heading: 'A customer says they have paid',
      intro: `Please check your bank account for order ${order.orderNumber}, then mark it Paid or Failed.`,
      rows: [
        ['Customer', order.shipping.name],
        ['Phone', order.shipping.phone],
        ['Deliver to', [order.shipping.address, order.shipping.city, order.shipping.state].join(', ')],
        ['Sending account', p.senderName || 'Not given'],
        ['Reference', p.reference || 'Not given'],
      ],
      order,
      button: 'Review this payment',
      link: `${site()}/admin/orders/${order._id}`,
    }),
  };
}

export function customerResultEmail(order) {
  const paid = order.status === 'paid';
  const hello = `Hi ${greetingName(order.shipping.name)}, `;
  return {
    subject: paid ? `Payment confirmed for ${order.orderNumber}` : `We could not verify payment for ${order.orderNumber}`,
    ...layout({
      heading: paid ? 'Your payment is confirmed' : "We couldn't verify your payment",
      intro: paid
        ? hello + 'we received your payment and your order is being prepared.' + (order.deliveryFee > 0 ? '' : ' Our dispatch team will contact you with the delivery price.')
        : hello + (order.payment?.adminNote || "we couldn't find a matching transfer. Please contact us or place the order again."),
      rows: [['Order', order.orderNumber]],
      order,
      button: 'View your order',
      link: `${site()}/orders/${order._id}`,
    }),
  };
}

/** An email that fails to send is logged, and never undoes or blocks the order. */
async function deliver(recipients, message) {
  const to = [...new Set(recipients.filter(Boolean))];
  if (!mailConfigured() || !to.length) return;
  const results = await Promise.allSettled(to.map((address) => mailer().sendMail({ from: { name: STORE, address: process.env.SMTP_USER }, to: address, ...message })));
  for (const r of results) if (r.status === 'rejected') console.error('Order email failed:', r.reason?.message);
}

export const emailAdminsPaymentSubmitted = (order, admins) => deliver(admins, adminPaymentEmail(order));
export const emailCustomerPaymentResult = (order, address) => deliver([address], customerResultEmail(order));
