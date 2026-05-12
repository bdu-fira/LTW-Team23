import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api/api';
const BANK_CONFIG = {
    BANK_ID: 'MB',
    ACCOUNT_NO: '9106032006',
    ACCOUNT_NAME: 'LY THANH TAM'
};

const CartDrawer = ({ isOpen, onClose, cartItems, onUpdateQty, onRemove, onOpenAuth }) => {
    const { currentUser } = useAuth();
    const [promoCode, setPromoCode] = useState('');
    const [promoMsg, setPromoMsg] = useState({ text: '', type: '' });
    const [appliedPromo, setAppliedPromo] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('cod');
    const [loading, setLoading] = useState(false);
    const [qrModal, setQrModal] = useState({ open: false, url: '', amount: 0, note: '', orderData: null });
    const [successModal, setSuccessModal] = useState({ open: false, orderNumber: '', total: 0 });
    const [checkoutStep, setCheckoutStep] = useState('cart'); // 'cart' or 'confirm'
    const [allPromos, setAllPromos] = useState([]);
    const [showVoucherModal, setShowVoucherModal] = useState(false);
    const [userAddresses, setUserAddresses] = useState([]);
    const [selectedAddressId, setSelectedAddressId] = useState(null);
    const [loadingAddresses, setLoadingAddresses] = useState(false);
    // SCRUM-35/36: Proof upload state
    const [proofModal, setProofModal] = useState({ open: false, orderId: null, orderNumber: '' });
    const [proofFile, setProofFile] = useState(null);
    const [proofUploading, setProofUploading] = useState(false);
    const [proofProgress, setProofProgress] = useState(0);
    const [proofDone, setProofDone] = useState(false);

    const subtotal = cartItems.reduce((s, i) => s + i.price * (i.qty || 1), 0);
    const shippingFee = cartItems.length > 0 ? 15000 : 0;
    const discount = appliedPromo ? appliedPromo.discount_amount : 0;
    const total = Math.max(0, subtotal + shippingFee - discount);

    const fetchUserAddresses = async () => {
        if (!currentUser) return;
        setLoadingAddresses(true);
        try {
            const res = await fetch(`${API_URL}/user/${currentUser.id}/addresses`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                setUserAddresses(data);
                const defaultAddr = data.find(a => a.is_default === 1);
                if (defaultAddr) setSelectedAddressId(defaultAddr.address_id);
                else if (data.length > 0) setSelectedAddressId(data[0].address_id);
            }
        } catch (e) {
            console.error('Lỗi tải địa chỉ:', e);
        } finally {
            setLoadingAddresses(false);
        }
    };

    // ===== Fetch All Promos =====
    useEffect(() => {
        if (isOpen) {
            if (currentUser && checkoutStep === 'confirm') {
                fetchUserAddresses();
            }
            const fetchPromos = async () => {
                try {
                    const res = await fetch(`${API_URL}/promotions`, {
                        headers: { 'ngrok-skip-browser-warning': 'true' }
                    });
                    const data = await res.json();
                    setAllPromos(Array.isArray(data) ? data : []);
                } catch (e) {
                    console.error('Lỗi tải voucher:', e);
                }
            };
            fetchPromos();
        }
    }, [isOpen]);

    // ===== Apply Promo =====
    const handleApplyPromo = async (codeOverride) => {
        if (!currentUser) { onOpenAuth('login'); return; }
        const code = (codeOverride || promoCode).trim().toUpperCase();
        if (!code) return;
        try {
            const res = await fetch(`${API_URL}/promotions/validate`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true'
                },
                body: JSON.stringify({
                    promo_code: code,
                    order_amount: subtotal,
                    cart_items: cartItems.map(i => ({ id: i.product_id, price: i.price, quantity: i.qty, category_id: i.category_id }))
                })
            });
            const data = await res.json();
            if (data.success) {
                setAppliedPromo(data);
                setPromoMsg({ text: `Giảm ${Number(data.discount_amount).toLocaleString()}đ!`, type: 'success' });
                setShowVoucherModal(false);
            } else {
                setAppliedPromo(null);
                setPromoMsg({ text: data.error || 'Mã không hợp lệ', type: 'error' });
            }
        } catch {
            setPromoMsg({ text: 'Lỗi kiểm tra mã!', type: 'error' });
        }
    };

    // Helper to check if a voucher is applicable
    const checkVoucherStatus = (promo) => {
        if (subtotal < Number(promo.min_order_amount)) {
            return { ok: false, reason: `Mua thêm ${(Number(promo.min_order_amount) - subtotal).toLocaleString()}đ để nhận ưu đãi` };
        }
        
        if (promo.target_type !== 'all' && promo.target_ids) {
            const ids = promo.target_ids.split(',').map(id => id.trim());
            const hasMatch = cartItems.some(i => {
                if (promo.target_type === 'product') return ids.includes(String(i.product_id));
                if (promo.target_type === 'category') return ids.includes(String(i.category_id));
                return false;
            });
            if (!hasMatch) return { ok: false, reason: 'Chưa có sản phẩm phù hợp trong giỏ hàng' };
        }

        return { ok: true };
    };

    // ===== Checkout =====
    const handleCheckout = async () => {
        if (!currentUser) { onOpenAuth('login'); return; }
        if (currentUser.role === 'admin') { alert('Tài khoản quản trị không thể mua hàng!'); return; }
        if (cartItems.length === 0) { alert('Giỏ hàng trống!'); return; }

        if (checkoutStep === 'cart') {
            setCheckoutStep('confirm');
            return;
        }

        const selectedAddr = userAddresses.find(a => a.address_id === selectedAddressId);
        const fullDeliveryAddr = selectedAddr 
            ? `${selectedAddr.recipient_name} (${selectedAddr.phone_number}) - ${selectedAddr.street_address}, ${selectedAddr.city}`
            : (currentUser.address || 'Giao tận nơi');

        const orderData = {
            user_id: currentUser.id,
            items: cartItems.map(i => ({ product_id: i.product_id, quantity: i.qty || 1, price: i.price })),
            total_amount: total,
            shipping_fee: shippingFee,
            discount_amount: discount,
            final_amount: total,
            delivery_address: fullDeliveryAddr,
            promo_code: appliedPromo?.promo_code || null,
            payment_method: paymentMethod === 'qr' ? 'online' : 'cash',
            notes: ''
        };

        if (paymentMethod === 'qr') {
            const suffix = Math.floor(1000 + Math.random() * 9000);
            const note = `THANH TOAN DON HANG ${suffix}`;
            const qrUrl = `https://img.vietqr.io/image/${BANK_CONFIG.BANK_ID}-${BANK_CONFIG.ACCOUNT_NO}-compact2.png?amount=${Math.max(0, subtotal - discount)}&addInfo=${encodeURIComponent(note)}&accountName=${encodeURIComponent(BANK_CONFIG.ACCOUNT_NAME)}`;
            setQrModal({ open: true, url: qrUrl, amount: Math.max(0, subtotal - discount), note, orderData });
            return;
        }
        await processOrder(orderData);
    };

    const processOrder = async (orderData) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/checkout`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true'
                },
                body: JSON.stringify(orderData)
            });
            const data = await res.json();
            if (data.success) {
                const isQR = orderData.payment_method === 'online';
                setAppliedPromo(null);
                setPromoCode('');
                setPromoMsg({ text: '', type: '' });
                setPaymentMethod('cod');
                setQrModal({ open: false });
                setCheckoutStep('cart');
                cartItems.forEach(i => onRemove(i.product_id));
                onClose();
                if (isQR && data.order_id) {
                    // SCRUM-35: Hiển thị modal upload minh chứng sau khi đặt hàng QR
                    setProofModal({ open: true, orderId: data.order_id, orderNumber: data.order_number });
                } else {
                    setSuccessModal({ open: true, orderNumber: data.order_number, total: orderData.total_amount });
                }
            } else {
                alert(data.error || 'Đặt hàng thất bại!');
            }
        } catch {
            alert('Lỗi kết nối server!');
        } finally {
            setLoading(false);
        }
    };

    // SCRUM-37: Upload minh chứng thanh toán
    const handleUploadProof = async () => {
        if (!proofFile || !currentUser) return;
        setProofUploading(true);
        setProofProgress(30);
        try {
            const formData = new FormData();
            formData.append('file', proofFile);
            formData.append('user_id', currentUser.id);
            setProofProgress(60);
            const res = await fetch(`${API_URL}/orders/${proofModal.orderId}/payment-proof`, {
                method: 'POST',
                headers: { 'ngrok-skip-browser-warning': 'true' },
                body: formData
            });
            const data = await res.json();
            setProofProgress(100);
            if (data.success) {
                setProofDone(true);
                setTimeout(() => {
                    setProofModal({ open: false, orderId: null, orderNumber: '' });
                    setProofFile(null);
                    setProofDone(false);
                    setProofProgress(0);
                    setSuccessModal({ open: true, orderNumber: proofModal.orderNumber, total: 0 });
                }, 2500);
            } else {
                alert(data.error || 'Lỗi upload minh chứng');
            }
        } catch {
            alert('Lỗi kết nối server');
        } finally {
            setProofUploading(false);
        }
    };

    return (
        <>
            {/* Overlay */}
            {isOpen && (
                <div className="fixed inset-0 bg-black/40 z-[55]" onClick={onClose}></div>
            )}

            {/* Drawer */}
            <div className={`fixed inset-y-0 right-0 w-full md:w-96 z-[60] flex flex-col transition-transform duration-500 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`} style={{background:'#111',borderLeft:'1px solid rgba(255,255,255,0.07)',boxShadow:'-20px 0 60px rgba(0,0,0,0.7)'}}>
                {/* Header */}
                <div className="flex justify-between items-center px-5 py-4" style={{borderBottom:'1px solid rgba(255,255,255,0.07)'}}>
                    <div className="flex items-center gap-3">
                        {checkoutStep === 'confirm' && (
                            <button onClick={() => setCheckoutStep('cart')} className="w-8 h-8 rounded-full flex items-center justify-center transition" style={{background:'rgba(255,255,255,0.06)',color:'rgba(255,255,255,0.5)'}}>
                                <i className="fas fa-chevron-left"></i>
                            </button>
                        )}
                        <div>
                            <h2 className="text-xl font-black" style={{color:'#fff'}}>{checkoutStep === 'cart' ? 'Giỏ hàng' : 'Xác nhận đơn'}</h2>
                            <p className="text-xs" style={{color:'rgba(255,255,255,0.35)'}}>{cartItems.length} món</p>
                        </div>
                    </div>
                    <button onClick={() => { onClose(); setCheckoutStep('cart'); }} className="w-9 h-9 rounded-full flex items-center justify-center transition" style={{background:'rgba(255,255,255,0.06)',color:'rgba(255,255,255,0.5)'}}>
                        <i className="fas fa-times text-lg"></i>
                    </button>
                </div>

                {/* Items / Confirmation */}
                <div className="flex-1 overflow-y-auto px-4 py-3">
                    {cartItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center py-16">
                            <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4" style={{background:'rgba(239,68,68,0.1)'}}>
                                <i className="fas fa-shopping-cart text-3xl" style={{color:'rgba(239,68,68,0.4)'}}></i>
                            </div>
                            <p className="font-bold mb-1" style={{color:'#fff'}}>Giỏ hàng trống</p>
                            <p className="text-xs" style={{color:'rgba(255,255,255,0.35)'}}>Hãy thêm món yêu thích!</p>
                            <button onClick={onClose} className="mt-4 text-sm font-bold hover:underline" style={{color:'#ef4444'}}>
                                Xem thực đơn →
                            </button>
                        </div>
                    ) : checkoutStep === 'cart' ? (
                        <div className="space-y-3">
                            {cartItems.map(item => (
                                <div key={item.product_id} className="flex items-center gap-3 rounded-2xl p-3" style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.06)'}}>
                                    <img
                                        src={item.image_url || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=100'}
                                        className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                                        alt={item.product_name}
                                    />
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-sm truncate" style={{color:'#fff'}}>{item.product_name}</p>
                                        <p className="font-bold text-sm" style={{color:'#ef4444'}}>{Number(item.price).toLocaleString()}đ</p>
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <button
                                                onClick={() => onUpdateQty(item.product_id, (item.qty || 1) - 1)}
                                                className="w-7 h-7 rounded-lg flex items-center justify-center transition"
                                                style={{border:'1px solid rgba(255,255,255,0.12)',color:'rgba(255,255,255,0.5)'}}
                                            >
                                                <i className="fas fa-minus text-[10px]"></i>
                                            </button>
                                            <span className="text-sm font-bold w-5 text-center" style={{color:'#fff'}}>{item.qty || 1}</span>
                                            <button
                                                onClick={() => onUpdateQty(item.product_id, (item.qty || 1) + 1)}
                                                className="w-7 h-7 rounded-lg flex items-center justify-center transition"
                                                style={{border:'1px solid rgba(255,255,255,0.12)',color:'rgba(255,255,255,0.5)'}}
                                            >
                                                <i className="fas fa-plus text-[10px]"></i>
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <p className="text-sm font-bold" style={{color:'rgba(255,255,255,0.8)'}}>
                                            {Number(item.price * (item.qty || 1)).toLocaleString()}đ
                                        </p>
                                        <button onClick={() => onRemove(item.product_id)} className="text-gray-300 hover:text-red-500 transition">
                                            <i className="fas fa-trash text-xs"></i>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        /* CONFIRMATION STEP */
                        <div className="space-y-6">
                            {/* Address Block */}
                            <div className="bg-red-50 rounded-3xl p-5 border border-red-100 mb-6">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-xs font-black text-red-500 uppercase tracking-widest">Sổ địa chỉ của bạn</span>
                                    <Link to="/profile" className="text-[10px] font-bold text-red-500 hover:underline">Quản lý</Link>
                                </div>
                                
                                {loadingAddresses ? (
                                    <div className="text-center py-4 text-red-300">
                                        <i className="fas fa-spinner fa-spin"></i>
                                    </div>
                                ) : userAddresses.length === 0 ? (
                                    <div className="flex items-start gap-3">
                                        <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-red-500 shadow-sm border border-red-50">
                                            <i className="fas fa-map-marker-alt"></i>
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-bold text-gray-800 text-sm">Chưa có địa chỉ lưu</p>
                                            <p className="text-xs text-gray-400 mt-1">{currentUser.address || 'Đang lấy địa chỉ mặc định...'}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                                        {userAddresses.map(addr => (
                                            <div 
                                                key={addr.address_id}
                                                onClick={() => setSelectedAddressId(addr.address_id)}
                                                className={`p-3 rounded-2xl cursor-pointer transition-all border-2 ${
                                                    selectedAddressId === addr.address_id 
                                                    ? 'bg-white border-red-500 shadow-md scale-[1.02]' 
                                                    : 'bg-white/50 border-transparent hover:bg-white'
                                                }`}
                                            >
                                                <div className="flex items-start gap-2">
                                                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs flex-shrink-0 ${
                                                        addr.address_type === 'work' ? 'bg-blue-50 text-blue-500' : 'bg-red-50 text-red-500'
                                                    }`}>
                                                        <i className={`fas ${addr.address_type === 'work' ? 'fa-building' : 'fa-home'}`}></i>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-1.5 overflow-hidden">
                                                            <span className="font-black text-gray-900 text-xs truncate">{addr.recipient_name}</span>
                                                            {addr.is_default === 1 && <span className="bg-green-100 text-green-600 text-[8px] px-1 rounded font-bold">MẶC ĐỊNH</span>}
                                                        </div>
                                                        <p className="text-[10px] text-gray-500 leading-none mt-0.5">{addr.phone_number}</p>
                                                        <p className="text-[10px] text-gray-400 truncate mt-1">{addr.street_address}</p>
                                                    </div>
                                                    {selectedAddressId === addr.address_id && (
                                                        <i className="fas fa-check-circle text-red-500 text-xs"></i>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Summary Items */}
                            <div>
                                <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3 px-1">Tóm tắt đơn hàng</h3>
                                <div className="space-y-2">
                                    {cartItems.map(item => (
                                        <div key={item.product_id} className="flex justify-between items-center text-sm px-1">
                                            <div className="flex items-center gap-2">
                                                <span className="w-5 h-5 bg-gray-100 rounded flex items-center justify-center text-[10px] font-bold text-gray-500">
                                                    {item.qty}
                                                </span>
                                                <span className="text-gray-700 font-medium truncate max-w-[150px]">{item.product_name}</span>
                                            </div>
                                            <span className="font-bold text-gray-800">{(item.price * item.qty).toLocaleString()}đ</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Payment Method Summary */}
                            <div className="bg-gray-50 rounded-2xl p-4 flex items-center justify-between border border-gray-100">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${paymentMethod === 'qr' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                                        <i className={`fas ${paymentMethod === 'qr' ? 'fa-qrcode' : 'fa-truck'}`}></i>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-gray-400 uppercase">Thanh toán</p>
                                        <p className="text-sm font-bold text-gray-800">
                                            {paymentMethod === 'qr' ? 'Chuyển khoản QR' : 'Tiền mặt (COD)'}
                                        </p>
                                    </div>
                                </div>
                                <button onClick={() => setCheckoutStep('cart')} className="text-[10px] font-bold text-gray-400 hover:text-red-500">Đổi</button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                {cartItems.length > 0 && (
                    <div className="px-4 pt-4 pb-6 space-y-4" style={{borderTop:'1px solid rgba(255,255,255,0.07)'}}>
                        {checkoutStep === 'cart' ? (
                            <>
                                {/* Promo */}
                                <div>
                                    <p className="text-xs font-bold mb-2" style={{color:'rgba(255,255,255,0.4)'}}>Mã giảm giá</p>
                                    <div className="flex gap-2">
                                        <div className="flex-1 relative">
                                            <input
                                                value={promoCode}
                                                onChange={e => setPromoCode(e.target.value)}
                                                placeholder="Nhập mã ưu đãi"
                                                className="w-full px-3 py-3 rounded-2xl text-sm focus:outline-none" style={{background:'#1a1a1a',border:'1px solid rgba(255,255,255,0.08)',color:'#fff',caretColor:'#ef4444'}}
                                            />
                                            {appliedPromo && (
                                                <button 
                                                    onClick={() => { setAppliedPromo(null); setPromoCode(''); }}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-red-500"
                                                >
                                                    <i className="fas fa-times-circle text-xs"></i>
                                                </button>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => setShowVoucherModal(true)}
                                            className="bg-white border-2 border-red-100 text-red-500 px-4 py-3 rounded-2xl text-xs font-black hover:bg-red-50 transition"
                                        >
                                            CHỌN
                                        </button>
                                    </div>
                                    {promoMsg.text && (
                                        <p className={`text-[10px] mt-1.5 font-bold ${promoMsg.type === 'success' ? 'text-green-600' : 'text-red-500'}`}>
                                            <i className={`fas ${promoMsg.type === 'success' ? 'fa-check-circle' : 'fa-info-circle'} mr-1`}></i>
                                            {promoMsg.text}
                                        </p>
                                    )}
                                </div>

                                {/* Payment Method */}
                                <div>
                                    <p className="text-xs font-bold mb-2" style={{color:'rgba(255,255,255,0.4)'}}>Phương thức thanh toán</p>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            onClick={() => setPaymentMethod('cod')}
                                            className="flex flex-col items-center p-3 rounded-xl border-2 transition text-sm font-bold" style={paymentMethod==='cod'?{borderColor:'#ef4444',background:'rgba(239,68,68,0.12)',color:'#ef4444'}:{borderColor:'rgba(255,255,255,0.08)',color:'rgba(255,255,255,0.4)'}}
                                        >
                                            <i className="fas fa-truck text-lg mb-1"></i>
                                            COD
                                        </button>
                                        <button
                                            onClick={() => setPaymentMethod('qr')}
                                            className="flex flex-col items-center p-3 rounded-xl border-2 transition text-sm font-bold" style={paymentMethod==='qr'?{borderColor:'#ef4444',background:'rgba(239,68,68,0.12)',color:'#ef4444'}:{borderColor:'rgba(255,255,255,0.08)',color:'rgba(255,255,255,0.4)'}}
                                        >
                                            <i className="fas fa-qrcode text-lg mb-1"></i>
                                            QR Code
                                        </button>
                                    </div>
                                </div>
                            </>
                        ) : null}

                        {/* Summary */}
                        <div className="space-y-1.5 p-4 rounded-2xl" style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.07)'}}>
                            <div className="flex justify-between text-xs" style={{color:'rgba(255,255,255,0.4)'}}>
                                <span>Tạm tính</span><span>{subtotal.toLocaleString()}đ</span>
                            </div>
                            <div className="flex justify-between text-xs" style={{color:'rgba(255,255,255,0.4)'}}>
                                <span>Phí giao hàng</span><span>+{shippingFee.toLocaleString()}đ</span>
                            </div>
                            {discount > 0 && (
                                <div className="flex justify-between text-xs text-green-600 font-semibold">
                                    <span>Giảm giá</span><span>-{discount.toLocaleString()}đ</span>
                                </div>
                            )}
                            <div className="flex justify-between font-black text-xl pt-2 mt-2" style={{borderTop:'1px solid rgba(255,255,255,0.07)'}}>
                                <span style={{color:'#fff'}}>Tổng cộng</span>
                                <span style={{color:'#ef4444'}}>{total.toLocaleString()}đ</span>
                            </div>
                        </div>

                        <button
                            onClick={handleCheckout}
                            disabled={loading}
                            className="w-full fast-food-gradient text-white py-4 rounded-2xl font-black text-base hover:opacity-90 transition shadow-lg active:scale-95 disabled:opacity-60"
                        >
                            {loading ? <><i className="fas fa-spinner fa-spin mr-2"></i>Đang xử lý...</> : checkoutStep === 'cart' ? 'XÁC NHẬN & THANH TOÁN' : 'ĐẶT HÀNG NGAY'}
                        </button>
                    </div>
                )}
            </div>

            {/* QR Modal */}
            {qrModal.open && (
                <div className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-4">
                    <div className="rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl" style={{background:'#1a1a1a',border:'1px solid rgba(255,255,255,0.08)'}}>
                        <div className="bg-red-500 p-6 text-white text-center">
                            <h3 className="text-xl font-black">QUÉT MÃ THANH TOÁN</h3>
                            <p className="text-sm opacity-80 mt-1">VietQR tự động điền số tiền</p>
                        </div>
                        <div className="p-6 text-center">
                            <div className="p-4 rounded-2xl border-2 border-dashed mb-5 inline-block" style={{background:'#222',borderColor:'rgba(255,255,255,0.1)'}}>
                                <img src={qrModal.url} alt="VietQR" className="w-52 h-52 mx-auto rounded-xl" />
                            </div>
                            <p className="text-xs mb-1" style={{color:'rgba(255,255,255,0.4)'}}>Tổng thanh toán</p>
                            <p className="text-2xl font-black mb-3" style={{color:'#ef4444'}}>{qrModal.amount.toLocaleString()}đ</p>
                            <div className="rounded-xl p-3 mb-5 text-left" style={{background:'rgba(239,68,68,0.1)',border:'1px solid rgba(239,68,68,0.2)'}}>
                                <p className="text-xs font-bold mb-1" style={{color:'#fca5a5'}}>Nội dung CK:</p>
                                <p className="text-xs font-mono" style={{color:'#ef4444'}}>{qrModal.note}</p>
                            </div>
                            <button
                                onClick={() => processOrder(qrModal.orderData)}
                                className="w-full bg-red-500 text-white py-3 rounded-xl font-bold hover:bg-red-600 transition mb-2"
                            >
                                XÁC NHẬN ĐÃ CHUYỂN TIỀN
                            </button>
                            <button
                                onClick={() => setQrModal({ open: false })}
                                className="w-full text-gray-500 py-2 text-sm hover:text-black font-medium"
                            >
                                Quay lại
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Success Modal */}
            {successModal.open && (
                <div className="fixed inset-0 bg-black/80 z-[300] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="rounded-[32px] max-w-sm w-full overflow-hidden shadow-2xl animate-scaleIn" style={{background:'#1a1a1a',border:'1px solid rgba(255,255,255,0.08)'}}>
                        <div className="fast-food-gradient p-8 text-white text-center relaltive">
                            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white/30">
                                <i className="fas fa-check text-4xl"></i>
                            </div>
                            <h3 className="text-2xl font-black">NGON TUYỆT!</h3>
                            <p className="text-sm opacity-90 mt-1">Đơn hàng đã được tiếp nhận</p>
                        </div>
                        <div className="p-8 text-center">
                            <div className="space-y-4 mb-8">
                                <div className="flex justify-between items-center text-sm py-2" style={{borderBottom:'1px solid rgba(255,255,255,0.07)'}}>
                                    <span style={{color:'rgba(255,255,255,0.4)'}}>Mã đơn hàng</span>
                                    <span className="font-bold" style={{color:'#fff'}}>{successModal.orderNumber}</span>
                                </div>
                                {successModal.total > 0 && (
                                    <div className="flex justify-between items-center text-sm py-2" style={{borderBottom:'1px solid rgba(255,255,255,0.07)'}}>
                                        <span style={{color:'rgba(255,255,255,0.4)'}}>Tổng thanh toán</span>
                                        <span className="font-black text-lg" style={{color:'#ef4444'}}>{successModal.total.toLocaleString()}đ</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center text-sm py-2">
                                    <span style={{color:'rgba(255,255,255,0.4)'}}>Trạng thái</span>
                                    <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">Chờ xác nhận</span>
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    setSuccessModal({ open: false });
                                    onClose();
                                    window.location.href = '/profile?tab=orders';
                                }}
                                className="w-full py-4 rounded-2xl font-black text-sm transition mb-3" style={{background:'rgba(255,255,255,0.08)',color:'#fff',border:'1px solid rgba(255,255,255,0.1)'}}
                            >
                                XEM LỊCH SỬ ĐỨN HÀNG
                            </button>
                            <button
                                onClick={() => {
                                    setSuccessModal({ open: false });
                                    onClose();
                                }}
                                className="w-full text-gray-400 py-2 text-xs hover:text-red-500 font-bold uppercase tracking-widest transition"
                            >
                                Tiếp tục mua sắm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* SCRUM-35/36: Payment Proof Upload Modal */}
            {proofModal.open && (
                <div className="fixed inset-0 bg-black/70 z-[300] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
                        {proofDone ? (
                            <div className="p-10 text-center">
                                <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-5">
                                    <i className="fas fa-check-circle text-5xl text-green-500"></i>
                                </div>
                                <h3 className="text-xl font-black text-gray-800 mb-2">Đã gửi minh chứng!</h3>
                                <p className="text-sm text-gray-500">Minh chứng đang được xác nhận. Chúng tôi sẽ thông báo kết quả sớm nhất.</p>
                            </div>
                        ) : (
                            <>
                                <div className="bg-gradient-to-br from-blue-500 to-blue-700 p-6 text-white text-center">
                                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 border-2 border-white/30">
                                        <i className="fas fa-camera text-2xl"></i>
                                    </div>
                                    <h3 className="text-xl font-black">Gửi minh chứng</h3>
                                    <p className="text-sm opacity-80 mt-1">Đơn hàng #{proofModal.orderNumber}</p>
                                </div>
                                <div className="p-6 space-y-4">
                                    <p className="text-sm text-gray-500 text-center leading-relaxed">
                                        Tải lên ảnh chụp xác nhận chuyển khoản để chúng tôi xác nhận đơn hàng nhanh hơn.
                                    </p>

                                    {/* SCRUM-28/34: File Upload Area */}
                                    <label className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                                        proofFile ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/50'
                                    }`}>
                                        {proofFile ? (
                                            <div className="text-center px-4">
                                                <i className="fas fa-image text-3xl text-blue-500 mb-2 block"></i>
                                                <p className="text-sm font-bold text-blue-600 truncate max-w-[200px]">{proofFile.name}</p>
                                                <p className="text-xs text-gray-400 mt-1">{(proofFile.size / 1024).toFixed(0)} KB • Nhấn để thạy đổi</p>
                                            </div>
                                        ) : (
                                            <div className="text-center">
                                                <i className="fas fa-cloud-upload-alt text-4xl text-gray-200 mb-3 block"></i>
                                                <p className="text-sm text-gray-400 font-bold">Nhấp để chọn ảnh</p>
                                                <p className="text-xs text-gray-300 mt-1">JPG, PNG • Tối đa 5MB</p>
                                            </div>
                                        )}
                                        <input
                                            type="file"
                                            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                                            className="hidden"
                                            onChange={e => {
                                                const f = e.target.files?.[0];
                                                if (!f) return;
                                                // SCRUM-33: Kiểm tra định dạng
                                                const allowed = ['image/jpeg','image/png','image/jpg'];
                                                if (!allowed.includes(f.type)) { alert('Chỉ chấp nhận file JPG, PNG!'); return; }
                                                // SCRUM-33: Kiểm tra kích thước < 5MB
                                                if (f.size > 5 * 1024 * 1024) { alert('File quá 5MB! Hãy chọn ảnh nhỏ hơn.'); return; }
                                                setProofFile(f);
                                            }}
                                        />
                                    </label>

                                    {/* SCRUM-34: Progress Bar */}
                                    {proofUploading && (
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between text-xs text-gray-400">
                                                <span>Đang tải lên...</span>
                                                <span>{proofProgress}%</span>
                                            </div>
                                            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                                                <div
                                                    className="bg-blue-500 h-full rounded-full transition-all duration-500"
                                                    style={{ width: `${proofProgress}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    )}

                                    <button
                                        onClick={handleUploadProof}
                                        disabled={!proofFile || proofUploading}
                                        className="w-full py-4 bg-blue-500 text-white rounded-2xl font-black text-sm hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-blue-100"
                                    >
                                        {proofUploading
                                            ? <><i className="fas fa-spinner fa-spin"></i> Đang tải lên...</>
                                            : <><i className="fas fa-paper-plane"></i> Gửe MINH CHỨNG</>}
                                    </button>
                                    <button
                                        onClick={() => {
                                            const num = proofModal.orderNumber;
                                            setProofModal({ open: false, orderId: null, orderNumber: '' });
                                            setProofFile(null);
                                            setSuccessModal({ open: true, orderNumber: num, total: 0 });
                                        }}
                                        className="w-full text-gray-400 py-2 text-xs hover:text-gray-600 font-medium transition"
                                    >
                                        Bỏ qua, gửi sau
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
            {/* Voucher Modal */}
            {showVoucherModal && (
                <div className="fixed inset-0 z-[110] flex items-end md:items-center justify-center bg-black/60 md:p-4 backdrop-blur-sm">
                    <div className="rounded-t-[32px] md:rounded-[32px] w-full max-w-md h-[80vh] md:h-[600px] flex flex-col shadow-2xl" style={{background:'#1a1a1a',border:'1px solid rgba(255,255,255,0.08)'}}>
                        {/* Header */}
                        <div className="flex justify-between items-center px-6 py-5" style={{borderBottom:'1px solid rgba(255,255,255,0.07)'}}>
                            <h3 className="text-xl font-black" style={{color:'#fff'}}>Ưu đãi của bạn</h3>
                            <button onClick={() => setShowVoucherModal(false)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{background:'rgba(255,255,255,0.06)',color:'rgba(255,255,255,0.5)'}}>
                                <i className="fas fa-times text-gray-400"></i>
                            </button>
                        </div>

                        {/* Search/Manual Input */}
                        <div className="p-4" style={{borderBottom:'1px solid rgba(255,255,255,0.07)'}}>
                            <div className="flex gap-2">
                                <input 
                                    type="text" placeholder="Nhập mã voucher khác"
                                    className="flex-1 rounded-xl px-4 py-2.5 text-sm outline-none" style={{background:'rgba(255,255,255,0.06)',border:'1px solid rgba(255,255,255,0.08)',color:'#fff',caretColor:'#ef4444'}}
                                    value={promoCode}
                                    onChange={e => setPromoCode(e.target.value)}
                                />
                                <button 
                                    onClick={() => handleApplyPromo()}
                                    className="px-4 rounded-xl text-sm font-bold active:scale-95 transition" style={{background:'rgba(255,255,255,0.1)',color:'#fff'}}
                                >
                                    Dùng
                                </button>
                            </div>
                        </div>

                        {/* List */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {allPromos.length === 0 ? (
                                <div className="text-center py-10">
                                    <i className="fas fa-ticket-alt text-4xl text-gray-100 mb-3 block"></i>
                                    <p className="text-gray-400 text-sm">Hiện chưa có voucher nào dành cho bạn</p>
                                </div>
                            ) : (
                                <>
                                    {/* Available */}
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 mb-2">Mã khả dụng ({allPromos.filter(p => checkVoucherStatus(p).ok).length})</h4>
                                    <div className="space-y-3 mb-6">
                                        {allPromos.filter(p => checkVoucherStatus(p).ok).map(p => (
                                            <div key={p.promo_id} className="flex rounded-2xl overflow-hidden transition" style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(239,68,68,0.15)'}}>
                                                <div className="w-24 fast-food-gradient flex flex-col items-center justify-center text-white p-3 relative">
                                                    <i className="fas fa-hamburger text-xl opacity-20 absolute top-2 right-2"></i>
                                                    <span className="text-xs font-black uppercase">{p.discount_type === 'percentage' ? `${p.discount_value}%` : 'GIẢM'}</span>
                                                    <span className="text-[10px] opacity-80">{p.discount_type === 'percentage' ? 'OFF' : `${Number(p.discount_value).toLocaleString()}đ`}</span>
                                                </div>
                                                <div className="flex-1 p-3">
                                                    <p className="font-black text-sm mb-0.5" style={{color:'#fff'}}>{p.promo_code}</p>
                                                    <p className="text-[10px] leading-relaxed mb-2" style={{color:'rgba(255,255,255,0.4)'}}>{p.description || `Giảm giá cho đơn hàng từ ${Number(p.min_order_amount).toLocaleString()}đ`}</p>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[9px] text-red-400 font-bold"><i className="far fa-clock mr-1"></i>Hết hạn: {p.expiry_date ? new Date(p.expiry_date).toLocaleDateString('vi-VN') : 'vô thời hạn'}</span>
                                                        <button 
                                                            onClick={() => handleApplyPromo(p.promo_code)}
                                                            className="bg-red-500 text-white text-[10px] px-3 py-1 rounded-lg font-black hover:bg-red-600 transition"
                                                        >
                                                            DÙNG NGAY
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Unavailable */}
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 mb-2 underline">Mã không khả dụng</h4>
                                    <div className="space-y-3 opacity-60">
                                        {allPromos.filter(p => !checkVoucherStatus(p).ok).map(p => {
                                            const status = checkVoucherStatus(p);
                                            return (
                                                <div key={p.promo_id} className="flex rounded-2xl overflow-hidden grayscale" style={{background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.05)'}}>
                                                    <div className="w-24 bg-gray-300 flex flex-col items-center justify-center text-gray-100 p-3">
                                                        <span className="text-xs font-black uppercase">{p.discount_type === 'percentage' ? `${p.discount_value}%` : 'GIẢM'}</span>
                                                    </div>
                                                    <div className="flex-1 p-3">
                                                        <p className="font-black text-sm text-gray-400 mb-0.5">{p.promo_code}</p>
                                                        <p className="text-[10px] text-red-400 font-bold mb-1"><i className="fas fa-exclamation-circle mr-1"></i>{status.reason}</p>
                                                        <p className="text-[10px] text-gray-300 leading-relaxed">{p.description || `Giảm giá cho đơn hàng từ ${Number(p.min_order_amount).toLocaleString()}đ`}</p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default CartDrawer;
