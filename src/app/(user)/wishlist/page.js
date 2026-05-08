'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { formatPrice } from '@/utils/formatters';
import Spinner from '@/components/ui/Spinner';
import Button from '@/components/ui/Button';
import styles from './page.module.css';

export default function WishlistPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { addItem } = useCart();
  const { toast } = useToast();

  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/wishlist')
      .then((r) => r.json())
      .then((data) => setWishlist(data.wishlist || []))
      .finally(() => setLoading(false));
  }, [user]);

  const handleRemove = async (productId) => {
    await fetch('/api/wishlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    setWishlist((prev) => prev.filter((p) => p._id !== productId));
    toast.success('Removed from wishlist');
  };

  const handleAddToCart = (product) => {
    addItem(product);
    toast.success(`"${product.name}" added to cart`);
  };

  if (authLoading || loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}><Spinner size="lg" /></div>;
  }

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <h1 className={styles.title}>My Wishlist</h1>
        <p className={styles.subtitle}>{wishlist.length} saved item{wishlist.length !== 1 ? 's' : ''}</p>
      </div>

      {wishlist.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>❤️</span>
          <h2>Your wishlist is empty</h2>
          <p>Save items you love by clicking the heart icon on any product.</p>
          <Link href="/products">
            <Button>Explore Products</Button>
          </Link>
        </div>
      ) : (
        <div className={styles.grid}>
          {wishlist.map((product) => (
            <div key={product._id} className={styles.card}>
              <Link href={`/products/${product._id}`} className={styles.imageLink}>
                {product.images?.[0] ? (
                  <img src={product.images[0]} alt={product.name} className={styles.image} />
                ) : (
                  <div className={styles.imgPlaceholder}>📦</div>
                )}
              </Link>

              <div className={styles.info}>
                {product.category && (
                  <span className={styles.category}>{product.category.name}</span>
                )}
                <Link href={`/products/${product._id}`} className={styles.name}>
                  {product.name}
                </Link>
                <p className={styles.price}>{formatPrice(product.price)}</p>

                <div className={styles.actions}>
                  <Button
                    size="sm"
                    onClick={() => handleAddToCart(product)}
                    disabled={product.stock < 1}
                    fullWidth
                  >
                    {product.stock < 1 ? 'Out of Stock' : 'Add to Cart'}
                  </Button>
                  <button className={styles.removeBtn} onClick={() => handleRemove(product._id)}>
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
