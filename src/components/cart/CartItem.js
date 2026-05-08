'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/utils/formatters';
import styles from './CartItem.module.css';

export default function CartItem({ item }) {
  const { updateQuantity, removeItem } = useCart();

  return (
    <div className={styles.item}>
      <div className={styles.imageBox}>
        {item.image ? (
          <img src={item.image} alt={item.name} className={styles.image} />
        ) : (
          <div className={styles.imagePlaceholder}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
            </svg>
          </div>
        )}
      </div>

      <div className={styles.details}>
        <Link href={`/products/${item._id}`} className={styles.name}>{item.name}</Link>
        <p className={styles.unitPrice}>{formatPrice(item.price)} each</p>

        <div className={styles.actions}>
          <div className={styles.qtyControl}>
            <button
              className={styles.qtyBtn}
              onClick={() => updateQuantity(item._id, item.quantity - 1)}
              aria-label="Decrease quantity"
            >−</button>
            <span className={styles.qty}>{item.quantity}</span>
            <button
              className={styles.qtyBtn}
              onClick={() => updateQuantity(item._id, item.quantity + 1)}
              disabled={item.quantity >= item.stock}
              aria-label="Increase quantity"
            >+</button>
          </div>

          <button
            className={styles.removeBtn}
            onClick={() => removeItem(item._id)}
            aria-label="Remove item"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
            Remove
          </button>
        </div>
      </div>

      <div className={styles.lineTotal}>
        {formatPrice(item.price * item.quantity)}
      </div>
    </div>
  );
}
