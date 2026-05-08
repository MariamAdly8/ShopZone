'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatPrice, formatDate, formatOrderId } from '@/utils/formatters';
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS } from '@/utils/constants';
import Badge from '@/components/ui/Badge';
import Spinner from '@/components/ui/Spinner';
import styles from './page.module.css';

export default function OrdersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetch(`/api/orders?page=${page}`)
      .then((r) => r.json())
      .then((data) => {
        setOrders(data.orders || []);
        setPagination(data.pagination || {});
      })
      .finally(() => setLoading(false));
  }, [user, page]);

  const handleStatusChange = async (e, orderId, newStatus) => {
    e.preventDefault(); 
    
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');

      toast.success('Order status updated successfully!');
      
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order._id === orderId ? { ...order, status: newStatus } : order
        )
      );
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (authLoading || (!user && loading)) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}><Spinner size="lg" /></div>;
  }

  const isAdminOrSeller = user?.role === 'admin' || user?.role === 'seller';

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <h1 className={styles.title}>{isAdminOrSeller ? 'Manage Orders' : 'Order History'}</h1>
        <p className={styles.subtitle}>{pagination.total || 0} orders found</p>
      </div>

      {loading ? (
        <div className={styles.loadingBox}><Spinner size="lg" /></div>
      ) : orders.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>📦</span>
          <h2>No orders yet</h2>
          <p>{isAdminOrSeller ? 'No orders have been placed on the store yet.' : 'Once you place an order, it will appear here.'}</p>
          {!isAdminOrSeller && <Link href="/products" className={styles.shopLink}>Start Shopping</Link>}
        </div>
      ) : (
        <>
          <div className={styles.orderList}>
            {orders.map((order) => (
              <Link key={order._id} href={`/orders/${order._id}`} className={styles.orderCard}>
                <div className={styles.orderTop}>
                  <div className={styles.orderMeta}>
                    <span className={styles.orderId}>{formatOrderId(order._id)}</span>
                    <span className={styles.orderDate}>{formatDate(order.createdAt)}</span>
                  </div>
                  
                  {isAdminOrSeller ? (
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(e, order._id, e.target.value)}
                      onClick={(e) => e.preventDefault()} 
                      className={styles.statusSelect} 
                      style={{ padding: '5px', borderRadius: '5px', fontWeight: 'bold' }}
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed" selected>Confirmed</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                    </select>
                  ) : (
                    <Badge variant={ORDER_STATUS_COLORS[order.status] || 'default'}>
                      {ORDER_STATUS_LABELS[order.status] || order.status}
                    </Badge>
                  )}

                </div>

                <div className={styles.orderItems}>
                  {order.items.slice(0, 3).map((item, i) => (
                    <div key={i} className={styles.orderItemThumb}>
                      {item.image ? (
                        <img src={item.image} alt={item.name} />
                      ) : (
                        <div className={styles.thumbPlaceholder}>📦</div>
                      )}
                    </div>
                  ))}
                  {order.items.length > 3 && (
                    <div className={styles.moreItems}>+{order.items.length - 3}</div>
                  )}
                  <span className={styles.itemNames}>
                    {order.items.slice(0, 2).map((i) => i.name).join(', ')}
                    {order.items.length > 2 ? ` & ${order.items.length - 2} more` : ''}
                  </span>
                </div>

                <div className={styles.orderBottom}>
                  <span className={styles.orderPayment}>{order.paymentMethod?.replace(/_/g, ' ')}</span>
                  <span className={styles.orderTotal}>{formatPrice(order.total)}</span>
                </div>
              </Link>
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className={styles.pagination}>
              <button className={styles.pageBtn} onClick={() => setPage((p) => p - 1)} disabled={page <= 1}>← Prev</button>
              <span className={styles.pageInfo}>Page {page} of {pagination.pages}</span>
              <button className={styles.pageBtn} onClick={() => setPage((p) => p + 1)} disabled={page >= pagination.pages}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}