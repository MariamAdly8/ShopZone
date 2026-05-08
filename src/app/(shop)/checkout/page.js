'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatPrice } from '@/utils/formatters';

import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import CartSummary from '@/components/cart/CartSummary';
import styles from './page.module.css';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

const STEPS = ['Shipping', 'Payment', 'Review'];

function CheckoutContent() {
  const router = useRouter();
  const { items, subtotal, shippingCost, total, itemCount, clearCart } = useCart();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const stripe = useStripe();
  const elements = useElements();

  const [step, setStep] = useState(0);
  const [placing, setPlacing] = useState(false);

  const [shipping, setShipping] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    country: 'US',
    zipCode: '',
  });

  const [payment, setPayment] = useState({
    method: 'card',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (itemCount === 0) router.push('/cart');
  }, [itemCount, router]);

  if (itemCount === 0) return null;

  const validateShipping = () => {
    const e = {};
    if (!shipping.fullName) e.fullName = 'Full name required';
    if (!shipping.email) e.email = 'Email required';
    if (!shipping.street) e.street = 'Street required';
    if (!shipping.city) e.city = 'City required';
    if (!shipping.zipCode) e.zipCode = 'ZIP code required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (step === 0 && !validateShipping()) return;
    setErrors({});
    setStep((s) => s + 1);
  };

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      let paymentIntentId = null;

      if (payment.method === 'card') {
        if (!stripe || !elements) throw new Error('Stripe is not initialized yet');

        const piRes = await fetch('/api/payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: total, provider: 'stripe' }),
        });
        const piData = await piRes.json();
        if (!piRes.ok) throw new Error(piData.error || 'Payment initialization failed');

        const cardElement = elements.getElement(CardElement);
        const { error, paymentIntent } = await stripe.confirmCardPayment(piData.clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: shipping.fullName,
              email: shipping.email,
              address: {
                line1: shipping.street,
                city: shipping.city,
                state: shipping.state,
                postal_code: shipping.zipCode,
                country: shipping.country,
              }
            },
          },
        });

        if (error) throw new Error(error.message);
        paymentIntentId = paymentIntent.id;
      }
      
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i._id, quantity: i.quantity })),
          shippingAddress: shipping,
          paymentMethod: payment.method,
          paymentIntentId,
          guestEmail: !user ? shipping.email : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      clearCart();
      toast.success('Order placed successfully!');
      const orderPath = !user
        ? `/orders/${data.order._id}?guestEmail=${encodeURIComponent(shipping.email)}`
        : `/orders/${data.order._id}`;
      router.push(orderPath);
    } catch (err) {
      toast.error(err.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Checkout</h1>

      <div className={styles.steps}>
        {STEPS.map((s, i) => (
          <div key={s} className={styles.stepItem}>
            <div className={`${styles.stepCircle} ${i <= step ? styles.stepActive : ''} ${i < step ? styles.stepDone : ''}`}>
              {i < step ? '✓' : i + 1}
            </div>
            <span className={`${styles.stepLabel} ${i === step ? styles.stepLabelActive : ''}`}>{s}</span>
            {i < STEPS.length - 1 && <div className={`${styles.stepLine} ${i < step ? styles.stepLineDone : ''}`} />}
          </div>
        ))}
      </div>

      <div className={styles.layout}>
        <div className={styles.formArea}>

          {step === 0 && (
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>Shipping Information</h2>
              <div className={styles.formGrid}>
                <Input label="Full Name" value={shipping.fullName} onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })} error={errors.fullName} required fullWidth />
                <Input label="Email" type="email" value={shipping.email} onChange={(e) => setShipping({ ...shipping, email: e.target.value })} error={errors.email} required fullWidth />
                <Input label="Phone" value={shipping.phone} onChange={(e) => setShipping({ ...shipping, phone: e.target.value })} fullWidth />
                <div className={styles.fullRow}>
                  <Input label="Street Address" value={shipping.street} onChange={(e) => setShipping({ ...shipping, street: e.target.value })} error={errors.street} required fullWidth />
                </div>
                <Input label="City" value={shipping.city} onChange={(e) => setShipping({ ...shipping, city: e.target.value })} error={errors.city} required fullWidth />
                <Input label="State / Province" value={shipping.state} onChange={(e) => setShipping({ ...shipping, state: e.target.value })} fullWidth />
                <Input label="ZIP / Postal Code" value={shipping.zipCode} onChange={(e) => setShipping({ ...shipping, zipCode: e.target.value })} error={errors.zipCode} required fullWidth />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>Payment Method</h2>
              <div className={styles.payMethods}>
                {[
                  { value: 'card', label: '💳 Credit / Debit Card' },
                  { value: 'cash_on_delivery', label: '🏠 Cash on Delivery' },
                  { value: 'paypal', label: '🅿️ PayPal' },
                ].map((m) => (
                  <label key={m.value} className={`${styles.payMethod} ${payment.method === m.value ? styles.payMethodActive : ''}`}>
                    <input type="radio" name="payMethod" value={m.value} checked={payment.method === m.value} onChange={() => setPayment({ ...payment, method: m.value })} className={styles.payRadio} />
                    {m.label}
                  </label>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>Review Your Order</h2>

              <div className={styles.reviewSection}>
                <h3 className={styles.reviewSubtitle}>Shipping to</h3>
                <p>{shipping.fullName}</p>
                <p className={styles.muted}>{shipping.street}, {shipping.city}, {shipping.state} {shipping.zipCode}</p>
                <p className={styles.muted}>{shipping.email}</p>
              </div>

              <div className={styles.reviewSection}>
                <h3 className={styles.reviewSubtitle}>Payment</h3>
                <p>{payment.method === 'card' ? 'Credit / Debit Card' : payment.method === 'cash_on_delivery' ? 'Cash on Delivery' : 'PayPal'}</p>
              </div>

              <div className={styles.reviewSection}>
                <h3 className={styles.reviewSubtitle}>Items ({itemCount})</h3>
                {items.map((item) => (
                  <div key={item._id} className={styles.reviewItem}>
                    <span>{item.name} × {item.quantity}</span>
                    <span>{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              {/* Stripe */}
              {payment.method === 'card' && (
                <div className={styles.reviewSection} style={{ borderTop: '1px solid #e2e8f0', paddingTop: '20px', marginTop: '20px' }}>
                  <h3 className={styles.reviewSubtitle} style={{ marginBottom: '15px' }}>Enter Card Details</h3>
                  <div className={styles.simulatedNote} style={{ marginBottom: '15px' }}>
                    🔒 Secure Payment powered by Stripe
                  </div>
                  <div style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#fff' }}>
                    <CardElement options={{ style: { base: { fontSize: '16px', color: '#1f2937', '::placeholder': { color: '#9ca3af' } }, invalid: { color: '#ef4444' } } }} />
                  </div>
                </div>
              )}

              {payment.method === 'paypal' && (
                <div className={styles.reviewSection} style={{ borderTop: '1px solid #e2e8f0', paddingTop: '20px', marginTop: '20px' }}>
                   <h3 className={styles.reviewSubtitle} style={{ marginBottom: '15px' }}>Pay with PayPal</h3>
                   
                   {process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID === 'test' ? (
                     <Button 
                       onClick={async () => {
                         setPlacing(true);
                         try {
                           const piRes = await fetch('/api/payment', {
                             method: 'POST',
                             headers: { 'Content-Type': 'application/json' },
                             body: JSON.stringify({ amount: total, provider: 'paypal' }),
                           });
                           const piData = await piRes.json();
                           if (!piRes.ok) throw new Error(piData.error);

                           const res = await fetch('/api/orders', {
                             method: 'POST',
                             headers: { 'Content-Type': 'application/json' },
                             body: JSON.stringify({
                               items: items.map((i) => ({ productId: i._id, quantity: i.quantity })),
                               shippingAddress: shipping,
                               paymentMethod: 'paypal',
                               paymentIntentId: piData.payPalOrderId,
                               guestEmail: !user ? shipping.email : undefined,
                             }),
                           });
                     
                           const dbData = await res.json();
                           if (!res.ok) throw new Error(dbData.error);
                     
                           clearCart();
                           toast.success('Mock Order placed successfully!');
                           const orderPath = !user
                             ? `/orders/${dbData.order._id}?guestEmail=${encodeURIComponent(shipping.email)}`
                             : `/orders/${dbData.order._id}`;
                           router.push(orderPath);
                         } catch (err) {
                           toast.error(err.message || 'Failed to save PayPal order');
                           setPlacing(false);
                         }
                       }}
                       style={{ backgroundColor: '#ffc439', color: '#000', width: '100%', fontSize: '1.1rem', fontWeight: 'bold' }}
                       size="lg"
                       loading={placing}
                     >
                       Pay with PayPal
                     </Button>
                   ) : (
                     <PayPalButtons 
                        style={{ layout: "vertical" }}
                        createOrder={async () => {
                          const res = await fetch('/api/payment', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ amount: total, provider: 'paypal' }),
                          });
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.error);
                          return data.payPalOrderId; 
                        }}
                        onApprove={async (data, actions) => {
                          setPlacing(true);
                          try {
                            const res = await fetch('/api/orders', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                items: items.map((i) => ({ productId: i._id, quantity: i.quantity })),
                                shippingAddress: shipping,
                                paymentMethod: 'paypal',
                                paymentIntentId: data.orderID,
                                guestEmail: !user ? shipping.email : undefined,
                              }),
                            });
                            const dbData = await res.json();
                            if (!res.ok) throw new Error(dbData.error);
                            clearCart();
                            toast.success('Order placed successfully with PayPal!');
                            const orderPath = !user
                              ? `/orders/${dbData.order._id}?guestEmail=${encodeURIComponent(shipping.email)}`
                              : `/orders/${dbData.order._id}`;
                            router.push(orderPath);
                          } catch (err) {
                            toast.error(err.message || 'Failed to save PayPal order');
                            setPlacing(false);
                          }
                        }}
                     />
                   )}
                </div>
              )}
            </div>
          )}

          <div className={styles.navBtns}>
            {step > 0 && (
              <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
                ← Back
              </Button>
            )}
            {step < 2 ? (
              <Button onClick={handleNext}>Continue →</Button>
            ) : (
              payment.method === 'paypal' ? null : (
                <Button onClick={handlePlaceOrder} loading={placing} size="lg">
                  Place Order — {formatPrice(total)}
                </Button>
              )
            )}
          </div>
        </div>

        <CartSummary
          subtotal={subtotal}
          shippingCost={shippingCost}
          total={total}
          itemCount={itemCount}
          showCheckout={false}
        />
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <PayPalScriptProvider options={{ "client-id": process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "test", currency: "USD" }}>
      <Elements stripe={stripePromise}>
        <CheckoutContent />
      </Elements>
    </PayPalScriptProvider>
  );
}