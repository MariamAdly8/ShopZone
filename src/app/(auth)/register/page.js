'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import styles from '../auth.module.css';

const ROLES = [
  { value: 'customer', icon: '🛍️', name: 'Customer', desc: 'Browse & buy' },
  { value: 'seller',   icon: '🏪', name: 'Seller',   desc: 'List & sell' },
];

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: '', email: '', phone: '',
    password: '', confirmPassword: '', role: 'customer',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim() || form.name.length < 2) e.name = 'Name must be at least 2 characters';
    if (!form.email) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email address';
    if (!form.password || form.password.length < 8) e.password = 'Password must be at least 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password))
      e.password = 'Password needs uppercase, lowercase & number';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setErrors({});
    try {
      const user = await register(form);
      toast.success(`Welcome to ShopZone, ${user.name}!`);
      if (user.role === 'seller') router.push('/seller/dashboard');
      else router.push('/');
    } catch (err) {
      toast.error(err.message || 'Registration failed');
      setErrors({ general: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>Create an account</h1>
          <p className={styles.subtitle}>Join thousands of shoppers and sellers</p>
        </div>

        {errors.general && (
          <div className={styles.errorBanner}>{errors.general}</div>
        )}

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {/* Role selection */}
          <div>
            <p className={styles.demoTitle} style={{ marginBottom: 'var(--space-2)' }}>
              I want to…
            </p>
            <div className={styles.roleGrid}>
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  className={`${styles.roleBtn} ${form.role === r.value ? styles.roleBtnActive : ''}`}
                  onClick={() => setForm((f) => ({ ...f, role: r.value }))}
                >
                  <span className={styles.roleIcon}>{r.icon}</span>
                  <span className={styles.roleName}>{r.name}</span>
                  <span className={styles.roleDesc}>{r.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.formGrid}>
            <div className={styles.fullRow}>
              <Input
                label="Full Name"
                value={form.name}
                onChange={set('name')}
                error={errors.name}
                placeholder="Jane Smith"
                autoComplete="name"
                required
                fullWidth
              />
            </div>
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={set('email')}
              error={errors.email}
              placeholder="you@example.com"
              autoComplete="email"
              required
              fullWidth
            />
            <Input
              label="Phone (optional)"
              type="tel"
              value={form.phone}
              onChange={set('phone')}
              error={errors.phone}
              placeholder="+1 555 000 0000"
              autoComplete="tel"
              fullWidth
            />
            <Input
              label="Password"
              type="password"
              value={form.password}
              onChange={set('password')}
              error={errors.password}
              placeholder="Min. 8 chars"
              autoComplete="new-password"
              required
              fullWidth
              hint="Uppercase, lowercase & number required"
            />
            <Input
              label="Confirm Password"
              type="password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
              error={errors.confirmPassword}
              placeholder="Repeat your password"
              autoComplete="new-password"
              required
              fullWidth
            />
          </div>

          <Button type="submit" fullWidth size="lg" loading={loading}>
            Create Account
          </Button>
        </form>

        <p className={styles.switchLink} style={{ marginTop: 'var(--space-6)' }}>
          Already have an account? <Link href="/login">Sign in →</Link>
        </p>
      </div>
    </div>
  );
}
