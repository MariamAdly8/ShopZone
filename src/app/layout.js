import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { ToastProvider } from '@/context/ToastContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Toast from '@/components/ui/Toast';

export const metadata = {
  title: { default: 'ShopZone', template: '%s | ShopZone' },
  description: 'Premium e-commerce experience — curated products, seamless shopping.',
  keywords: ['ecommerce', 'shop', 'online store', 'shopping'],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CartProvider>
            <ToastProvider>
              <Navbar />
              <main className="page-content">
                {children}
              </main>
              <Footer />
              <Toast />
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
