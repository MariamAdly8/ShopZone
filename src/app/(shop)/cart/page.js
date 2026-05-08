'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import CartItem from '@/components/cart/CartItem';
import CartSummary from '@/components/cart/CartSummary';
import Button from '@/components/ui/Button';
import styles from './page.module.css';

export default function CartPage() {
  const { items, itemCount, subtotal, shippingCost, total, clearCart } = useCart();

  if (itemCount === 0) {
    return (
      <div className={`container ${styles.emptyPage}`}>
        <div className={styles.emptyState}>
          <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
            <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
          </svg>
          <h1>Your cart is empty</h1>
          <p>Looks like you haven't added anything to your cart yet.</p>
          <Link href="/products">
            <Button size="lg">Start Shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <h1 className={styles.title}>Shopping Cart</h1>
        <span className={styles.count}>{itemCount} item{itemCount !== 1 ? 's' : ''}</span>
      </div>

      <div className={styles.layout}>
        {/* Items */}
        <div className={styles.items}>
          <div className={styles.itemsHeader}>
            <span>Product</span>
            <span className={styles.totalCol}>Total</span>
          </div>

          {items.map((item) => <CartItem key={item._id} item={item} />)}

          <div className={styles.itemsFooter}>
            <button className={styles.clearBtn} onClick={clearCart}>
              Clear cart
            </button>
            <Link href="/products" className={styles.continueLink}>
              ← Continue Shopping
            </Link>
          </div>
        </div>

        {/* Summary */}
        <CartSummary
          subtotal={subtotal}
          shippingCost={shippingCost}
          total={total}
          itemCount={itemCount}
        />
      </div>
    </div>
  );
}
