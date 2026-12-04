import { Link } from 'react-router-dom';
import { CONTACT } from '../utils';

const UPDATED = '4 December 2026';

const Contact = () => (
  <p>
    Email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or call <a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a>.
  </p>
);

function Page({ title, children, other }) {
  return (
    <article className="legal">
      <h1>{title}</h1>
      <p className="muted small">Last updated: {UPDATED}</p>
      {children}
      <h2>Contact us</h2>
      <Contact />
      <p><Link to={other.to}>{other.label}</Link></p>
    </article>
  );
}

export function Terms() {
  return (
    <Page title="Terms of Service" other={{ to: '/privacy', label: 'Read our Privacy Policy' }}>
      <p>These terms apply when you use Minahkin's Closet. By creating an account or placing an order, you agree to them.</p>
      <h2>Your account</h2>
      <p>Give accurate details and keep your password private. You need to verify your email address before you can place an order. We may suspend accounts used for fraud or abuse.</p>
      <h2>Products and prices</h2>
      <p>Prices are shown in naira (₦). We try to describe and photograph items accurately, but colours can look slightly different on different screens. Stock is limited.</p>
      <h2>Orders and payment</h2>
      <p>You pay by bank transfer to the account shown after you place your order. Tap "I have paid" only after sending the money. We check every payment manually, and your order is confirmed only once we have verified it.</p>
      <p>Items are held for you for a limited time (normally 24 hours). Unpaid orders are then cancelled automatically. You can also cancel an order yourself while it is still unpaid.</p>
      <h2>Delivery</h2>
      <p>Delivery rates vary with your location. Unless a delivery fee is shown on your order, our dispatch team will contact you with the actual delivery price, which is paid in addition to your items.</p>
      <h2>Returns, refunds and payment problems</h2>
      <p>If something is wrong with your order, or we could not verify a payment you made, contact us as soon as possible with your order number and proof of payment.</p>
      <h2>Changes</h2>
      <p>We may update these terms. The date above shows the latest version.</p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy Policy" other={{ to: '/terms', label: 'Read our Terms of Service' }}>
      <p>This page explains what information Minahkin's Closet collects and how it is used.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Your name, email address and, if you give it, your phone number.</li>
        <li>Delivery details you enter at checkout.</li>
        <li>Your orders, plus the sending account name and transaction reference you give when you pay.</li>
      </ul>
      <p>We never ask for your card details or bank password.</p>
      <h2>How we use it</h2>
      <p>To run your account, process and deliver orders, verify payments, contact you about delivery and send you account and order emails. We do not sell your information.</p>
      <h2>Services that help us</h2>
      <p>Sign-in is handled by Google Firebase. Our website is hosted on Vercel, our database on MongoDB Atlas and product photos on Cloudinary. Emails are sent through Google's mail service, and fonts are loaded from Google Fonts. Delivery details may be shared with the people delivering your order.</p>
      <h2>Stored on your device</h2>
      <p>Your browser keeps your shopping cart and your sign-in session so you don't lose them between visits.</p>
      <h2>Your choices</h2>
      <p>You can ask us to show, correct or delete your information. We may need to keep some order records.</p>
    </Page>
  );
}
