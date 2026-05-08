'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatPrice } from '@/utils/formatters';
import { validateProduct } from '@/utils/validators';
import Button from '@/components/ui/Button';
import Input, { Textarea, Select } from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Badge from '@/components/ui/Badge';
import DataTable, { Pagination } from '@/components/admin/DataTable';
import ImageUpload from '@/components/ui/ImageUpload'; 
import styles from './page.module.css';

const EMPTY_PRODUCT = {
  name: '', description: '', shortDescription: '', price: '',
  compareAtPrice: '', stock: '', category: '', images: [], tags: '',
  isFeatured: false, isActive: true,
};

export default function SellerProductsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || (user.role !== 'seller' && user.role !== 'admin'))) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    fetch('/api/categories').then((r) => r.json()).then((d) => setCategories(d.categories || []));
  }, []);

  const fetchProducts = () => {
    if (!user) return;
    setLoading(true);
    fetch(`/api/products?seller=${user._id}&page=${page}&limit=10`)
      .then((r) => r.json())
      .then((data) => { setProducts(data.products || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { if (user) fetchProducts(); }, [user, page]);

  const openCreate = () => {
    setEditingProduct(null);
    setForm(EMPTY_PRODUCT);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name || '',
      description: product.description || '',
      shortDescription: product.shortDescription || '',
      price: product.price || '',
      compareAtPrice: product.compareAtPrice || '',
      stock: product.stock ?? '',
      category: product.category?._id || product.category || '',
      images: product.images || [],
      tags: (product.tags || []).join(', '),
      isFeatured: product.isFeatured || false,
      isActive: product.isActive !== false,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const { valid, errors: errs } = validateProduct(form);
    if (!valid) { setErrors(errs); return; }

    setSaving(true);
    try {
      const payload = {
        ...form,
        price: parseFloat(form.price),
        compareAtPrice: form.compareAtPrice ? parseFloat(form.compareAtPrice) : null,
        stock: parseInt(form.stock),
        images: form.images, 
        tags: form.tags ? form.tags.split(',').map((s) => s.trim()).filter(Boolean) : [],
      };

      const url = editingProduct ? `/api/products/${editingProduct._id}` : '/api/products';
      const method = editingProduct ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');

      toast.success(editingProduct ? 'Product updated!' : 'Product created!');
      setModalOpen(false);
      fetchProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!confirm(`Delete "${product.name}"?`)) return;
    try {
      const res = await fetch(`/api/products/${product._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Product deleted');
      fetchProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleActive = async (product) => {
    try {
      const res = await fetch(`/api/products/${product._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      if (!res.ok) throw new Error('Update failed');
      toast.success(`Product ${!product.isActive ? 'activated' : 'deactivated'}`);
      fetchProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (name, row) => (
        <div className={styles.productCell}>
          <div className={styles.productThumb}>
            {row.images?.[0] ? <img src={row.images[0]} alt={name} /> : '📦'}
          </div>
          <span className={styles.productName}>{name}</span>
        </div>
      ),
    },
    { key: 'category', label: 'Category', render: (cat) => cat?.name || '—' },
    { key: 'price', label: 'Price', render: (v) => formatPrice(v) },
    {
      key: 'stock',
      label: 'Stock',
      render: (v) => <span style={{ color: v < 5 ? 'var(--color-error)' : 'inherit', fontWeight: v < 5 ? 600 : 400 }}>{v}</span>,
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (v) => <Badge variant={v ? 'success' : 'default'}>{v ? 'Active' : 'Draft'}</Badge>,
    },
  ];

  const actions = [
    { label: 'Edit', onClick: openEdit },
    { label: editingProduct?.isActive ? 'Deactivate' : 'Toggle', onClick: toggleActive },
  ];

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const removeImage = (indexToRemove) => {
    setForm((f) => ({
      ...f,
      images: f.images.filter((_, index) => index !== indexToRemove)
    }));
  };

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>My Products</h1>
          <p className={styles.subtitle}>{pagination.total || 0} products listed</p>
        </div>
        <Button onClick={openCreate}>+ New Product</Button>
      </div>

      <DataTable
        columns={columns}
        rows={products}
        loading={loading}
        actions={actions}
        emptyMessage="You haven't listed any products yet."
      />

      <Pagination page={page} pages={pagination.pages || 1} onPage={setPage} />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProduct ? 'Edit Product' : 'New Product'}
        size="lg"
      >
        <form onSubmit={handleSave} className={styles.form}>
          <div className={styles.formGrid}>
            <div className={styles.fullRow}>
              <Input label="Product Name" value={form.name} onChange={set('name')} error={errors.name} required fullWidth />
            </div>
            <div className={styles.fullRow}>
              <Textarea label="Description" value={form.description} onChange={set('description')} error={errors.description} rows={4} required fullWidth />
            </div>
            <Input label="Short Description" value={form.shortDescription} onChange={set('shortDescription')} fullWidth />
            <Select label="Category" value={form.category} onChange={set('category')} error={errors.category} required fullWidth>
              <option value="">Select category…</option>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
            <Input label="Price ($)" type="number" min="0" step="0.01" value={form.price} onChange={set('price')} error={errors.price} required fullWidth />
            <Input label="Compare-at Price ($)" type="number" min="0" step="0.01" value={form.compareAtPrice} onChange={set('compareAtPrice')} hint="Original price for showing discounts" fullWidth />
            <Input label="Stock Quantity" type="number" min="0" value={form.stock} onChange={set('stock')} error={errors.stock} required fullWidth />
            <Input label="Tags (comma separated)" value={form.tags} onChange={set('tags')} placeholder="electronics, sale, new" fullWidth />
            
            <div className={styles.fullRow}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }}>Product Images</label>
              
              {form.images.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
                  {form.images.map((img, idx) => (
                    <div key={idx} style={{ position: 'relative' }}>
                      <img src={img} alt="preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #eee' }} />
                      <button 
                        type="button" 
                        onClick={() => removeImage(idx)} 
                        style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#e74c3c', color: 'white', borderRadius: '50%', border: 'none', cursor: 'pointer', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <ImageUpload 
                onImagesUploaded={(newUrls) => setForm((f) => ({ ...f, images: [...f.images, ...newUrls] }))} 
              />
            </div>

            <div className={styles.checkboxRow}>
              <label className={styles.checkLabel}>
                <input type="checkbox" checked={form.isActive} onChange={set('isActive')} />
                Active (visible to buyers)
              </label>
            </div>
          </div>

          <div className={styles.modalFooter}>
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}