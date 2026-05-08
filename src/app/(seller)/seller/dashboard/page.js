'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { formatPrice, formatDate } from '@/utils/formatters';
import StatsCard from '@/components/admin/StatsCard';
import Spinner from '@/components/ui/Spinner';
import styles from './page.module.css';

export default function SellerDashboard() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || (user.role !== 'seller' && user.role !== 'admin'))) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetch(`/api/products?seller=${user._id}&limit=5`).then((r) => r.json()),
      fetch('/api/orders?limit=5').then((r) => r.json()),
    ]).then(([pData, oData]) => {
      setProducts(pData.products || []);
      setOrders(oData.orders || []);
    }).finally(() => setLoading(false));
  }, [user]);

  if (authLoading || !user) return <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}><Spinner size="lg" /></div>;

  const sellerItemsFromOrder = (order) =>
    (order.items || []).filter((item) => {
      const sellerId = item.seller?._id || item.seller;
      return String(sellerId) === String(user?._id);
    });

  const totalRevenue = orders.reduce(
    (sum, order) => sum + sellerItemsFromOrder(order).reduce((s, item) => s + item.price * item.quantity, 0),
    0
  );
  const totalSold = orders.reduce(
    (sum, order) => sum + sellerItemsFromOrder(order).reduce((s, item) => s + item.quantity, 0),
    0
  );
  const activeProducts = products.filter((p) => p.isActive && p.stock > 0).length;

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Seller Dashboard</h1>
          <p className={styles.subtitle}>Welcome back, {user.name}</p>
        </div>
        <Link href="/seller/products" className={styles.newProductBtn}>
          + New Product
        </Link>
      </div>

      <div className={styles.statsGrid}>
        <StatsCard title="Total Revenue" value={formatPrice(totalRevenue)} color="accent" icon="💰" subtitle="All time" />
        <StatsCard title="Items Sold" value={totalSold} color="success" icon="📦" subtitle="All time" />
        <StatsCard title="Active Products" value={activeProducts} color="info" icon="🏷️" />
        <StatsCard title="Total Products" value={products.length} icon="📋" />
      </div>

      <div className={styles.layout}>
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Your Products</h2>
            <Link href="/seller/products" className={styles.panelLink}>Manage all →</Link>
          </div>
          {loading ? <Spinner /> : (
            <div className={styles.productList}>
              {products.length === 0 ? (
                <div className={styles.emptyPanel}>
                  <p>No products yet. <Link href="/seller/products">List your first product →</Link></p>
                </div>
              ) : products.map((p) => (
                <div key={p._id} className={styles.productRow}>
                  <div className={styles.productThumb}>
                    {p.images?.[0] ? <img src={p.images[0]} alt={p.name} /> : <span>📦</span>}
                  </div>
                  <div className={styles.productInfo}>
                    <p className={styles.productName}>{p.name}</p>
                    <p className={styles.productMeta}>
                      Stock: <strong className={p.stock < 5 ? styles.lowStock : ''}>{p.stock}</strong>
                    </p>
                  </div>
                  <div className={styles.productPrice}>{formatPrice(p.price)}</div>
                  <div className={`${styles.productStatus} ${p.isActive ? styles.statusActive : styles.statusInactive}`}>
                    {p.isActive ? 'Active' : 'Inactive'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Recent Orders</h2>
            <Link href="/orders" className={styles.panelLink}>View all →</Link>
          </div>
          {loading ? <Spinner /> : (
            <div className={styles.orderList}>
              {orders.length === 0 ? (
                <div className={styles.emptyPanel}><p>No orders yet.</p></div>
              ) : orders.slice(0, 5).map((o) => (
                <Link key={o._id} href={`/orders/${o._id}`} className={styles.orderRow}>
                  <div>
                    <p className={styles.orderId}>#{String(o._id).slice(-6).toUpperCase()}</p>
                    <p className={styles.orderDate}>{formatDate(o.createdAt)}</p>
                  </div>
                  <span className={`${styles.orderStatus} ${styles['status_' + o.status]}`}>
                    {o.status}
                  </span>
                  <span className={styles.orderTotal}>
                    {formatPrice(sellerItemsFromOrder(o).reduce((s, item) => s + item.price * item.quantity, 0))}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
