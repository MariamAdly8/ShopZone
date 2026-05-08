'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { formatPrice, formatDate, formatOrderId } from '@/utils/formatters';
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS } from '@/utils/constants';
import StatsCard from '@/components/admin/StatsCard';
import Badge from '@/components/ui/Badge';
import Spinner from '@/components/ui/Spinner';
import styles from './page.module.css';

export default function AdminDashboard() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    Promise.all([
      fetch('/api/orders?limit=6').then((r) => r.json()),
      fetch('/api/users?limit=6').then((r) => r.json()),
      fetch('/api/products?limit=1').then((r) => r.json()),
    ]).then(([ordersData, usersData, productsData]) => {
      const orders = ordersData.orders || [];
      setRecentOrders(orders);
      setRecentUsers(usersData.users || []);
      // Compute stats from available data
      setStats({
        totalOrders: ordersData.pagination?.total || 0,
        totalUsers: usersData.pagination?.total || 0,
        totalProducts: productsData.pagination?.total || 0,
        totalRevenue: orders.reduce((s, o) => s + (o.total || 0), 0),
      });
    }).finally(() => setLoading(false));
  }, [user]);

  if (authLoading || !user) return <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}><Spinner size="lg" /></div>;

  const NAV_CARDS = [
    { title: 'Manage Users', desc: 'View, ban, and update user roles', href: '/admin/users', icon: '👥' },
    { title: 'Manage Products', desc: 'Review and moderate all products', href: '/admin/products', icon: '📦' },
    { title: 'Manage Orders', desc: 'Update order status and tracking', href: '/orders', icon: '🧾' },
    { title: 'Categories', desc: 'Add and manage product categories', href: '/admin/categories', icon: '🗂️' },
  ];

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Admin Dashboard</h1>
          <p className={styles.subtitle}>Platform overview and management</p>
        </div>
        <Badge variant="dark" size="lg">Administrator</Badge>
      </div>

      {/* Stats */}
      {stats && (
        <div className={styles.statsGrid}>
          <StatsCard title="Total Revenue"  value={formatPrice(stats.totalRevenue)}  color="accent"   icon="💰" />
          <StatsCard title="Total Orders"   value={stats.totalOrders}                color="info"     icon="🧾" />
          <StatsCard title="Total Users"    value={stats.totalUsers}                 color="success"  icon="👥" />
          <StatsCard title="Total Products" value={stats.totalProducts}              icon="📦" />
        </div>
      )}

      {/* Quick nav */}
      <div className={styles.navGrid}>
        {NAV_CARDS.map((card) => (
          <Link key={card.title} href={card.href} className={styles.navCard}>
            <span className={styles.navIcon}>{card.icon}</span>
            <div>
              <p className={styles.navTitle}>{card.title}</p>
              <p className={styles.navDesc}>{card.desc}</p>
            </div>
            <span className={styles.navArrow}>→</span>
          </Link>
        ))}
      </div>

      <div className={styles.panels}>
        {/* Recent orders */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Recent Orders</h2>
            <Link href="/orders" className={styles.panelLink}>View all →</Link>
          </div>
          {loading ? <div className={styles.panelLoading}><Spinner /></div> : (
            <div className={styles.orderList}>
              {recentOrders.length === 0 ? (
                <p className={styles.empty}>No orders yet.</p>
              ) : recentOrders.map((order) => (
                <Link key={order._id} href={`/orders/${order._id}`} className={styles.orderRow}>
                  <div className={styles.orderInfo}>
                    <span className={styles.orderId}>{formatOrderId(order._id)}</span>
                    <span className={styles.orderDate}>{formatDate(order.createdAt)}</span>
                  </div>
                  <span className={styles.orderUser}>{order.user?.name || order.guestEmail || 'Guest'}</span>
                  <Badge variant={ORDER_STATUS_COLORS[order.status] || 'default'} size="sm">
                    {ORDER_STATUS_LABELS[order.status]}
                  </Badge>
                  <span className={styles.orderTotal}>{formatPrice(order.total)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>New Users</h2>
            <Link href="/admin/users" className={styles.panelLink}>View all →</Link>
          </div>
          {loading ? <div className={styles.panelLoading}><Spinner /></div> : (
            <div className={styles.userList}>
              {recentUsers.length === 0 ? (
                <p className={styles.empty}>No users yet.</p>
              ) : recentUsers.map((u) => (
                <div key={u._id} className={styles.userRow}>
                  <div className={styles.userAvatar}>{u.name?.[0]?.toUpperCase()}</div>
                  <div className={styles.userInfo}>
                    <span className={styles.userName}>{u.name}</span>
                    <span className={styles.userEmail}>{u.email}</span>
                  </div>
                  <Badge
                    variant={u.role === 'admin' ? 'dark' : u.role === 'seller' ? 'accent' : 'default'}
                    size="sm"
                  >
                    {u.role}
                  </Badge>
                  {u.isBanned && <Badge variant="error" size="sm">Banned</Badge>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
