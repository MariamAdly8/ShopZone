'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatPrice, formatDate, formatRating } from '@/utils/formatters';
import ProductReviews from '@/components/product/ProductReviews';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';
import styles from './page.module.css';

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { addItem, isInCart } = useCart();
  const { user } = useAuth();
  const { toast } = useToast();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/products/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) { router.push('/products'); return; }
        setProduct(data.product);
        setReviews(data.reviews || []);
      })
      .catch(() => router.push('/products'))
      .finally(() => setLoading(false));
  }, [id, router]);

  if (loading) {
    return (
      <div className={styles.loadingPage}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (!product) return null;

  const inCart = isInCart(product._id);
  const discount = product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100) : 0;

  const handleAddToCart = () => {
    setAddingToCart(true);
    addItem(product, quantity);
    toast.success(`${quantity}× "${product.name}" added to cart`);
    setTimeout(() => setAddingToCart(false), 600);
  };

  const handleWishlist = async () => {
    if (!user) { toast.info('Sign in to save items'); return; }
    setWishlistLoading(true);
    try {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product._id }),
      });
      const data = await res.json();
      toast.success(data.action === 'added' ? 'Added to wishlist' : 'Removed from wishlist');
    } finally {
      setWishlistLoading(false);
    }
  };

  return (
    <div className={`container ${styles.page}`}>
      {/* Breadcrumb */}
      <nav className={styles.breadcrumb}>
        <a href="/products">Products</a>
        {product.category && <><span>/</span><a href={`/products?category=${product.category._id}`}>{product.category.name}</a></>}
        <span>/</span>
        <span>{product.name}</span>
      </nav>

      <div className={styles.main}>
        {/* Image gallery */}
        <div className={styles.gallery}>
          <div className={styles.mainImage}>
            {product.images?.[selectedImage] ? (
              <img src={product.images[selectedImage]} alt={product.name} className={styles.mainImg} />
            ) : (
              <div className={styles.imgPlaceholder}>
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                  <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
                </svg>
              </div>
            )}
            {discount > 0 && (
              <div className={styles.discountBadge}>−{discount}%</div>
            )}
          </div>

          {product.images?.length > 1 && (
            <div className={styles.thumbs}>
              {product.images.map((img, i) => (
                <button
                  key={i}
                  className={`${styles.thumb} ${i === selectedImage ? styles.thumbActive : ''}`}
                  onClick={() => setSelectedImage(i)}
                >
                  <img src={img} alt={`${product.name} ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product info */}
        <div className={styles.info}>
          {product.category && (
            <span className={styles.category}>{product.category.name}</span>
          )}

          <h1 className={styles.name}>{product.name}</h1>

          {/* Rating */}
          {product.rating?.count > 0 && (
            <div className={styles.rating}>
              <div className={styles.stars}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className={`${styles.star} ${i < Math.round(product.rating.average) ? styles.starFilled : ''}`}>★</span>
                ))}
              </div>
              <span className={styles.ratingText}>{formatRating(product.rating.average)} ({product.rating.count} reviews)</span>
            </div>
          )}

          {/* Price */}
          <div className={styles.priceRow}>
            <span className={styles.price}>{formatPrice(product.price)}</span>
            {discount > 0 && (
              <span className={styles.comparePrice}>{formatPrice(product.compareAtPrice)}</span>
            )}
          </div>

          {/* Stock */}
          <div className={styles.stock}>
            {product.stock > 10 ? (
              <Badge variant="success">In Stock</Badge>
            ) : product.stock > 0 ? (
              <Badge variant="warning">Only {product.stock} left</Badge>
            ) : (
              <Badge variant="dark">Out of Stock</Badge>
            )}
          </div>

          {/* Short description */}
          {product.shortDescription && (
            <p className={styles.shortDesc}>{product.shortDescription}</p>
          )}

          {/* Quantity + Add to cart */}
          {product.stock > 0 && (
            <div className={styles.purchase}>
              <div className={styles.qtyRow}>
                <label className={styles.qtyLabel}>Qty</label>
                <div className={styles.qtyControl}>
                  <button className={styles.qtyBtn} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button>
                  <span className={styles.qty}>{quantity}</span>
                  <button
                    className={styles.qtyBtn}
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    disabled={quantity >= product.stock}
                  >+</button>
                </div>
              </div>

              <div className={styles.purchaseBtns}>
                <Button
                  fullWidth
                  size="lg"
                  onClick={handleAddToCart}
                  loading={addingToCart}
                  variant={inCart ? 'secondary' : 'primary'}
                >
                  {inCart ? '✓ Added to Cart' : 'Add to Cart'}
                </Button>
                <Button
                  fullWidth
                  size="lg"
                  variant="outline"
                  loading={wishlistLoading}
                  onClick={handleWishlist}
                >
                  ♡ Save to Wishlist
                </Button>
              </div>
            </div>
          )}

          {/* Attributes */}
          {product.attributes?.length > 0 && (
            <div className={styles.attributes}>
              {product.attributes.map((attr) => (
                <div key={attr.name} className={styles.attribute}>
                  <span className={styles.attrName}>{attr.name}</span>
                  <span className={styles.attrValue}>{attr.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Seller info */}
          {product.seller && (
            <div className={styles.seller}>
              Sold by <strong>{product.seller.name}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <section className={styles.descSection}>
        <h2 className={styles.descTitle}>Product Description</h2>
        <div className={styles.descBody}>
          {product.description.split('\n').map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <ProductReviews
        productId={product._id}
        reviews={reviews}
        rating={product.rating}
      />
    </div>
  );
}
