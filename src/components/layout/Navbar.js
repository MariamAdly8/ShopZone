'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation'; // ضفنا useSearchParams
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout, loading } = useAuth();
  const { itemCount } = useCart();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams(); 

  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  const searchRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close dropdowns on route change
  useEffect(() => {
    setMenuOpen(false);
    setUserMenuOpen(false);
    setSearchOpen(false);
  }, [pathname, searchParams]); 
  // Click-outside for user menu
  useEffect(() => {
    function handleClick(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/products?search=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
      setQuery('');
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out');
    router.push('/');
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/products', label: 'Shop' },
  ];

  const isActive = (href) => {
    if (href === '/') return pathname === '/';
    if (href === '/products') return pathname === '/products' && !searchParams.get('featured');
    if (href === '/products?featured=true') return pathname === '/products' && searchParams.get('featured') === 'true';
    return pathname.startsWith(href);
  };

  return (
    <nav className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoMark}>S</span>
          <span className={styles.logoText}>ShopZone</span>
        </Link>

        <ul className={styles.links}>
          {navLinks.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`${styles.link} ${isActive(l.href) ? styles.linkActive : ''}`} // استخدمنا الدالة الذكية هنا
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className={styles.actions}>
          <button
            className={styles.iconBtn}
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search"
          >
            <SearchIcon />
          </button>

          <Link href="/cart" className={styles.iconBtn} aria-label="Cart">
            <CartIcon />
            {itemCount > 0 && (
              <span className={styles.cartBadge}>{itemCount > 99 ? '99+' : itemCount}</span>
            )}
          </Link>

          {!loading && (
            <div className={styles.userMenu} ref={userMenuRef}>
              <button
                className={styles.iconBtn}
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-label="Account"
              >
                {user ? (
                  <span className={styles.avatar}>{user.name.charAt(0).toUpperCase()}</span>
                ) : (
                  <UserIcon />
                )}
              </button>

              {userMenuOpen && (
                <div className={styles.dropdown}>
                  {user ? (
                    <>
                      <div className={styles.dropdownHeader}>
                        <p className={styles.dropdownName}>{user.name}</p>
                        <p className={styles.dropdownEmail}>{user.email}</p>
                      </div>
                      <hr className={styles.dropdownDivider} />
                      <DropdownLink href="/profile" label="My Profile" icon="👤" />
                      <DropdownLink href="/orders" label="My Orders" icon="📦" />
                      <DropdownLink href="/wishlist" label="Wishlist" icon="♡" />
                      {user.role === 'seller' && (
                        <DropdownLink href="/seller/dashboard" label="Seller Dashboard" icon="🏪" />
                      )}
                      {user.role === 'admin' && (
                        <DropdownLink href="/admin/dashboard" label="Admin Panel" icon="⚙️" />
                      )}
                      <hr className={styles.dropdownDivider} />
                      <button className={styles.dropdownItem} onClick={handleLogout}>
                        <span>🚪</span> Sign Out
                      </button>
                    </>
                  ) : (
                    <>
                      <DropdownLink href="/login" label="Sign In" icon="🔑" />
                      <DropdownLink href="/register" label="Create Account" icon="✨" />
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            className={`${styles.hamburger} ${menuOpen ? styles.hamburgerOpen : ''}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Menu"
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className={styles.searchBar}>
          <form onSubmit={handleSearch} className={styles.searchForm}>
            <SearchIcon />
            <input
              ref={searchRef}
              autoFocus
              type="text"
              placeholder="Search products…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={styles.searchInput}
            />
            <button type="submit" className={styles.searchBtn}>Search</button>
            <button type="button" className={styles.searchClose} onClick={() => setSearchOpen(false)}>✕</button>
          </form>
        </div>
      )}

      {menuOpen && (
        <div className={styles.mobileMenu}>
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className={styles.mobileLink}>
              {l.label}
            </Link>
          ))}
          <hr className={styles.mobileDivider} />
          {user ? (
            <>
              <Link href="/profile" className={styles.mobileLink}>My Profile</Link>
              <Link href="/orders" className={styles.mobileLink}>My Orders</Link>
              <Link href="/wishlist" className={styles.mobileLink}>Wishlist</Link>
              <button className={styles.mobileLink} onClick={handleLogout}>Sign Out</button>
            </>
          ) : (
            <>
              <Link href="/login" className={styles.mobileLink}>Sign In</Link>
              <Link href="/register" className={styles.mobileLink}>Create Account</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}

function DropdownLink({ href, label, icon }) {
  return (
    <Link href={href} className={styles.dropdownItem}>
      <span>{icon}</span> {label}
    </Link>
  );
}

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
    </svg>
  );
}
function CartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>
    </svg>
  );
}
function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  );
}