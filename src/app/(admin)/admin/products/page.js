'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatPrice, formatDate } from '@/utils/formatters';
import Badge from '@/components/ui/Badge';
import DataTable, { Pagination } from '@/components/admin/DataTable';
import styles from './page.module.css';

export default function AdminProductsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []));
  }, []);

  const fetchProducts = () => {
    if (!user) return;
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 15 });
    if (search) params.set('search', search);
    if (categoryFilter) params.set('category', categoryFilter);

    fetch(`/api/products?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.products || []);
        setPagination(data.pagination || {});
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { if (user) fetchProducts(); }, [user, page, categoryFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProducts();
  };

  const toggleActive = async (product) => {
    try {
      const res = await fetch(`/api/products/${product._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(`Product ${!product.isActive ? 'activated' : 'deactivated'}`);
      fetchProducts();
    } catch {
      toast.error('Update failed');
    }
  };

  const toggleFeatured = async (product) => {
    try {
      const res = await fetch(`/api/products/${product._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !product.isFeatured }),
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(`Product ${!product.isFeatured ? 'featured' : 'unfeatured'}`);
      fetchProducts();
    } catch {
      toast.error('Update failed');
    }
  };

  const handleDelete = async (product) => {
    if (!confirm(`Permanently delete "${product.name}"?`)) return;
    try {
      const res = await fetch(`/api/products/${product._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      toast.success('Product deleted');
      fetchProducts();
    } catch {
      toast.error('Delete failed');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (name, row) => (
        <div className={styles.productCell}>
          <div className={styles.productThumb}>
            {row.images?.[0]
              ? <img src={row.images[0]} alt={name} />
              : <span>📦</span>}
          </div>
          <div>
            <p className={styles.productName}>{name}</p>
            <p className={styles.productSeller}>by {row.seller?.name || 'Unknown'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (cat) => cat?.name || '—',
    },
    {
      key: 'price',
      label: 'Price',
      render: (v) => formatPrice(v),
    },
    {
      key: 'stock',
      label: 'Stock',
      render: (v) => (
        <span style={{ color: v < 5 ? 'var(--color-error)' : v < 20 ? 'var(--color-warning)' : 'inherit', fontWeight: v < 10 ? 600 : 400 }}>
          {v}
        </span>
      ),
    },
    {
      key: 'rating',
      label: 'Rating',
      render: (v) => v?.count > 0 ? `⭐ ${v.average?.toFixed(1)} (${v.count})` : '—',
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (active, row) => (
        <div className={styles.statusGroup}>
          <Badge variant={active ? 'success' : 'default'} size="sm">
            {active ? 'Active' : 'Hidden'}
          </Badge>
          {row.isFeatured && <Badge variant="accent" size="sm">Featured</Badge>}
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (v) => formatDate(v),
    },
  ];

  const actions = [
    {
      label: 'Toggle Active',
      onClick: toggleActive,
    }
  ];

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Product Management</h1>
          <p className={styles.subtitle}>{pagination.total || 0} total products</p>
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <form onSubmit={handleSearch} className={styles.searchForm}>
          <input
            type="text"
            placeholder="Search products…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
          <button type="submit" className={styles.searchBtn}>Search</button>
        </form>

        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className={styles.filterSelect}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Stats bar */}
      <div className={styles.statsBar}>
        {[
          { label: 'Total', value: pagination.total || 0 },
          { label: 'Active', value: products.filter((p) => p.isActive).length },
          { label: 'Low Stock (<5)', value: products.filter((p) => p.stock < 5).length },
          { label: 'Out of Stock', value: products.filter((p) => p.stock === 0).length },
        ].map((s) => (
          <div key={s.label} className={styles.statPill}>
            <span className={styles.statValue}>{s.value}</span>
            <span className={styles.statLabel}>{s.label}</span>
          </div>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={products}
        loading={loading}
        actions={actions}
        emptyMessage="No products found matching your filters."
      />

      <Pagination page={page} pages={pagination.pages || 1} onPage={setPage} />
    </div>
  );
}
