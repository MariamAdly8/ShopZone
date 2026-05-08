'use client';

import { useState, useEffect } from 'react';
import { PRICE_RANGES, SORT_OPTIONS } from '@/utils/constants';
import styles from './ProductFilter.module.css';

export default function ProductFilter({ filters, onChange, categories = [] }) {
  const [localFilters, setLocalFilters] = useState(filters);

  useEffect(() => { setLocalFilters(filters); }, [filters]);

  const update = (key, value) => {
    const next = { ...localFilters, [key]: value, page: 1 };
    setLocalFilters(next);
    onChange(next);
  };

  const clearAll = () => {
    const reset = { search: '', category: '', minPrice: '', maxPrice: '', sort: 'createdAt_desc', page: 1 };
    setLocalFilters(reset);
    onChange(reset);
  };

  const hasActiveFilters = localFilters.category || localFilters.minPrice || localFilters.maxPrice || localFilters.search;

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <h3 className={styles.title}>Filters</h3>
        {hasActiveFilters && (
          <button className={styles.clearBtn} onClick={clearAll}>Clear all</button>
        )}
      </div>

      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Sort by</h4>
        <div className={styles.sortOptions}>
          {SORT_OPTIONS.map((opt) => (
            <label key={opt.value} className={styles.radioLabel}>
              <input
                type="radio"
                name="sort"
                value={opt.value}
                checked={localFilters.sort === opt.value}
                onChange={() => update('sort', opt.value)}
                className={styles.radio}
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      {categories.length > 0 && (
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>Category</h4>
          <div className={styles.categoryList}>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="category"
                value=""
                checked={!localFilters.category}
                onChange={() => update('category', '')}
                className={styles.radio}
              />
              All Categories
            </label>
            {categories.map((cat) => (
              <label key={cat._id} className={styles.radioLabel}>
                <input
                  type="radio"
                  name="category"
                  value={cat._id}
                  checked={localFilters.category === cat._id}
                  onChange={() => update('category', cat._id)}
                  className={styles.radio}
                />
                {cat.name}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Price Range</h4>
        <div className={styles.priceRanges}>
          <label className={styles.radioLabel}>
            <input
              type="radio"
              name="price"
              checked={!localFilters.minPrice && !localFilters.maxPrice}
              onChange={() => { update('minPrice', ''); update('maxPrice', ''); }}
              className={styles.radio}
            />
            Any Price
          </label>
          {PRICE_RANGES.map((range) => (
            <label key={range.label} className={styles.radioLabel}>
              <input
                type="radio"
                name="price"
                checked={
                  String(localFilters.minPrice) === String(range.min) &&
                  String(localFilters.maxPrice) === String(range.max || '')
                }
                onChange={() => {
                  const next = { ...localFilters, minPrice: range.min, maxPrice: range.max || '', page: 1 };
                  setLocalFilters(next);
                  onChange(next);
                }}
                className={styles.radio}
              />
              {range.label}
            </label>
          ))}
        </div>

        <div className={styles.customPrice}>
          <input
            type="number"
            placeholder="Min"
            value={localFilters.minPrice || ''}
            onChange={(e) => update('minPrice', e.target.value)}
            className={styles.priceInput}
            min="0"
          />
          <span className={styles.priceSep}>–</span>
          <input
            type="number"
            placeholder="Max"
            value={localFilters.maxPrice || ''}
            onChange={(e) => update('maxPrice', e.target.value)}
            className={styles.priceInput}
            min="0"
          />
        </div>
      </div>
    </aside>
  );
}
