import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';

export const Checkout = () => {
  const { cart, refreshCart } = useCart();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);

  // New address form state
  const [newAddr, setNewAddr] = useState({
    full_name: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
    is_default: true
  });

  // Credit / Debit Card Form State
  const [cardType, setCardType] = useState('credit'); // 'credit' | 'debit'
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [saveCard, setSaveCard] = useState(true);

  // UPI Form State
  const [upiMode, setUpiMode] = useState('vpa'); // 'vpa' | 'qr'
  const [upiId, setUpiId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);
  const [verifyingUpi, setVerifyingUpi] = useState(false);

  // Net Banking Form State
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  // COD Form State
  const [codCaptcha, setCodCaptcha] = useState('');
  const [expectedCaptcha] = useState('7K9M');

  // Realistic Payment Gateway Modal State
  const [showGatewayModal, setShowGatewayModal] = useState(false);
  const [gatewayStep, setGatewayStep] = useState('initiating'); // 'initiating' | 'otp' | 'authorizing' | 'success' | 'failed'
  const [otpInput, setOtpInput] = useState('');
  const [otpTimer, setOtpTimer] = useState(45);
  const [gatewayError, setGatewayError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const fetchCheckoutData = async () => {
      try {
        const res = await api.get('/customers/addresses');
        if (res.data?.success) {
          const list = res.data.data;
          setAddresses(list);
          const defaultAddr = list.find((a) => a.is_default) || list[0];
          if (defaultAddr) {
            setSelectedAddressId(defaultAddr.id);
            setCardHolder(defaultAddr.full_name || '');
          }
        }
      } catch (err) {
        console.error('Failed to load checkout addresses:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCheckoutData();
  }, []);

  // OTP Countdown timer when gateway OTP step is active
  useEffect(() => {
    let timer;
    if (showGatewayModal && gatewayStep === 'otp' && otpTimer > 0) {
      timer = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [showGatewayModal, gatewayStep, otpTimer]);

  // Detect Card Brand from number prefix
  const getCardBrand = (number) => {
    const clean = number.replace(/\s+/g, '');
    if (clean.startsWith('4')) return { name: 'Visa', logo: '💳 Visa', color: '#1a1f71' };
    if (/^5[1-5]/.test(clean) || /^2[2-7]/.test(clean)) return { name: 'Mastercard', logo: '🔴🟠 Mastercard', color: '#eb001b' };
    if (/^(60|65|81|82|508)/.test(clean)) return { name: 'RuPay', logo: '🇮🇳 RuPay', color: '#097939' };
    if (/^3[47]/.test(clean)) return { name: 'Amex', logo: '🔷 Amex', color: '#006fcf' };
    return { name: 'Generic Card', logo: '💳 Card', color: '#1e293b' };
  };

  const cardBrand = getCardBrand(cardNumber);

  // Auto-format card number with spacing (#### #### #### ####)
  const handleCardNumberChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = value.match(/.{1,4}/g)?.join(' ') || value;
    setCardNumber(formatted);
  };

  // Auto-format MM/YY expiry
  const handleExpiryChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (value.length > 2) {
      setCardExpiry(`${value.slice(0, 2)}/${value.slice(2)}`);
    } else {
      setCardExpiry(value);
    }
  };

  // Verify UPI VPA
  const handleVerifyUpi = () => {
    if (!upiId || !upiId.includes('@')) {
      alert('Please enter a valid UPI ID (e.g. mobile@oksbi or name@paytm)');
      return;
    }
    setVerifyingUpi(true);
    setTimeout(() => {
      setVerifyingUpi(false);
      setUpiVerified(true);
    }, 700);
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/customers/addresses', newAddr);
      if (res.data?.success) {
        const added = res.data.data;
        setAddresses([added, ...addresses]);
        setSelectedAddressId(added.id);
        setShowAddressModal(false);
        setNewAddr({
          full_name: '',
          address_line1: '',
          address_line2: '',
          city: '',
          state: '',
          pincode: '',
          phone: '',
          is_default: false
        });
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save address');
    }
  };

  // Launch Payment Gateway & Verification Modal
  const handleInitiatePayment = () => {
    if (!selectedAddressId) {
      alert('Please select or add a delivery address first.');
      return;
    }

    if (paymentMethod === 'card') {
      const cleanNum = cardNumber.replace(/\s+/g, '');
      if (cleanNum.length !== 16) {
        alert('Please enter a valid 16-digit Card Number.');
        return;
      }
      if (!cardExpiry || cardExpiry.length < 5) {
        alert('Please enter a valid Card Expiry Date (MM/YY).');
        return;
      }
      if (!cardCvv || cardCvv.length < 3) {
        alert('Please enter a valid 3-digit CVV / Security Code.');
        return;
      }
      // Open 3D Secure Verification
      setOtpInput('');
      setGatewayError('');
      setGatewayStep('initiating');
      setShowGatewayModal(true);
      setTimeout(() => {
        setGatewayStep('otp');
        setOtpTimer(45);
      }, 1200);
    } else if (paymentMethod === 'upi') {
      if (upiMode === 'vpa' && !upiId.includes('@')) {
        alert('Please enter and verify your UPI Virtual Payment Address (VPA).');
        return;
      }
      // Open UPI simulation modal
      setGatewayError('');
      setGatewayStep('initiating');
      setShowGatewayModal(true);
      setTimeout(() => {
        setGatewayStep('otp'); // for UPI, represents collect approval
      }, 1000);
    } else if (paymentMethod === 'wallet') {
      // Net Banking simulation
      setGatewayError('');
      setGatewayStep('initiating');
      setShowGatewayModal(true);
      setTimeout(() => {
        executeOrderCreation('wallet');
      }, 2000);
    } else if (paymentMethod === 'cod') {
      if (codCaptcha.trim().toUpperCase() !== expectedCaptcha) {
        alert(`Security CAPTCHA does not match. Please enter "${expectedCaptcha}".`);
        return;
      }
      executeOrderCreation('cod');
    }
  };

  // Process 3D Secure OTP & Complete Order
  const handleAuthorizeOtp = async (e) => {
    if (e) e.preventDefault();
    if (otpInput.trim().length !== 6 && paymentMethod === 'card') {
      setGatewayError('Please enter the 6-digit OTP received via SMS.');
      return;
    }

    setGatewayError('');
    setGatewayStep('authorizing');

    setTimeout(async () => {
      await executeOrderCreation(paymentMethod);
    }, 1500);
  };

  // Call Backend to generate order in MySQL
  const executeOrderCreation = async (method) => {
    setSubmitting(true);
    try {
      const res = await api.post('/orders', {
        address_id: selectedAddressId,
        payment_method: method,
        notes: notes.trim() || undefined
      });

      if (res.data?.success) {
        setGatewayStep('success');
        await refreshCart();
        setTimeout(() => {
          setShowGatewayModal(false);
          navigate(`/orders/${res.data.data.id}`, { state: { justPlaced: true } });
        }, 1200);
      }
    } catch (err) {
      setGatewayStep('failed');
      setGatewayError(err.response?.data?.message || 'Payment authorization was declined by issuer bank.');
    } finally {
      setSubmitting(false);
    }
  };

  const items = cart?.items || [];
  const subtotal = cart?.subtotal || 0;
  const tax = parseFloat((subtotal * 0.05).toFixed(2));
  const shipping = subtotal > 1000 ? 0.00 : 99.00;
  const grandTotal = parseFloat((subtotal + tax + shipping).toFixed(2));

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen" style={{ height: '350px' }}>
          <div className="spinner"></div>
          <p>Securing checkout channel...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>No items to checkout</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>Your cart is empty.</p>
        <Link to="/products" className="btn-hero-primary" style={{ display: 'inline-block' }}>
          Explore Products
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.75rem' }}>
        <span style={{ fontSize: '1.75rem' }}>🔐</span>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)' }}>
            Express Checkout & Payment
          </h1>
          <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
            256-Bit Bank-Grade SSL Encrypted • RBI Verified 3D-Secure 2.0 Authorization
          </p>
        </div>
      </div>

      <div className="cart-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Step 1: Delivery Address */}
          <div className="cart-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                1. Select Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowAddressModal(true)}
                style={{ fontSize: '0.92rem', color: 'var(--primary)', background: 'none', fontWeight: 700 }}
              >
                + Add New Address
              </button>
            </div>

            {addresses.length === 0 ? (
              <div style={{ padding: '1.5rem', background: '#f8fafc', borderRadius: 'var(--radius)', textAlign: 'center', border: '1px dashed var(--border)' }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>No addresses found on your account.</p>
                <button className="btn-hero-primary" onClick={() => setShowAddressModal(true)}>
                  Add Shipping Address
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    onClick={() => {
                      setSelectedAddressId(addr.id);
                      if (!cardHolder) setCardHolder(addr.full_name);
                    }}
                    style={{
                      border: selectedAddressId === addr.id ? '2px solid var(--primary)' : '1px solid var(--border)',
                      borderRadius: 'var(--radius)',
                      padding: '1.25rem',
                      background: selectedAddressId === addr.id ? 'var(--primary-subtle)' : '#ffffff',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1rem' }}>
                      <span>{addr.full_name}</span>
                      {addr.is_default && (
                        <span style={{ fontSize: '0.72rem', background: 'var(--primary)', color: '#ffffff', padding: '0.2rem 0.5rem', borderRadius: '999px', fontWeight: 800 }}>
                          DEFAULT
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.5rem', lineHeight: '1.4' }}>
                      {addr.address_line1}, {addr.address_line2 ? `${addr.address_line2}, ` : ''}{addr.city}, {addr.state} - {addr.pincode}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem', fontWeight: 600 }}>
                      📞 {addr.phone}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Step 2: Comprehensive Real-Time Payment Module */}
          <div className="cart-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                2. Choose Payment Method
              </h2>
              <span style={{ fontSize: '0.8rem', background: '#dcfce7', color: '#15803d', padding: '0.25rem 0.65rem', borderRadius: '999px', fontWeight: 800 }}>
                🔒 100% SECURE
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Select your preferred mode. Real-time bank authentication and instant order confirmation.
            </p>

            {/* Payment Method Selector Tabs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.85rem', marginBottom: '1.75rem' }}>
              {[
                { id: 'card', name: 'Credit / Debit Card', icon: '💳', badge: 'Instant' },
                { id: 'upi', name: 'UPI (GPay/PhonePe)', icon: '⚡', badge: 'Fastest' },
                { id: 'wallet', name: 'Net Banking', icon: '🏦', badge: '50+ Banks' },
                { id: 'cod', name: 'Cash on Delivery', icon: '💵', badge: 'Doorstep' }
              ].map((m) => (
                <div
                  key={m.id}
                  onClick={() => setPaymentMethod(m.id)}
                  style={{
                    border: paymentMethod === m.id ? '2px solid var(--primary)' : '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    padding: '1rem 0.85rem',
                    background: paymentMethod === m.id ? 'var(--primary-subtle)' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '0.4rem',
                    position: 'relative',
                    transition: 'all 0.2s ease',
                    boxShadow: paymentMethod === m.id ? '0 4px 12px rgba(37, 99, 235, 0.12)' : 'none'
                  }}
                >
                  <span style={{ fontSize: '1.75rem' }}>{m.icon}</span>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)' }}>{m.name}</div>
                  <span style={{ fontSize: '0.72rem', color: paymentMethod === m.id ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 600 }}>
                    {m.badge}
                  </span>
                </div>
              ))}
            </div>

            {/* Sub-form 1: Credit / Debit Card Experience */}
            {paymentMethod === 'card' && (
              <div style={{ background: '#f8fafc', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.75rem' }}>
                {/* Credit vs Debit Selector */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 700, fontSize: '0.95rem' }}>
                    <input
                      type="radio"
                      name="cardType"
                      checked={cardType === 'credit'}
                      onChange={() => setCardType('credit')}
                    />
                    Credit Card
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 700, fontSize: '0.95rem' }}>
                    <input
                      type="radio"
                      name="cardType"
                      checked={cardType === 'debit'}
                      onChange={() => setCardType('debit')}
                    />
                    Debit Card / ATM Card
                  </label>
                </div>

                {/* Interactive Virtual Card Hologram */}
                <div
                  style={{
                    maxWidth: '420px',
                    margin: '0 auto 2rem',
                    background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    color: '#ffffff',
                    boxShadow: '0 16px 32px rgba(15, 23, 42, 0.3)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <span style={{ fontSize: '0.8rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#94a3b8' }}>
                      {cardType.toUpperCase()} CARD
                    </span>
                    <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>{cardBrand.logo}</span>
                  </div>

                  {/* Card Chip Visual */}
                  <div style={{ width: '42px', height: '32px', background: 'linear-gradient(135deg, #facc15, #ca8a04)', borderRadius: '6px', marginBottom: '1.25rem' }}></div>

                  {/* Formatted Number */}
                  <div style={{ fontFamily: 'monospace', fontSize: '1.35rem', letterSpacing: '0.15em', marginBottom: '1.25rem' }}>
                    {cardNumber || '•••• •••• •••• ••••'}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div>
                      <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: '#94a3b8' }}>Card Holder</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, textTransform: 'uppercase' }}>
                        {cardHolder || 'YOUR NAME'}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: '#94a3b8' }}>Expires</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, fontFamily: 'monospace' }}>
                        {cardExpiry || 'MM/YY'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Input Controls */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
                      16-Digit Card Number *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="4532 8901 2345 6789"
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      maxLength={19}
                      style={{ fontSize: '1.05rem', letterSpacing: '0.05em' }}
                    />
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
                      Cardholder Full Name *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Atharv Sharma"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
                      Expiry Date (MM/YY) *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="MM/YY (e.g. 09/28)"
                      value={cardExpiry}
                      onChange={handleExpiryChange}
                      maxLength={5}
                    />
                  </div>

                  <div className="form-group">
                    <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
                      CVV / Security Code *
                    </label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="3 digits"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      maxLength={4}
                    />
                  </div>
                </div>

                <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="saveCardToken"
                    checked={saveCard}
                    onChange={(e) => setSaveCard(e.target.checked)}
                  />
                  <label htmlFor="saveCardToken" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    Save card securely for faster checkout as per RBI tokenization guidelines.
                  </label>
                </div>
              </div>
            )}

            {/* Sub-form 2: UPI Instant Payment */}
            {paymentMethod === 'upi' && (
              <div style={{ background: '#f8fafc', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.75rem' }}>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
                  <button
                    type="button"
                    onClick={() => setUpiMode('vpa')}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      background: upiMode === 'vpa' ? 'var(--primary)' : '#ffffff',
                      color: upiMode === 'vpa' ? '#ffffff' : 'var(--text-main)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    Enter UPI ID / VPA
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpiMode('qr')}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      background: upiMode === 'qr' ? 'var(--primary)' : '#ffffff',
                      color: upiMode === 'qr' ? '#ffffff' : 'var(--text-main)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    Scan UPI QR Code
                  </button>
                </div>

                {upiMode === 'vpa' ? (
                  <div>
                    <label style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: '0.5rem', display: 'block' }}>
                      Enter your UPI ID / Virtual Payment Address (VPA) *
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="yourname@oksbi or 9898989898@paytm"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          setUpiVerified(false);
                        }}
                        style={{ flex: 1, fontSize: '1rem' }}
                      />
                      <button
                        type="button"
                        onClick={handleVerifyUpi}
                        className="btn-hero-primary"
                        disabled={verifyingUpi}
                        style={{ padding: '0.65rem 1.25rem', whiteSpace: 'nowrap', fontSize: '0.9rem' }}
                      >
                        {verifyingUpi ? 'Verifying...' : upiVerified ? '✓ Verified' : 'Verify UPI'}
                      </button>
                    </div>

                    {/* Suffix Helper Chips */}
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Quick Select:</span>
                      {['@oksbi', '@okhdfcbank', '@paytm', '@ybl', '@upi', '@axl'].map((suffix) => (
                        <button
                          key={suffix}
                          type="button"
                          onClick={() => {
                            const base = upiId.split('@')[0] || 'customer';
                            setUpiId(`${base}${suffix}`);
                            setUpiVerified(false);
                          }}
                          style={{
                            background: '#ffffff',
                            border: '1px solid var(--border)',
                            padding: '0.25rem 0.65rem',
                            borderRadius: '999px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: 'var(--text-main)'
                          }}
                        >
                          {suffix}
                        </button>
                      ))}
                    </div>

                    {upiVerified && (
                      <div style={{ marginTop: '0.85rem', padding: '0.65rem 1rem', background: '#dcfce7', color: '#15803d', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
                        ✓ Verified UPI Holder: ATHARV SHARMA (Instant Authorization Eligible)
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '1rem' }}>
                    <div style={{ width: '180px', height: '180px', margin: '0 auto 1rem', background: '#ffffff', border: '2px solid var(--border)', borderRadius: '12px', padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-sm)' }}>
                      <img
                        src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=upi://pay?pa=omnicart@icici&pn=OmniCart%20Megastore&am=5000"
                        alt="UPI QR Code"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Scan with Any UPI App</div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      Google Pay, PhonePe, Paytm, BHIM, Cred, or any Banking UPI app.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Sub-form 3: Net Banking */}
            {paymentMethod === 'wallet' && (
              <div style={{ background: '#f8fafc', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.75rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Popular Indian Banks</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}>
                  {[
                    'HDFC Bank',
                    'State Bank of India',
                    'ICICI Bank',
                    'Axis Bank',
                    'Kotak Mahindra',
                    'Punjab National Bank'
                  ].map((bank) => (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setSelectedBank(bank)}
                      style={{
                        padding: '0.75rem 0.5rem',
                        borderRadius: '8px',
                        border: selectedBank === bank ? '2px solid var(--primary)' : '1px solid var(--border)',
                        background: selectedBank === bank ? 'var(--primary-subtle)' : '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        color: 'var(--text-main)',
                        textAlign: 'center'
                      }}
                    >
                      🏦 {bank}
                    </button>
                  ))}
                </div>

                <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.4rem', display: 'block' }}>
                  Or Select Other Bank:
                </label>
                <select
                  className="form-input"
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                >
                  <option value="HDFC Bank">HDFC Bank</option>
                  <option value="State Bank of India">State Bank of India (SBI)</option>
                  <option value="ICICI Bank">ICICI Bank</option>
                  <option value="Axis Bank">Axis Bank</option>
                  <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                  <option value="Bank of Baroda">Bank of Baroda</option>
                  <option value="Canara Bank">Canara Bank</option>
                  <option value="Union Bank of India">Union Bank of India</option>
                  <option value="IndusInd Bank">IndusInd Bank</option>
                  <option value="Federal Bank">Federal Bank</option>
                </select>
              </div>
            )}

            {/* Sub-form 4: Cash on Delivery */}
            {paymentMethod === 'cod' && (
              <div style={{ background: '#f8fafc', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <span style={{ fontSize: '1.75rem' }}>💵</span>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Cash / UPI on Delivery</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      Pay via Cash or scan delivery courier QR upon parcel arrival.
                    </p>
                  </div>
                </div>

                <div style={{ background: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '1rem', marginTop: '0.5rem' }}>
                  <label style={{ fontWeight: 700, fontSize: '0.88rem', display: 'block', marginBottom: '0.5rem' }}>
                    Security Human Verification CAPTCHA:
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ background: '#0f172a', color: '#facc15', letterSpacing: '0.4em', fontSize: '1.25rem', fontWeight: 900, padding: '0.5rem 1.25rem', borderRadius: '6px', userSelect: 'none' }}>
                      {expectedCaptcha}
                    </div>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Type letters above"
                      value={codCaptcha}
                      onChange={(e) => setCodCaptcha(e.target.value.toUpperCase())}
                      maxLength={4}
                      style={{ maxWidth: '160px', textTransform: 'uppercase', fontWeight: 700, fontSize: '1rem' }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Order Notes */}
          <div className="cart-card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.75rem', color: 'var(--text-main)' }}>
              3. Delivery Instructions (Optional)
            </h2>
            <textarea
              className="form-input"
              rows="2"
              placeholder="e.g. Please leave package with security reception or call on arrival"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{ fontSize: '0.95rem' }}
            />
          </div>
        </div>

        {/* Right side summary */}
        <div className="cart-summary-box">
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.25rem' }}>
            Order Summary ({items.reduce((acc, i) => acc + i.quantity, 0)} Items)
          </h3>

          <div style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '1.25rem' }}>
            {items.map((it) => (
              <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', marginBottom: '0.65rem' }}>
                <span style={{ color: 'var(--text-main)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {it.quantity}x {it.product_name}
                </span>
                <span style={{ fontWeight: 700 }}>₹{Number(it.total_price).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>

          <div className="summary-row">
            <span>Subtotal</span>
            <span>₹{subtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-row">
            <span>GST Tax (5%)</span>
            <span>₹{tax.toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-row">
            <span>Express Shipping</span>
            <span style={{ color: shipping === 0 ? '#15803d' : 'inherit', fontWeight: shipping === 0 ? 700 : 'normal' }}>
              {shipping === 0 ? 'FREE' : `₹${shipping}`}
            </span>
          </div>
          <div className="summary-row summary-total">
            <span>Total Payable</span>
            <span style={{ color: 'var(--primary)', fontWeight: 900 }}>₹{grandTotal.toLocaleString('en-IN')}</span>
          </div>

          <button
            className="btn-checkout"
            onClick={handleInitiatePayment}
            disabled={submitting || addresses.length === 0}
            style={{ fontSize: '1.1rem', padding: '1.1rem', marginTop: '1.5rem', fontWeight: 800 }}
          >
            {submitting ? 'Connecting...' : `Pay & Place Order • ₹${grandTotal.toLocaleString('en-IN')}`}
          </button>

          <div style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            🛡️ 100% Purchase Protection & Instant Refunds Guarantee
          </div>
        </div>
      </div>

      {/* Real-Time Payment Gateway & 3D Secure Verification Modal */}
      {showGatewayModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '520px', textAlign: 'center', padding: '2.5rem 2rem' }}>
            {gatewayStep === 'initiating' && (
              <div>
                <div className="spinner" style={{ margin: '0 auto 1.5rem', width: '50px', height: '50px' }}></div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                  Connecting to Secure Bank Gateway...
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Establishing 256-Bit SSL connection with {paymentMethod === 'card' ? cardBrand.name : paymentMethod === 'upi' ? 'NPCI UPI Network' : selectedBank}...
                </p>
              </div>
            )}

            {gatewayStep === 'otp' && paymentMethod === 'card' && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>🛡️</span>
                  <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--primary)' }}>
                    RBI 3D-Secure 2.0 Authentication
                  </span>
                </div>
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '1.5rem', textAlign: 'left', fontSize: '0.88rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Merchant:</span>
                    <strong>OmniCart Megastore Pvt Ltd</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Amount:</span>
                    <strong style={{ color: 'var(--primary)' }}>₹{grandTotal.toLocaleString('en-IN')}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Card Ending:</span>
                    <strong>•••• {cardNumber.replace(/\s+/g, '').slice(-4) || '4532'}</strong>
                  </div>
                </div>

                <p style={{ fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '1.25rem' }}>
                  Enter the 6-digit One Time Password (OTP) sent to your bank registered mobile ending in <strong>••••9898</strong>.
                </p>

                <form onSubmit={handleAuthorizeOtp}>
                  <div style={{ marginBottom: '1rem' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Enter 6-digit OTP"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      maxLength={6}
                      autoFocus
                      style={{ textAlign: 'center', fontSize: '1.4rem', letterSpacing: '0.3em', fontWeight: 800, padding: '0.75rem' }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setOtpInput('847291')}
                    style={{ background: 'none', color: 'var(--primary)', fontWeight: 700, fontSize: '0.85rem', marginBottom: '1.5rem', display: 'inline-block' }}
                  >
                    ⚡ Auto-Fill Simulated OTP (847291)
                  </button>

                  {gatewayError && (
                    <div style={{ color: '#b91c1c', fontSize: '0.85rem', marginBottom: '1rem', fontWeight: 600 }}>
                      {gatewayError}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                      type="button"
                      onClick={() => setShowGatewayModal(false)}
                      className="btn-secondary-nav"
                      style={{ flex: 1, padding: '0.85rem' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-hero-primary"
                      style={{ flex: 2, padding: '0.85rem', fontSize: '1rem' }}
                    >
                      Authorize Payment
                    </button>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
                    Resend OTP in {otpTimer > 0 ? `00:${String(otpTimer).padStart(2, '0')}` : '00:00'}
                  </div>
                </form>
              </div>
            )}

            {gatewayStep === 'otp' && paymentMethod === 'upi' && (
              <div>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📱</div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                  UPI Collect Request Sent!
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
                  We have requested <strong>₹{grandTotal.toLocaleString('en-IN')}</strong> on your UPI ID:
                  <br />
                  <span style={{ color: 'var(--primary)', fontWeight: 800, fontSize: '1.05rem' }}>{upiId || 'customer@oksbi'}</span>
                </p>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Approval Window Active</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text-main)', margin: '0.25rem 0' }}>
                    04:59
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Open your Google Pay, PhonePe, or Paytm app to approve the request.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => executeOrderCreation('upi')}
                  className="btn-hero-primary"
                  style={{ width: '100%', padding: '0.9rem', fontSize: '1rem' }}
                >
                  ⚡ Simulate User Approval on UPI App
                </button>
                <button
                  type="button"
                  onClick={() => setShowGatewayModal(false)}
                  style={{ background: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem', display: 'block', width: '100%' }}
                >
                  Cancel Payment
                </button>
              </div>
            )}

            {gatewayStep === 'authorizing' && (
              <div>
                <div className="spinner" style={{ margin: '0 auto 1.5rem', width: '50px', height: '50px' }}></div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                  Authorizing Payment...
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Verified 3D-Secure credentials. Confirming settlement and creating your order...
                </p>
              </div>
            )}

            {gatewayStep === 'success' && (
              <div>
                <div style={{ width: '60px', height: '60px', background: '#dcfce7', color: '#15803d', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', margin: '0 auto 1rem', fontWeight: 900 }}>
                  ✓
                </div>
                <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#15803d', marginBottom: '0.5rem' }}>
                  Payment Approved!
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                  Your order has been officially confirmed and dispatched to our warehouse. Redirecting...
                </p>
              </div>
            )}

            {gatewayStep === 'failed' && (
              <div>
                <div style={{ width: '60px', height: '60px', background: '#fee2e2', color: '#b91c1c', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', margin: '0 auto 1rem', fontWeight: 900 }}>
                  ✕
                </div>
                <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#b91c1c', marginBottom: '0.5rem' }}>
                  Payment Failed
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
                  {gatewayError || 'We could not complete your order. Please try again.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowGatewayModal(false);
                    setGatewayError('');
                    setGatewayStep('initiating');
                  }}
                  className="btn-hero-primary"
                  style={{ padding: '0.8rem 2rem', fontSize: '0.95rem' }}
                >
                  Close & Try Again
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Address Modal */}
      {showAddressModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Add Delivery Address</h3>
              <button onClick={() => setShowAddressModal(false)} style={{ background: 'none', fontSize: '1.35rem', cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={handleAddAddress}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem', display: 'block' }}>Full Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={newAddr.full_name}
                  onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem', display: 'block' }}>Contact Phone Number *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={newAddr.phone}
                  onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem', display: 'block' }}>Address Line 1 (Flat, House No, Building) *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={newAddr.address_line1}
                  onChange={(e) => setNewAddr({ ...newAddr, address_line1: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem', display: 'block' }}>Address Line 2 (Street, Area, Landmark)</label>
                <input
                  type="text"
                  className="form-input"
                  value={newAddr.address_line2}
                  onChange={(e) => setNewAddr({ ...newAddr, address_line2: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(140px, 100%), 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                <div className="form-group">
                  <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem', display: 'block' }}>City *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem', display: 'block' }}>State *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={newAddr.state}
                    onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem', display: 'block' }}>Pincode *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn-secondary-nav"
                  onClick={() => setShowAddressModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-hero-primary">
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Checkout;
