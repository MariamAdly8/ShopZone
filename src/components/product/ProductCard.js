'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatPrice, formatRating } from '@/utils/formatters';
import Badge from '@/components/ui/Badge';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }) {
  const { addItem, isInCart } = useCart();
  const { user } = useAuth();
  const { toast } = useToast();

  const inCart = isInCart(product._id);
  const discount = product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock < 1) return;
    addItem(product);
    toast.success(`"${product.name}" added to cart`);
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { toast.info('Sign in to save items to your wishlist'); return; }
    try {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product._id }),
      });
      const data = await res.json();
      toast.success(data.action === 'added' ? 'Added to wishlist' : 'Removed from wishlist');
    } catch {
      toast.error('Failed to update wishlist');
    }
  };

  return (
    <Link href={`/products/${product._id}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        {product.images?.[0] ? (
          <img src={product.images[0]} alt={product.name} className={styles.image} loading="lazy" />
        ) : (
          <div className={styles.imagePlaceholder}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21 15 16 10 5 21"/>
            </svg>
          </div>
        )}

        <div className={styles.badges}>
          {discount > 0 && <Badge variant="error" size="sm">−{discount}%</Badge>}
          {product.isFeatured && <Badge variant="accent" size="sm">Featured</Badge>}
          {product.stock < 1 && <Badge variant="dark" size="sm">Out of stock</Badge>}
          {product.stock > 0 && product.stock <= 5 && (
            <Badge variant="warning" size="sm">Only {product.stock} left</Badge>
          )}
        </div>

        <button className={styles.wishlistBtn} onClick={handleWishlist} aria-label="Add to wishlist">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
      </div>

      <div className={styles.body}>
        {product.category && (
          <span className={styles.category}>{product.category.name}</span>
        )}

        <h3 className={styles.name}>{product.name}</h3>

        {product.rating?.count > 0 && (
          <div className={styles.rating}>
            <div className={styles.stars}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span
                  key={i}
                  className={`${styles.star} ${i < Math.round(product.rating.average) ? styles.starFilled : ''}`}
                >★</span>
              ))}
            </div>
            <span className={styles.ratingText}>
              {formatRating(product.rating.average)} ({product.rating.count})
            </span>
          </div>
        )}

        <div className={styles.footer}>
          <div className={styles.prices}>
            <span className={styles.price}>{formatPrice(product.price)}</span>
            {discount > 0 && (
              <span className={styles.comparePrice}>{formatPrice(product.compareAtPrice)}</span>
            )}
          </div>

          <button
            className={`${styles.cartBtn} ${inCart ? styles.cartBtnActive : ''} ${product.stock < 1 ? styles.cartBtnDisabled : ''}`}
            onClick={handleAddToCart}
            disabled={product.stock < 1}
            aria-label="Add to cart"
          >
            {inCart ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
              </svg>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
}
