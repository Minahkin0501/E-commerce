import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api';
import { Loading, ProductCard, ProductImage } from '../components/ui.jsx';
import { BackToTop, GateLink, Reveal } from '../components/Gate.jsx';
import { CATEGORIES, CONTACT } from '../utils';

const Icon = ({ d }) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p) => <path key={p} d={p} />)}
  </svg>
);


const contactCards = [
  {
    key: 'email', title: 'Email us', tone: 'sage', cta: 'Send a message',
    value: CONTACT.email, placeholder: '[Contact email]', href: CONTACT.email && `mailto:${CONTACT.email}`,
    icon: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 8l8 6 8-6" /></>,
  },
  {
    key: 'phone', title: 'Call or WhatsApp', tone: 'sand', cta: 'Call us now',
    value: CONTACT.phone, placeholder: '[Phone number]', href: CONTACT.phone && `tel:${CONTACT.phone}`,
    icon: <path d="M5 4h3.5l1.7 4.2-2.1 1.4a11 11 0 0 0 5.3 5.3l1.4-2.1L19 14.500V18a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  },
  {
    key: 'instagram', title: 'Follow on Instagram', tone: 'blush', cta: 'See our latest looks',
    value: CONTACT.instagram && `@${CONTACT.instagram}`, placeholder: '[@handle]', href: CONTACT.instagram && `https://instagram.com/${CONTACT.instagram}`,
    icon: <><rect x="3.500" y="3.500" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.200" cy="6.800" r=".8" fill="currentColor" /></>,
  },
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const { hash } = useLocation();

  useEffect(() => {
    api.get('/products?limit=4&sort=newest').then((d) => setProducts(d.items)).catch(() => {}).finally(() => setLoadingProducts(false));
  }, []);

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  return (
    <div style={{ paddingTop: 32 }}>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">New season arrivals</span>
          <h1 className="display">Dressed for the days you remember.</h1>
          <p style={{ fontSize: 18, maxWidth: 470, color: '#4A5651', lineHeight: 1.6 }}>
            Pieces chosen to fit your style and your budget. Pay by bank transfer, and we'll confirm your order as soon as
            your payment is verified.
          </p>
          <div className="row" style={{ marginTop: 6 }}>
            <GateLink className="btn btn-primary btn-lg" to="/shop">Shop new arrivals</GateLink>
            <a className="btn btn-outline btn-lg" href="#how">How payment works</a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <img className="ph big" src="/hero/woman.jpg" alt="" style={{ objectFit: 'cover', objectPosition: 'center 25%' }} />
          <img className="ph" src="/hero/man.jpg" alt="" style={{ objectFit: 'cover', objectPosition: 'center 30%' }} />
          <img className="ph" src="/categories/clothing.jpg" alt="" style={{ objectFit: 'cover', objectPosition: 'center 70%' }} />
        </div>
      </section>

      <section className="trust" aria-label="Why shop with us">
        <div>
          <span className="ti"><Icon d={['M3 10l9-6 9 6M5 10v8M19 10v8M9 10v8M15 10v8M3 20h18']} /></span>
          <div><div className="bold">Pay by bank transfer</div><div className="muted small">Simple and secure, no card needed</div></div>
        </div>
        <div>
          <span className="ti"><Icon d={['M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z', 'M9 12l2 2 4-4']} /></span>
          <div><div className="bold">Every payment verified</div><div className="muted small">We check each one personally</div></div>
        </div>
        <div>
          <span className="ti"><Icon d={['M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6', 'M10 19a2 2 0 0 0 4 0']} /></span>
          <div><div className="bold">Instant order updates</div><div className="muted small">Notified when your payment is confirmed</div></div>
        </div>
      </section>

      <section className="sec" id="about" style={{ paddingTop: 64 }}>
        <div className="row" style={{ gap: 48, alignItems: 'center', flexWrap: 'wrap' }}>
          <img className="ph" src="/sections/closet.jpg" alt="A tidy walk-in closet with hanging clothes and shelves" style={{ flex: '1 1 320px', minWidth: 0, maxWidth: 460, aspectRatio: '4/5', objectFit: 'cover' }} />
          <div className="stack" style={{ flex: '1 1 380px', gap: 18 }}>
            <span className="eyebrow">About us</span>
            <h2 className="display" style={{ fontSize: 'clamp(30px, 7.5vw, 44px)' }}>Clothing you'll reach for again and again.</h2>
            <p className="muted" style={{ fontSize: 17, lineHeight: 1.65 }}>
              Minahkin's Closet is an online and offline boutique selling dresses, tops, bottoms and accessories. Our mission is simple: to help you look good, feel confident, and express your unique style everyday. Your style, our passion.
            </p>
            <div className="about-cta"><GateLink className="btn btn-dark btn-lg" to="/shop">Browse the collection</GateLink></div>
          </div>
        </div>
      </section>

      <section className="sec" id="categories">
        <div className="sec-h"><h2>Shop by category</h2></div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>
          {CATEGORIES.map((c) => (
            <GateLink key={c} to={`/shop?category=${c}`} className="cat" style={{ backgroundImage: `url(/categories/${c.toLowerCase()}.jpg)` }}>
              <span style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 28 }}>{c}</span>
              <span className="go">Shop now →</span>
            </GateLink>
          ))}
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 8 }}>
        <div className="sec-h">
          <h2>New arrivals</h2>
          <GateLink className="bold" to="/shop" style={{ color: 'var(--accent)' }}>View all</GateLink>
        </div>
        <div className="grid">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
        {loadingProducts && <Loading />}
        {!loadingProducts && products.length === 0 && <p className="muted">Products will appear here once they've been added.</p>}
      </section>

      <section className="feature">
        <img className="ph arch" src="/sections/dress-red.jpg" alt="Red satin and lace dress on a gold mannequin" style={{ flex: '0 0 200px', width: 200, aspectRatio: '3/4', objectFit: 'cover' }} />
        <div className="stack" style={{ flex: '1 1 360px', gap: 18, alignItems: 'flex-start' }}>
          <span className="eyebrow">Featured collection</span>
          <h2 className="display" style={{ fontSize: 'clamp(30px, 7.5vw, 42px)' }}>Beyond Basic</h2>
          <p className="muted" style={{ fontSize: 16, maxWidth: 460 }}>
            Redefining everyday style with timeless pieces, effortless elegance, and a touch of individuality.
          </p>
          <GateLink className="btn btn-dark btn-lg" to="/shop">Explore the collection</GateLink>
        </div>
        <img className="ph arch" src="/sections/dress-black.jpg" alt="Woman in a black and champagne tulle dress" style={{ flex: '0 0 150px', width: 150, aspectRatio: '3/5', objectFit: 'cover', objectPosition: 'center 30%' }} />
      </section>

      <section className="sec" id="how" style={{ paddingTop: 64 }}>
        <div className="band">
          <h2>Simple, human checkout</h2>
          <p className="muted" style={{ margin: '8px 0 28px' }}>No card needed. Pay by bank transfer and we confirm it personally.</p>
          <Reveal className="steps4 flow">
            <div className="stack stepc" style={{ gap: 10, '--i': 0 }}><span className="num" style={{ '--i': 0 }}>1</span><h3>Place your order</h3><p className="muted">Pick your pieces and add your delivery details.</p></div>
            <div className="stack stepc" style={{ gap: 10, '--i': 1 }}><span className="num" style={{ '--i': 1 }}>2</span><h3>Transfer the amount</h3><p className="muted">We show you our bank details. Use your order number as the reference.</p></div>
            <div className="stack stepc" style={{ gap: 10, '--i': 2 }}><span className="num" style={{ '--i': 2 }}>3</span><h3>Tap "I have paid"</h3><p className="muted">Then we check the transfer ourselves.</p></div>
            <div className="stack stepc" style={{ gap: 10, '--i': 3 }}><span className="num done" style={{ '--i': 3 }}>✓</span><h3>We confirm and ship</h3><p className="muted">You get a notification either way.</p></div>
          </Reveal>
        </div>
      </section>

      <Reveal as="section" className="sec" style={{ paddingTop: 8 }}>
        <div className="band cta-band" style={{ background: 'var(--accent)', color: '#fff', textAlign: 'center' }}>
          <h2 className="display" style={{ fontSize: 'clamp(30px, 8vw, 46px)' }}>Ready to find your next favourite piece?</h2>
          <p style={{ margin: '14px auto 26px', maxWidth: 520, color: '#D6EBE3', fontSize: 17 }}>
            Create a free account, order in a few taps and pay by bank transfer. We confirm every payment personally.
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <GateLink className="btn btn-lg pulse" to="/shop" style={{ background: '#fff', color: 'var(--accent)' }}>Start shopping</GateLink>
            <Link className="btn btn-lg" to="/login" style={{ border: '1.5px solid #fff', color: '#fff' }}>Create an account</Link>
          </div>
        </div>
      </Reveal>

      <Reveal as="section" className="sec" id="contact" style={{ paddingTop: 8 }}>
        <div className="sec-h"><h2>Get in touch</h2></div>
        <div className="grid g3">
          {contactCards.map((c, i) => (
            <Reveal
              key={c.key}
              as={c.href ? 'a' : 'div'}
              href={c.href || undefined}
              target={c.key === 'instagram' && c.href ? '_blank' : undefined}
              rel={c.key === 'instagram' && c.href ? 'noreferrer' : undefined}
              className={`cc cc-${c.tone}`}
              delay={i * 150}
            >
              <span className="cc-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c.icon}</svg>
              </span>
              <div>
                <h3>{c.title}</h3>
                <p className="cc-val">{c.value || c.placeholder}</p>
              </div>
              <span className="cc-cta">{c.cta} <span aria-hidden="true">→</span></span>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <BackToTop />
    </div>
  );
}
