import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import {
  Shield,
  X,
  QrCode,
  CreditCard,
  Landmark,
  Banknote,
  CheckCircle,
  AlertCircle,
  Lock,
} from 'lucide-react';

const UPI_APPS = [
  { name: 'GooglePay', suffix: '@okicici' },
  { name: 'PhonePe', suffix: '@ybl' },
  { name: 'Paytm', suffix: '@paytm' },
];

const BANKS = [
  'HDFC Bank',
  'State Bank of India (SBI)',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
];

function formatCardNumber(val) {
  const digits = val.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(val) {
  const digits = val.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

function detectCardBrand(numStr) {
  const digits = numStr.replace(/\s+/g, '');
  if (digits.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(digits)) return 'Mastercard';
  if (/^(60|65|81|82)/.test(digits)) return 'RuPay';
  return 'CARD';
}

const UpiQrGraphic = () => (
  <svg
    viewBox="0 0 100 100"
    width="76"
    height="76"
    style={{ display: 'block', background: '#ffffff', borderRadius: '6px' }}
    aria-label="UPI QR Code"
  >
    <rect x="6" y="6" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="4" />
    <rect x="12" y="12" width="12" height="12" fill="#0d9488" />
    <rect x="70" y="6" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="4" />
    <rect x="76" y="12" width="12" height="12" fill="#0d9488" />
    <rect x="6" y="70" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="4" />
    <rect x="12" y="76" width="12" height="12" fill="#0d9488" />
    <rect x="38" y="8" width="8" height="8" fill="#0f172a" />
    <rect x="52" y="8" width="8" height="8" fill="#0f172a" />
    <rect x="40" y="22" width="12" height="8" fill="#0f172a" />
    <rect x="8" y="38" width="8" height="8" fill="#0f172a" />
    <rect x="22" y="42" width="12" height="8" fill="#0f172a" />
    <rect x="42" y="40" width="16" height="16" fill="#0d9488" />
    <rect x="66" y="38" width="8" height="12" fill="#0f172a" />
    <rect x="82" y="40" width="10" height="8" fill="#0f172a" />
    <rect x="38" y="64" width="10" height="10" fill="#0f172a" />
    <rect x="56" y="62" width="12" height="8" fill="#0f172a" />
    <rect x="74" y="64" width="18" height="8" fill="#0f172a" />
    <rect x="40" y="82" width="16" height="10" fill="#0f172a" />
    <rect x="64" y="80" width="12" height="12" fill="#0f172a" />
    <rect x="82" y="78" width="10" height="14" fill="#0d9488" />
  </svg>
);

export const PaymentModal = ({ isOpen, onClose, doctor, appointmentData, onPaymentSuccess }) => {
  const [activeTab, setActiveTab] = useState('upi');
  const [upiId, setUpiId] = useState('patient@okicici');
  const [cardDetails, setCardDetails] = useState({
    name: 'Rahul Sharma',
    number: '4532 1100 2200 8821',
    expiry: '12/28',
    cvv: '789',
  });
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  const [order, setOrder] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const consultationFee = order?.consultationFee ?? Number(doctor?.consultationFee || 500);
  const platformFee = activeTab === 'clinic' ? 0 : 49;
  const totalAmount = consultationFee + platformFee;

  const isValidUpi = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(upiId.trim());
  const cardDigits = cardDetails.number.replace(/\s+/g, '');
  const isValidCardNum = /^\d{16}$/.test(cardDigits);
  const isValidExpiry = /^(0[1-9]|1[0-2])\/\d{2}$/.test(cardDetails.expiry.trim());
  const isValidCvv = /^\d{3,4}$/.test(cardDetails.cvv.trim());

  useEffect(() => {
    if (!isOpen || !doctor?._id || !appointmentData?.appointmentDate || !appointmentData?.slotTime) {
      setOrder(null);
      setErrorMsg('');
      setProcessingStep('');
      return;
    }

    let cancelled = false;
    const initOrder = async () => {
      setOrderLoading(true);
      setErrorMsg('');
      try {
        const res = await apiFetch('/appointments/payment/create-order', {
          method: 'POST',
          body: JSON.stringify({
            doctorId: doctor._id,
            appointmentDate: appointmentData.appointmentDate,
            startTime: appointmentData.slotTime,
            paymentMode: 'online',
          }),
        });
        if (!cancelled) {
          setOrder(res.order);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err.message || 'Unable to initialize secure payment session.');
        }
      } finally {
        if (!cancelled) {
          setOrderLoading(false);
        }
      }
    };

    initOrder();
    return () => {
      cancelled = true;
    };
  }, [isOpen, doctor?._id, appointmentData?.appointmentDate, appointmentData?.slotTime]);

  if (!isOpen) return null;

  const handleUpiAppSelect = (suffix) => {
    const prefix = (upiId.split('@')[0] || 'patient').replace(/[^a-zA-Z0-9._-]/g, '') || 'patient';
    setUpiId(`${prefix}${suffix}`);
    setErrorMsg('');
  };

  const handlePay = async () => {
    setErrorMsg('');

    if (!order?.orderId) {
      setErrorMsg('Payment order is not initialized yet. Please close and reopen checkout.');
      return;
    }

    if (activeTab === 'upi' && !isValidUpi) {
      setErrorMsg('Please enter a valid UPI ID (e.g., name@okicici).');
      return;
    }

    if (activeTab === 'card') {
      if (!cardDetails.name.trim()) {
        setErrorMsg('Please enter the cardholder name.');
        return;
      }
      if (!isValidCardNum) {
        setErrorMsg('Please enter a valid 16-digit card number.');
        return;
      }
      if (!isValidExpiry) {
        setErrorMsg('Please enter a valid expiry date in MM/YY format.');
        return;
      }
      if (!isValidCvv) {
        setErrorMsg('Please enter a valid 3-digit CVV.');
        return;
      }
    }

    try {
      setProcessingStep(
        activeTab === 'clinic' ? 'Reserving appointment slot...' : 'Verifying payment signature...'
      );

      const verifyRes = await apiFetch('/appointments/payment/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderId: order.orderId,
          method: activeTab,
          upiId: activeTab === 'upi' ? upiId.trim() : undefined,
          card: activeTab === 'card' ? cardDetails : undefined,
          bank: activeTab === 'netbanking' ? selectedBank : undefined,
        }),
      });

      setProcessingStep('Confirming slot & generating pass...');
      const v = verifyRes.verification;

      await onPaymentSuccess({
        paymentOrderId: v.orderId,
        paymentSignature: v.signature,
        paymentMethod: v.paymentMethod,
        paymentStatus: v.paymentStatus,
        transactionId: v.paymentId,
        amount: v.totalAmount,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Payment verification failed. Please check your details and retry.');
    } finally {
      setProcessingStep('');
    }
  };

  return (
    <div className="modal-overlay" onClick={processingStep ? undefined : onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '530px', padding: 0, overflow: 'hidden' }}>
        {/* Top Header */}
        <div style={{
          background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
          color: '#ffffff',
          padding: '1.15rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Shield size={22} color="#ffffff" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.12rem', color: '#ffffff' }}>DoctorP Secure Pay</h3>
              <span style={{ fontSize: '0.72rem', opacity: 0.9 }}>
                HMAC-SHA256 Verified Checkout {order?.orderId ? `• ${order.orderId.slice(0, 16)}` : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(processingStep)}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Doctor & Itemized Fee Breakdown */}
        <div style={{
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
          padding: '1rem 1.5rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>
                Consultation With
              </div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '1rem' }}>
                {doctor?.name}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#0d9488', fontWeight: 600 }}>
                {appointmentData?.appointmentDate} at {appointmentData?.slotTime} • {appointmentData?.consultationMode}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>
                Total Payable
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>
                ₹{totalAmount}
              </div>
            </div>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.78rem',
            color: '#475569',
            borderTop: '1px dashed #cbd5e1',
            paddingTop: '0.5rem',
          }}>
            <span>Doctor Consultation Fee: <strong>₹{consultationFee}</strong></span>
            <span>
              Convenience Fee:{' '}
              {platformFee === 0 ? (
                <strong style={{ color: '#059669' }}>₹0 (Free at Clinic)</strong>
              ) : (
                <strong>₹{platformFee}</strong>
              )}
            </span>
          </div>
        </div>

        {/* Payment Methods Container */}
        <div style={{ padding: '1.35rem 1.5rem' }}>
          {errorMsg && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              borderRadius: '10px',
              padding: '0.7rem 0.9rem',
              marginBottom: '1rem',
              fontSize: '0.84rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Method Tabs */}
          <div style={{
            display: 'flex',
            gap: '0.4rem',
            background: '#f1f5f9',
            padding: '4px',
            borderRadius: '10px',
            marginBottom: '1.2rem',
          }}>
            {[
              { id: 'upi', label: 'UPI / QR', icon: <QrCode size={14} /> },
              { id: 'card', label: 'Cards', icon: <CreditCard size={14} /> },
              { id: 'netbanking', label: 'NetBanking', icon: <Landmark size={14} /> },
              { id: 'clinic', label: 'Pay at Clinic', icon: <Banknote size={14} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMsg('');
                }}
                style={{
                  flex: 1,
                  padding: '0.52rem 0.4rem',
                  border: 'none',
                  background: activeTab === tab.id ? '#ffffff' : 'transparent',
                  color: activeTab === tab.id ? '#0d9488' : '#64748b',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  boxShadow: activeTab === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'var(--transition)',
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: UPI */}
          {activeTab === 'upi' && (
            <div>
              <div style={{
                display: 'flex',
                gap: '1.15rem',
                alignItems: 'center',
                background: '#f0fdfa',
                border: '1px dashed #99f6e4',
                borderRadius: '12px',
                padding: '0.9rem',
                marginBottom: '1.1rem',
              }}>
                <div style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  padding: '5px',
                  borderRadius: '8px',
                  flexShrink: 0,
                }}>
                  <UpiQrGraphic />
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f766e', marginBottom: '2px' }}>
                    Scan & Pay ₹{totalAmount} via UPI
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b', lineHeight: 1.4 }}>
                    Tap an app preset below or enter any valid UPI ID:
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '7px', flexWrap: 'wrap' }}>
                    {UPI_APPS.map((app) => (
                      <button
                        key={app.name}
                        type="button"
                        onClick={() => handleUpiAppSelect(app.suffix)}
                        style={{
                          fontSize: '0.72rem',
                          background: upiId.endsWith(app.suffix) ? '#0d9488' : '#e2e8f0',
                          color: upiId.endsWith(app.suffix) ? '#ffffff' : '#334155',
                          border: 'none',
                          padding: '3px 8px',
                          borderRadius: '5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {app.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <label className="form-label" style={{ fontSize: '0.82rem', margin: 0 }}>UPI ID / VPA</label>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: isValidUpi ? '#059669' : '#dc2626' }}>
                    {isValidUpi ? '✓ Valid VPA Format' : 'Format: name@bank'}
                  </span>
                </div>
                <input
                  type="text"
                  className="form-control"
                  value={upiId}
                  onChange={(e) => {
                    setUpiId(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="yourname@okicici"
                />
              </div>
            </div>
          )}

          {/* TAB 2: Card */}
          {activeTab === 'card' && (
            <div>
              <div className="form-group">
                <label className="form-label" style={{ fontSize: '0.82rem' }}>Cardholder Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={cardDetails.name}
                  onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                  placeholder="Name on Card"
                />
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <label className="form-label" style={{ fontSize: '0.82rem', margin: 0 }}>Card Number</label>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#e0f2fe', color: '#0369a1', padding: '1px 6px', borderRadius: '4px' }}>
                    {detectCardBrand(cardDetails.number)}
                  </span>
                </div>
                <input
                  type="text"
                  className="form-control"
                  value={cardDetails.number}
                  onChange={(e) => setCardDetails({ ...cardDetails, number: formatCardNumber(e.target.value) })}
                  placeholder="4532 1100 2200 8821"
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.82rem' }}>Expiry (MM/YY)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={cardDetails.expiry}
                    onChange={(e) => setCardDetails({ ...cardDetails, expiry: formatExpiry(e.target.value) })}
                    placeholder="MM/YY"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.82rem' }}>CVV</label>
                  <input
                    type="password"
                    maxLength={4}
                    className="form-control"
                    value={cardDetails.cvv}
                    onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    placeholder="•••"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: NetBanking */}
          {activeTab === 'netbanking' && (
            <div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                {BANKS.map((bank) => {
                  const short = bank.split(' ')[0];
                  const active = selectedBank === bank;
                  return (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setSelectedBank(bank)}
                      style={{
                        padding: '0.4rem 0.75rem',
                        borderRadius: '8px',
                        border: active ? '1px solid #0d9488' : '1px solid #e2e8f0',
                        background: active ? '#ccfbf1' : '#ffffff',
                        color: active ? '#0f766e' : '#475569',
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                      }}
                    >
                      {short}
                    </button>
                  );
                })}
              </div>
              <div className="form-group">
                <label className="form-label" style={{ fontSize: '0.82rem' }}>Select Bank</label>
                <select
                  className="form-select"
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                >
                  {BANKS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* TAB 4: Pay At Clinic */}
          {activeTab === 'clinic' && (
            <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '10px', border: '1px solid #bbf7d0', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#15803d', fontWeight: 700, marginBottom: '4px' }}>
                <CheckCircle size={18} />
                <span>Zero Online Payment & ₹0 Convenience Fee</span>
              </div>
              <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
                Your slot will be reserved immediately under pending confirmation. Pay <strong>₹{consultationFee}</strong> in cash or UPI at the clinic reception during check-in.
              </p>
            </div>
          )}

          {/* Submit Pay Button */}
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={handlePay}
            disabled={orderLoading || Boolean(processingStep) || !order?.orderId}
            style={{ padding: '0.85rem', marginTop: '0.25rem' }}
          >
            {orderLoading ? (
              <span>Initializing Secure Session...</span>
            ) : processingStep ? (
              <span>{processingStep}</span>
            ) : (
              <>
                <Lock size={16} />
                <span>
                  {activeTab === 'clinic'
                    ? `Reserve Slot & Pay ₹${consultationFee} at Clinic`
                    : `Pay ₹${totalAmount} Securely`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
