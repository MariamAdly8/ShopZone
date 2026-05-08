'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { formatPrice, formatDateTime, formatOrderId } from '@/utils/formatters';
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS } from '@/utils/constants';
import Badge from '@/components/ui/Badge';
import Spinner from '@/components/ui/Spinner';
import styles from './page.module.css';

const STATUS_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || authLoading) return;
    const guestEmail = searchParams.get('guestEmail');
    const query = !user && guestEmail ? `?guestEmail=${encodeURIComponent(guestEmail)}` : '';

    fetch(`/api/orders/${id}${query}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) { router.push('/orders'); return; }
        setOrder(data.order);
      })
      .catch(() => router.push('/orders'))
      .finally(() => setLoading(false));
  }, [id, authLoading, user, searchParams, router]);

  if (loading || authLoading) {
    return <div className={styles.loadingPage}><Spinner size="lg" /></div>;
  }

  if (!order) return null;

  const currentStep = STATUS_STEPS.indexOf(order.status);
  const isCancelled = order.status === 'cancelled' || order.status === 'refunded';

  return (
    <div className={`container ${styles.page}`}>
      {/* Back link */}
      <Link href="/orders" className={styles.back}>← Back to Orders</Link>

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Order {formatOrderId(order._id)}</h1>
          <p className={styles.date}>Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <Badge variant={ORDER_STATUS_COLORS[order.status] || 'default'} size="lg">
          {ORDER_STATUS_LABELS[order.status] || order.status}
        </Badge>
      </div>

      {!isCancelled && (
        <div className={styles.tracker}>
          {STATUS_STEPS.map((status, i) => (
            <div key={status} className={styles.trackerStep}>
              <div className={styles.trackerDotWrap}>
                {i < STATUS_STEPS.length - 1 && (
                  <div className={`${styles.trackerLine} ${i < currentStep ? styles.trackerLineDone : ''}`} />
                )}
                <div className={`${styles.trackerDot} ${i <= currentStep ? styles.trackerDotDone : ''} ${i === currentStep ? styles.trackerDotCurrent : ''}`}>
                  {i < currentStep ? '✓' : i + 1}
                </div>
              </div>
              <span className={`${styles.trackerLabel} ${i === currentStep ? styles.trackerLabelActive : ''}`}>
                {ORDER_STATUS_LABELS[status]}
              </span>
            </div>
          ))}
        </div>
      )}

      {isCancelled && (
        <div className={styles.cancelledBanner}>
          ✕ This order was {order.status}
        </div>
      )}

      <div className={styles.layout}>
        <div className={styles.main}>
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>Items Ordered</h2>
            <div className={styles.itemList}>
              {order.items.map((item, i) => (
                <div key={i} className={styles.item}>
                  <div className={styles.itemImage}>
                    {item.image ? <img src={item.image} alt={item.name} /> : <span>📦</span>}
                  </div>
                  <div className={styles.itemInfo}>
                    <p className={styles.itemName}>{item.name}</p>
                    <p className={styles.itemPrice}>{formatPrice(item.price)} × {item.quantity}</p>
                  </div>
                  <p className={styles.itemTotal}>{formatPrice(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

        <aside className={styles.aside}>
          <div className={styles.asideSection}>
            <h3 className={styles.asideTitle}>Order Summary</h3>
            <div className={styles.priceLines}>
              <div className={styles.priceLine}>
                <span>Subtotal</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              <div className={styles.priceLine}>
                <span>Shipping</span>
                <span>{order.shippingCost === 0 ? 'Free' : formatPrice(order.shippingCost)}</span>
              </div>
              <div className={`${styles.priceLine} ${styles.priceTotal}`}>
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>
            <div className={styles.paymentBadge}>
              <span>Payment: </span>
              <Badge variant={order.paymentStatus === 'paid' ? 'success' : 'warning'} size="sm">
                {order.paymentStatus}
              </Badge>
              <span style={{ marginLeft: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                via {order.paymentMethod?.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          {order.shippingAddress && (
            <div className={styles.asideSection}>
              <h3 className={styles.asideTitle}>Shipping Address</h3>
              <p className={styles.addrText}>
                <strong>{order.shippingAddress.fullName}</strong><br />
                {order.shippingAddress.street}<br />
                {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}<br />
                {order.shippingAddress.country}
              </p>
              {order.shippingAddress.phone && (
                <p className={styles.addrText} style={{ marginTop: 'var(--space-2)' }}>
                  📞 {order.shippingAddress.phone}
                </p>
              )}
            </div>
          )}

          {order.trackingNumber && (
            <div className={styles.asideSection}>
              <h3 className={styles.asideTitle}>Tracking Number</h3>
              <p className={styles.trackNum}>{order.trackingNumber}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
