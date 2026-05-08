'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import ProductGrid from '@/components/product/ProductGrid';
import ProductFilter from '@/components/product/ProductFilter';
import Spinner from '@/components/ui/Spinner';
import styles from './page.module.css';

// Inner component that uses useSearchParams (must be wrapped in Suspense)
function ProductsInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({});
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || 'createdAt_desc',
    page: 1,
  });

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    setFilters((prev) => ({ ...prev, search: urlSearch, page: 1 }));
  }, [searchParams]);

  // Load categories once
  useEffect(() => {
    fetch('/api/categories')
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []));
  }, []);

  // Fetch products whenever filters change
  const fetchProducts = useCallback(async (f) => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { 
      if (v !== '' && v !== null && v !== undefined) params.set(k, v); 
    });

    try {
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.products || []);
      setPagination(data.pagination || {});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts(filters);
  }, [filters, fetchProducts]);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters((f) => ({ ...f, search: e.target.elements.search.value, page: 1 }));
  };

  return (
    <div className="container">
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>All Products</h1>
          {pagination.total !== undefined && (
            <p className={styles.count}>{pagination.total} results</p>
          )}
        </div>

        <form onSubmit={handleSearch} className={styles.searchForm}>
          <div className={styles.searchBox}>
            <input
              name="search"
              value={filters.search} 
              onChange={(e) => setFilters(f => ({ ...f, search: e.target.value }))}
              placeholder="Search products…"
              className={styles.searchInput}
            />
          </div>
          <button type="submit" className={styles.searchBtn}>Search</button>
        </form>
      </div>

      <div className={styles.layout}>
        <ProductFilter
          filters={filters}
          onChange={handleFilterChange}
          categories={categories}
        />

        <div className={styles.results}>
          <ProductGrid
            products={products}
            loading={loading}
            emptyMessage="No products match your filters. Try adjusting your search."
          />

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className={styles.pagination}>
              <button
                className={styles.pageBtn}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                disabled={!pagination.hasPrev}
              >← Previous</button>

              <span className={styles.pageInfo}>
                Page {pagination.page} of {pagination.pages}
              </span>

              <button
                className={styles.pageBtn}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                disabled={!pagination.hasNext}
              >Next →</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Default export wraps inner component in Suspense
export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <Spinner size="lg" />
      </div>
    }>
      <ProductsInner />
    </Suspense>
  );
}