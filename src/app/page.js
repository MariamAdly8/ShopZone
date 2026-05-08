'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ProductGrid from '@/components/product/ProductGrid';
import styles from './page.module.css';

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/products?featured=true&limit=8').then((r) => r.json()),
      fetch('/api/categories').then((r) => r.json()),
    ]).then(([prodData, catData]) => {
      setFeatured(prodData.products || []);
      setCategories(catData.categories || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <p className={styles.heroEyebrow}>New Season Collection</p>
          <h1 className={styles.heroTitle}>
            Discover Products<br />
            <em className={styles.heroAccent}>Worth Keeping</em>
          </h1>
          <p className={styles.heroSubtitle}>
            Thoughtfully curated items from independent sellers worldwide.
            Quality that lasts, prices that make sense.
          </p>
          <div className={styles.heroCtas}>
            <Link href="/products" className={styles.heroPrimary}>Shop Now</Link>
          </div>
        </div>
      </section>

      {/* ── Categories ── */}
      {categories.length > 0 && (
        <section className={`${styles.section} container`}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Shop by Category</h2>
            <Link href="/products" className={styles.seeAll}>See all →</Link>
          </div>
          <div className={styles.catGrid}>
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat._id}
                href={`/products?category=${cat._id}`}
                className={styles.catCard}
              >
                <div className={styles.catIcon}>
                  {cat.name.charAt(0)}
                </div>
                <span className={styles.catName}>{cat.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

     
      <section className={`${styles.trust} container`}>
        {[
          { icon: '🚚', title: 'Free Shipping', desc: 'On orders over $100' },
          { icon: '↩️', title: '30-Day Returns', desc: 'Hassle-free return policy' },
          { icon: '🔒', title: 'Secure Payments', desc: 'SSL encrypted checkout' },
          { icon: '💬', title: '24/7 Support', desc: 'We reply within 2 hours' },
        ].map((t) => (
          <div key={t.title} className={styles.trustItem}>
            <span className={styles.trustIcon}>{t.icon}</span>
            <div>
              <h4 className={styles.trustTitle}>{t.title}</h4>
              <p className={styles.trustDesc}>{t.desc}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
