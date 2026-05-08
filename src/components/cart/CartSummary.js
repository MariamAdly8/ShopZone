import Link from 'next/link';
import { formatPrice } from '@/utils/formatters';
import { FREE_SHIPPING_THRESHOLD } from '@/utils/constants';
import Button from '@/components/ui/Button';
import styles from './CartSummary.module.css';

export default function CartSummary({ subtotal, shippingCost, total, itemCount, showCheckout = true }) {
  const remaining = FREE_SHIPPING_THRESHOLD - subtotal;

  return (
    <aside className={styles.summary}>
      <h2 className={styles.title}>Order Summary</h2>

      {subtotal >= FREE_SHIPPING_THRESHOLD && (
        <div className={styles.freeShippingBadge}>
          🎉 You've free shipping!
        </div>
      )}

      <div className={styles.lines}>
        <div className={styles.line}>
          <span>Subtotal ({itemCount} item{itemCount !== 1 ? 's' : ''})</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className={styles.line}>
          <span>Shipping</span>
          <span>{shippingCost === 0 ? <span className={styles.free}>Free</span> : formatPrice(shippingCost)}</span>
        </div>
      </div>

      <div className={styles.total}>
        <span>Total</span>
        <span>{formatPrice(total)}</span>
      </div>

      {showCheckout && (
        <Link href="/checkout">
          <Button fullWidth size="lg" disabled={itemCount === 0}>
            Proceed to Checkout
          </Button>
        </Link>
      )}

      <div className={styles.trust}>
        <div className={styles.trustItem}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          Secure checkout
        </div>
        <div className={styles.trustItem}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
          </svg>
          30-day returns
        </div>
      </div>
    </aside>
  );
}
