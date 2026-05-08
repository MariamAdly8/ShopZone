import Link from 'next/link';
import styles from './Footer.module.css';

const LINKS = {
  Shop: [
    { label: 'All Products', href: '/products' },
    { label: 'New Arrivals', href: '/products?sort=createdAt_desc' },
    { label: 'Best Rated', href: '/products?sort=rating_desc' },
  ],
  Account: [
    { label: 'Sign In', href: '/login' },
    { label: 'Register', href: '/register' },
    { label: 'My Orders', href: '/orders' },
    { label: 'Wishlist', href: '/wishlist' },
  ],
  Sell: [
    { label: 'Become a Seller', href: '/register' },
    { label: 'Seller Dashboard', href: '/seller/dashboard' },
  ],
};

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <div className={styles.logo}>
            <span className={styles.logoMark}>S</span>
            <span className={styles.logoText}>ShopZone</span>
          </div>
          <p className={styles.tagline}>
            Curated products, seamless shopping. Everything you need, delivered with care.
          </p>
        </div>

        {Object.entries(LINKS).map(([section, links]) => (
          <div key={section} className={styles.col}>
            <h4 className={styles.colTitle}>{section}</h4>
            <ul className={styles.colLinks}>
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={styles.colLink}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className={styles.bottom}>
        <p className={styles.copy}>© {year} ShopZone. All rights reserved.</p>
        <div className={styles.legal}>
          <a href="#" className={styles.legalLink}>Privacy Policy</a>
          <a href="#" className={styles.legalLink}>Terms of Service</a>
          <a href="#" className={styles.legalLink}>Cookie Policy</a>
        </div>
      </div>
    </footer>
  );
}