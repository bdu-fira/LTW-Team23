import React, { useState, useEffect } from 'react';
import { API_URL } from '../../api/api';

const STATUS_CONFIG = {
    pending:    { label: 'Chờ xác nhận', color: 'bg-yellow-50 text-yellow-700 border-yellow-200',    icon: 'fa-clock',         step: 0 },
    confirmed:  { label: 'Đã xác nhận',  color: 'bg-blue-50 text-blue-700 border-blue-200',          icon: 'fa-check',         step: 1 },
    preparing:  { label: 'Đang chuẩn bị',color: 'bg-orange-50 text-orange-700 border-orange-200',   icon: 'fa-fire',          step: 2 },
    delivering: { label: 'Đang giao',    color: 'bg-purple-50 text-purple-700 border-purple-200',    icon: 'fa-motorcycle',    step: 3 },
    completed:  { label: 'Hoàn thành',   color: 'bg-green-50 text-green-700 border-green-200',       icon: 'fa-check-circle',  step: 4 },
    cancelled:  { label: 'Đã hủy',       color: 'bg-red-50 text-red-700 border-red-200',             icon: 'fa-times-circle',  step: -1 },
    // Tương thích trạng thái cũ
    'đang xử lý': { label: 'Chờ xác nhận', color: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: 'fa-clock', step: 0 },
    shipping:   { label: 'Đang giao',    color: 'bg-purple-50 text-purple-700 border-purple-200',    icon: 'fa-motorcycle',    step: 3 },
};

const NEXT_STATUS = {
    pending: 'confirmed',
    confirmed: 'preparing',
    preparing: 'delivering',
    delivering: 'completed',
    'đang xử lý': 'confirmed',
};

const NEXT_LABEL = {
    pending: 'Xác nhận đơn',
    confirmed: 'Bắt đầu chuẩn bị',
    preparing: 'Giao hàng',
    delivering: 'Hoàn tất',
    'đang xử lý': 'Xác nhận đơn',
};

// SCRUM-59: Chỉ cho phép hủy khi ở trạng thái pending/confirmed
const CANCELLABLE_STATUSES = ['pending', 'confirmed', 'đang xử lý'];

const CANCEL_REASONS = [
    'Khách hàng yêu cầu hủy',
    'Hết hàng / Không còn món',
    'Địa chỉ giao hàng không hợp lệ',
    'Đơn hàng bị lặp',
    'Vấn đề thanh toán',
    'Khác (nhập bên dưới)',
];

const AdminOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [updating, setUpdating] = useState(null);
    // SCRUM-60: Modal chọn lý do hủy
    const [cancelModal, setCancelModal] = useState(null); // { orderId, orderNumber }
    const [selectedReason, setSelectedReason] = useState('');
    const [customReason, setCustomReason] = useState('');
    // SCRUM-66: Lịch sử trạng thái
    const [statusLogs, setStatusLogs] = useState([]);
    const [loadingLogs, setLoadingLogs] = useState(false);

    useEffect(() => { fetchOrders(); }, []);

    useEffect(() => {
        if (selectedOrder) {
            fetchStatusLogs(selectedOrder.order_id);
        }
    }, [selectedOrder]);

    const fetchStatusLogs = async (orderId) => {
        try {
            setLoadingLogs(true);
            const res = await fetch(`${API_URL}/orders/${orderId}/status-logs`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (Array.isArray(data)) setStatusLogs(data);
        } catch (err) {
            console.error('Error logs:', err);
        } finally {
            setLoadingLogs(false);
        }
    };

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_URL}/admin/orders`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (Array.isArray(data)) setOrders(data);
        } catch (err) {
            console.error('Error fetching orders:', err);
        } finally {
            setLoading(false);
        }
    };

    const updateOrderStatus = async (orderId, newStatus, e) => {
        if (e) e.stopPropagation();
        const cfg = STATUS_CONFIG[newStatus];
        if (!window.confirm(`Xác nhận chuyển trạng thái sang "${cfg?.label || newStatus}"?`)) return;

        setUpdating(orderId);
        try {
            const res = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ status: newStatus })
            });
            const data = await res.json();
            if (data.success) {
                setOrders(prev => prev.map(o => o.order_id === orderId ? { ...o, status: newStatus, order_status: newStatus } : o));
                if (selectedOrder?.order_id === orderId) {
                    setSelectedOrder(prev => ({ ...prev, status: newStatus, order_status: newStatus }));
                }
            } else {
                alert('Lỗi: ' + (data.error || 'Không xác định'));
            }
        } catch {
            alert('Lỗi kết nối server');
        } finally {
            setUpdating(null);
        }
    };

    // SCRUM-60/61: Mở modal chọn lý do hủy
    const openCancelModal = (order, e) => {
        if (e) e.stopPropagation();
        setCancelModal({ orderId: order.order_id, orderNumber: order.order_number });
        setSelectedReason('Khách hàng yêu cầu hủy');
        setCustomReason('');
    };

    // SCRUM-61: Gọi API /orders/{id}/cancel
    const handleConfirmCancel = async () => {
        if (!cancelModal) return;
        const reason = selectedReason === 'Khác (nhập bên dưới)' ? customReason : selectedReason;
        if (!reason.trim()) { alert('Vui lòng chọn hoặc nhập lý do hủy'); return; }

        setUpdating(cancelModal.orderId);
        try {
            const res = await fetch(`${API_URL}/orders/${cancelModal.orderId}/cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ cancel_reason: reason, cancelled_by: 'admin' })
            });
            const data = await res.json();
            if (data.success) {
                setOrders(prev => prev.map(o =>
                    o.order_id === cancelModal.orderId ? { ...o, status: 'cancelled', order_status: 'cancelled' } : o
                ));
                if (selectedOrder?.order_id === cancelModal.orderId) {
                    setSelectedOrder(prev => ({ ...prev, status: 'cancelled', order_status: 'cancelled' }));
                }
                setCancelModal(null);
            } else {
                alert('Lỗi: ' + (data.error || 'Không thể hủy đơn hàng'));
            }
        } catch {
            alert('Lỗi kết nối server');
        } finally {
            setUpdating(null);
        }
    };


    // Xác minh minh chứng thanh toán - SCRUM-41
    const handleVerifyPayment = async (orderId, paymentStatus) => {
        const labels = { 2: 'Xác nhận hợp lệ', 3: 'Từ chối minh chứng' };
        if (!window.confirm(`${labels[paymentStatus]}?`)) return;
        try {
            const res = await fetch(`${API_URL}/admin/orders/${orderId}/payment-status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ payment_status: paymentStatus })
            });
            const data = await res.json();
            if (data.success) {
                const updates = { payment_status: paymentStatus };
                if (paymentStatus === 2) { updates.status = 'confirmed'; updates.order_status = 'confirmed'; }
                setOrders(prev => prev.map(o => o.order_id === orderId ? { ...o, ...updates } : o));
                if (selectedOrder?.order_id === orderId) {
                    setSelectedOrder(prev => ({ ...prev, ...updates }));
                }
            } else {
                alert(data.error || 'Lỗi cập nhật');
            }
        } catch {
            alert('Lỗi kết nối server');
        }
    };

    const getStatusCfg = (status) => STATUS_CONFIG[status] || STATUS_CONFIG.pending;

    const filteredOrders = orders.filter(o => {
        const matchSearch = !searchTerm ||
            (o.order_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (o.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (o.customer_phone || '').includes(searchTerm);
        const matchStatus = filterStatus === 'all' || o.status === filterStatus ||
            (filterStatus === 'pending' && o.status === 'đang xử lý');
        return matchSearch && matchStatus;
    });

    // Stats
    const stats = {
        all: orders.length,
        pending: orders.filter(o => o.status === 'pending' || o.status === 'đang xử lý').length,
        processing: orders.filter(o => ['confirmed','preparing','delivering'].includes(o.status)).length,
        completed: orders.filter(o => o.status === 'completed').length,
        cancelled: orders.filter(o => o.status === 'cancelled').length,
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                </div>
                <div className="flex gap-2">
                    <div className="relative">
                        <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                        <input
                            type="text"
                            placeholder="Tìm mã đơn, tên, SĐT..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-2.5 bg-white border border-gray-100 rounded-2xl focus:ring-2 focus:ring-red-500 outline-none text-sm w-56"
                        />
                    </div>
                    <button onClick={fetchOrders} className="p-2.5 bg-white border border-gray-100 rounded-2xl text-gray-400 hover:text-red-500 transition" title="Làm mới">
                        <i className="fas fa-sync-alt"></i>
                    </button>
                </div>
            </div>

            {/* Status Filter Tabs */}
            <div className="flex gap-2 flex-wrap">
                {[
                    { key: 'all', label: `Tất cả (${stats.all})`, color: 'bg-gray-100 text-gray-700' },
                    { key: 'pending', label: `Chờ xác nhận (${stats.pending})`, color: 'bg-yellow-100 text-yellow-700' },
                    { key: 'confirmed', label: `Đang xử lý (${stats.processing})`, color: 'bg-blue-100 text-blue-700' },
                    { key: 'completed', label: `Hoàn thành (${stats.completed})`, color: 'bg-green-100 text-green-700' },
                    { key: 'cancelled', label: `Đã hủy (${stats.cancelled})`, color: 'bg-red-100 text-red-700' },
                ].map(f => (
                    <button
                        key={f.key}
                        onClick={() => setFilterStatus(f.key)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                            filterStatus === f.key ? f.color + ' shadow-sm scale-105' : 'bg-white border border-gray-100 text-gray-500 hover:bg-gray-50'
                        }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/80 border-b border-gray-100">
                                <th className="px-5 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Mã đơn</th>
                                <th className="px-5 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Khách hàng</th>
                                <th className="px-5 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Trạng thái</th>
                                <th className="px-5 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tổng tiền</th>
                                <th className="px-5 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center">
                                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mb-3"></div>
                                            <p className="text-gray-400 text-sm">Đang tải đơn hàng...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredOrders.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-20 text-center text-gray-400">
                                        <i className="fas fa-inbox text-4xl mb-3 block text-gray-200"></i>
                                        Không tìm thấy đơn hàng nào.
                                    </td>
                                </tr>
                            ) : (
                                filteredOrders.map(order => {
                                    const cfg = getStatusCfg(order.status);
                                    const nextStatus = NEXT_STATUS[order.status];
                                    const isUpdating = updating === order.order_id;
                                    return (
                                        <tr
                                            key={order.order_id}
                                            className="group hover:bg-red-50/30 transition-colors cursor-pointer"
                                            onClick={() => setSelectedOrder(order)}
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-bold text-gray-800 text-sm">#{order.order_number || order.order_id}</p>
                                                <p className="text-[10px] text-gray-400 mt-0.5">
                                                    {order.created_at ? new Date(order.created_at).toLocaleString('vi-VN') : ''}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-bold text-gray-700 text-sm">{order.customer_name || 'N/A'}</p>
                                                <p className="text-xs text-gray-400">{order.customer_phone || order.customer_email || ''}</p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-bold border ${cfg.color}`}>
                                                    <i className={`fas ${cfg.icon}`}></i>
                                                    {cfg.label}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-black text-red-500 text-sm">{Number(order.total_amount || 0).toLocaleString()}đ</p>
                                                <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                                    <p className="text-[10px] text-gray-400">{order.payment_method === 'online' || order.payment_method === 'qr' ? 'Chuyển khoản' : 'COD'}</p>
                                                    {order.payment_status === 1 && (
                                                        <span className="text-[9px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded font-bold">⏳ CHỜXN TT</span>
                                                    )}
                                                    {order.payment_status === 2 && (
                                                        <span className="text-[9px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-bold">✅ TT XÁC NHẬN</span>
                                                    )}
                                                    {order.payment_status === 3 && (
                                                        <span className="text-[9px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold">❌ KHÔNG HỢP LỆ</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-4" onClick={e => e.stopPropagation()}>
                                                <div className="flex justify-end gap-2">
                                                    {/* Nút tiến trạng thái - Redesigned */}
                                                    {nextStatus && (
                                                        <button
                                                            onClick={e => updateOrderStatus(order.order_id, nextStatus, e)}
                                                            disabled={isUpdating}
                                                            className="h-9 px-4 bg-green-500 text-white rounded-xl text-[10px] font-black hover:bg-green-600 transition-all active:scale-95 shadow-lg shadow-green-100 disabled:opacity-50 flex items-center gap-2"
                                                            title={NEXT_LABEL[order.status]}
                                                        >
                                                            {isUpdating ? <i className="fas fa-spinner fa-spin"></i> : <i className={`fas ${STATUS_CONFIG[nextStatus]?.icon || 'fa-arrow-right'}`}></i>}
                                                            {NEXT_LABEL[order.status]}
                                                        </button>
                                                    )}
                                                    {/* SCRUM-59: Nút hủy - Redesigned (có placeholder để thẳng hàng) */}
                                                    {CANCELLABLE_STATUSES.includes(order.status) ? (
                                                        <button
                                                            onClick={e => openCancelModal(order, e)}
                                                            disabled={isUpdating}
                                                            className="w-9 h-9 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all active:scale-95 flex items-center justify-center border border-red-100 shadow-sm shrink-0"
                                                            title="Hủy đơn"
                                                        >
                                                            <i className="fas fa-ban text-xs"></i>
                                                        </button>
                                                    ) : (
                                                        <div className="w-9 h-9 shrink-0"></div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Detail Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setSelectedOrder(null)}>
                    <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className={`p-6 text-white ${selectedOrder.status === 'cancelled' ? 'bg-red-500' : selectedOrder.status === 'completed' ? 'bg-green-500' : 'bg-red-500'}`}
                            style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="text-xl font-black">#{selectedOrder.order_number || selectedOrder.order_id}</h3>
                                    <p className="text-white/70 text-sm mt-0.5">
                                        {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString('vi-VN') : ''}
                                    </p>
                                </div>
                                <button onClick={() => setSelectedOrder(null)} className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30">
                                    <i className="fas fa-times text-sm"></i>
                                </button>
                            </div>
                        </div>

                        <div className="overflow-y-auto p-6 space-y-5">
                            {/* Progress Steps */}
                            {selectedOrder.status !== 'cancelled' && (
                                <div className="relative">
                                    <div className="flex justify-between items-center">
                                        {['pending','confirmed','preparing','delivering','completed'].map((s, i) => {
                                            const cfg = STATUS_CONFIG[s];
                                            const currentStep = STATUS_CONFIG[selectedOrder.status]?.step ?? 0;
                                            const isDone = currentStep >= i;
                                            return (
                                                <div key={s} className="flex flex-col items-center flex-1">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${isDone ? 'bg-red-500 text-white shadow-md shadow-red-200' : 'bg-gray-100 text-gray-400'}`}>
                                                        <i className={`fas ${cfg.icon} text-[10px]`}></i>
                                                    </div>
                                                    {i < 4 && <div className={`h-0.5 w-full mt-4 -mr-4 ${isDone && currentStep > i ? 'bg-red-400' : 'bg-gray-100'} absolute`} style={{ left: `${i * 25 + 12.5}%`, width: '25%', top: '16px' }}></div>}
                                                    <p className={`text-[9px] mt-1.5 font-bold text-center ${isDone ? 'text-red-500' : 'text-gray-300'}`}>{cfg.label}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Customer Info */}
                            <div className="bg-gray-50 rounded-2xl p-4">
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Thông tin khách hàng</h4>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-3">
                                        <i className="fas fa-user text-gray-400 w-4"></i>
                                        <span className="font-bold text-gray-800 text-sm">{selectedOrder.customer_name || 'N/A'}</span>
                                    </div>
                                    {selectedOrder.customer_phone && (
                                        <div className="flex items-center gap-3">
                                            <i className="fas fa-phone text-gray-400 w-4"></i>
                                            <span className="text-sm text-gray-600">{selectedOrder.customer_phone}</span>
                                        </div>
                                    )}
                                    {selectedOrder.customer_email && (
                                        <div className="flex items-center gap-3">
                                            <i className="fas fa-envelope text-gray-400 w-4"></i>
                                            <span className="text-sm text-gray-600">{selectedOrder.customer_email}</span>
                                        </div>
                                    )}
                                    {selectedOrder.customer_address && (
                                        <div className="flex items-center gap-3">
                                            <i className="fas fa-map-marker-alt text-gray-400 w-4"></i>
                                            <span className="text-sm text-gray-600">{selectedOrder.customer_address}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Order Items */}
                            {selectedOrder.items && selectedOrder.items.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Món đã đặt</h4>
                                    <div className="space-y-2">
                                        {selectedOrder.items.map((item, i) => (
                                            <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                                                {item.image_url && <img src={item.image_url} alt={item.product_name} className="w-10 h-10 rounded-lg object-cover flex-shrink-0"/>}
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-bold text-sm text-gray-800 truncate">{item.product_name}</p>
                                                    <p className="text-xs text-gray-400">x{item.quantity}</p>
                                                </div>
                                                <p className="font-bold text-red-500 text-sm flex-shrink-0">
                                                    {(Number(item.price_at_time || item.price || 0) * item.quantity).toLocaleString()}đ
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Order Summary */}
                            <div className="border-t pt-4 space-y-2">
                                <div className="flex justify-between text-sm text-gray-500">
                                    <span>Phí giao hàng</span>
                                    <span>+{Number(selectedOrder.shipping_fee || 15000).toLocaleString()}đ</span>
                                </div>
                                {selectedOrder.applied_promo && (
                                    <div className="flex justify-between text-sm text-green-600">
                                        <span>Mã: {selectedOrder.applied_promo}</span>
                                    </div>
                                )}
                                <div className="flex justify-between font-black text-lg">
                                    <span>Tổng cộng</span>
                                    <span className="text-red-500">{Number(selectedOrder.total_amount || 0).toLocaleString()}đ</span>
                                </div>
                                <p className="text-xs text-gray-400">
                                    <i className="fas fa-credit-card mr-1"></i>
                                    {selectedOrder.payment_method === 'online' || selectedOrder.payment_method === 'qr' ? 'Chuyển khoản VietQR' : 'Thanh toán tiền mặt (COD)'}
                                </p>
                                {selectedOrder.notes && (
                                    <p className="text-xs text-gray-500 bg-yellow-50 p-2 rounded-lg">
                                        <i className="fas fa-sticky-note mr-1 text-yellow-500"></i>{selectedOrder.notes}
                                    </p>
                                )}
                            </div>

                            {/* Payment Proof Section - SCRUM-39/40/41 */}
                            {selectedOrder.payment_proof_url && (
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Minh chứng thanh toán</h4>
                                    <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${
                                                selectedOrder.payment_status === 1 ? 'bg-yellow-100 text-yellow-700' :
                                                selectedOrder.payment_status === 2 ? 'bg-green-100 text-green-700' :
                                                selectedOrder.payment_status === 3 ? 'bg-red-100 text-red-700' :
                                                'bg-gray-100 text-gray-600'
                                            }`}>
                                                {selectedOrder.payment_status === 1 ? '⏳ Chờ xác nhận' :
                                                 selectedOrder.payment_status === 2 ? '✅ Đã xác nhận' :
                                                 selectedOrder.payment_status === 3 ? '❌ Không hợp lệ' : 'Chưa thanh toán'}
                                            </span>
                                            <a
                                                href={`${API_URL}${selectedOrder.payment_proof_url}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs text-blue-500 hover:text-blue-700 font-bold"
                                            >
                                                <i className="fas fa-expand-alt mr-1"></i>Xem to
                                            </a>
                                        </div>
                                        <img
                                            src={`${API_URL}${selectedOrder.payment_proof_url}`}
                                            alt="Minh chứng thanh toán"
                                            className="w-full rounded-xl object-contain max-h-56 bg-white border border-blue-200 cursor-pointer"
                                            onClick={() => window.open(`${API_URL}${selectedOrder.payment_proof_url}`, '_blank')}
                                        />
                                        {selectedOrder.payment_status === 1 && (
                                            <div className="flex gap-2 mt-3">
                                                <button
                                                    onClick={() => handleVerifyPayment(selectedOrder.order_id, 2)}
                                                    className="flex-1 py-2.5 bg-green-500 text-white rounded-xl text-xs font-bold hover:bg-green-600 transition flex items-center justify-center gap-1"
                                                >
                                                    <i className="fas fa-check"></i> Xác nhận hợp lệ
                                                </button>
                                                <button
                                                    onClick={() => handleVerifyPayment(selectedOrder.order_id, 3)}
                                                    className="flex-1 py-2.5 bg-red-50 text-red-500 rounded-xl text-xs font-bold hover:bg-red-500 hover:text-white transition flex items-center justify-center gap-1"
                                                >
                                                    <i className="fas fa-times"></i> Từ chối
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* SCRUM-66: Order Status History & Actions - REDESIGNED */}
                            <div className="space-y-6 pt-4 border-t">
                                <div>
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Trình trạng đơn hàng</h4>
                                    
                                    {/* Stepper UI */}
                                    <div className="relative flex justify-between mb-8">
                                        <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-100 z-0"></div>
                                        {['pending', 'confirmed', 'preparing', 'delivering', 'completed'].map((s, idx) => {
                                            const cfg = STATUS_CONFIG[s];
                                            const currentIdx = STATUS_CONFIG[selectedOrder.status]?.step ?? 0;
                                            const isDone = idx <= currentIdx && selectedOrder.status !== 'cancelled';
                                            const isCurrent = idx === currentIdx;

                                            return (
                                                <div key={s} className="relative z-10 flex flex-col items-center group">
                                                    <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 border-2 ${
                                                        isDone ? 'bg-green-500 border-green-500 text-white shadow-lg shadow-green-100' : 
                                                        'bg-white border-gray-200 text-gray-300'
                                                    } ${isCurrent ? 'ring-4 ring-green-50' : ''}`}>
                                                        <i className={`fas ${cfg.icon} text-xs`}></i>
                                                    </div>
                                                    <span className={`text-[9px] mt-2 font-bold uppercase tracking-tighter ${isDone ? 'text-green-600' : 'text-gray-400'}`}>
                                                        {cfg.label.split(' ')[0]}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Action Buttons */}
                                    {selectedOrder.status !== 'completed' && selectedOrder.status !== 'cancelled' && (
                                        <div className="bg-green-50 rounded-2xl p-4 border border-green-100 flex flex-col items-center text-center">
                                            <p className="text-xs text-green-700 font-bold mb-3">Thao tác tiếp theo:</p>
                                            <button
                                                onClick={() => updateOrderStatus(selectedOrder.order_id, NEXT_STATUS[selectedOrder.status])}
                                                disabled={updating === selectedOrder.order_id}
                                                className="w-full py-3.5 bg-green-500 text-white rounded-2xl font-black text-sm hover:bg-green-600 transition-all active:scale-95 shadow-xl shadow-green-200 flex items-center justify-center gap-2 disabled:opacity-50"
                                            >
                                                {updating === selectedOrder.order_id ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-arrow-right"></i>}
                                                {NEXT_LABEL[selectedOrder.status]}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Status History Logs */}
                                {statusLogs.length > 0 && (
                                    <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100">
                                        <h5 className="text-[10px] font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                                            <i className="fas fa-history"></i> Lịch sử xử lý
                                        </h5>
                                        <div className="space-y-3">
                                            {statusLogs.map((log, i) => (
                                                <div key={i} className="flex gap-3 text-[11px]">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1 flex-shrink-0"></div>
                                                    <div className="flex-1">
                                                        <p className="text-gray-700">
                                                            <span className="font-bold text-blue-600 uppercase">
                                                                {STATUS_CONFIG[log.new_status]?.label || log.new_status}
                                                            </span>
                                                            {log.changed_by && <span className="text-gray-400"> • bởi {log.changed_by}</span>}
                                                        </p>
                                                        {log.note && <p className="text-gray-400 italic mt-0.5">"{log.note}"</p>}
                                                        <p className="text-[9px] text-gray-300 mt-0.5">
                                                            {new Date(log.created_at).toLocaleString('vi-VN')}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Danger Zone for Cancellation */}
                                {CANCELLABLE_STATUSES.includes(selectedOrder.status) && (
                                    <div className="pt-4">
                                        <div className="p-4 rounded-2xl border-2 border-dashed border-red-100 bg-red-50/30">
                                            <div className="flex items-center justify-between gap-4">
                                                <div>
                                                    <p className="text-[11px] font-bold text-red-600">Hủy đơn hàng này?</p>
                                                    <p className="text-[10px] text-gray-400">Thao tác này sẽ hoàn tiền và trả lại kho.</p>
                                                </div>
                                                <button
                                                    onClick={() => openCancelModal(selectedOrder)}
                                                    disabled={updating === selectedOrder.order_id}
                                                    className="px-4 py-2 bg-red-100 text-red-600 rounded-xl font-bold text-xs hover:bg-red-500 hover:text-white transition-all active:scale-95 flex items-center gap-2"
                                                >
                                                    <i className="fas fa-ban"></i> Hủy ngay
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* SCRUM-60: Modal chọn lý do hủy đơn */}
            {cancelModal && (
                <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="bg-red-500 p-6 text-white">
                            <h3 className="text-xl font-black">Hủy đơn hàng</h3>
                            <p className="text-white/70 text-sm mt-1">#{cancelModal.orderNumber}</p>
                        </div>
                        <div className="p-6 space-y-5">
                            <div>
                                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">Lý do hủy đơn</p>
                                <div className="grid grid-cols-1 gap-2">
                                    {[
                                        { key: 'customer', label: 'Khách yêu cầu hủy', icon: 'fa-user-tag' },
                                        { key: 'stock', label: 'Hết hàng / Món hết', icon: 'fa-box-open' },
                                        { key: 'address', label: 'Địa chỉ không hợp lệ', icon: 'fa-map-marked-alt' },
                                        { key: 'duplicate', label: 'Đơn hàng bị lặp', icon: 'fa-copy' },
                                        { key: 'payment', label: 'Vấn đề thanh toán', icon: 'fa-credit-card' },
                                        { key: 'other', label: 'Lý do khác...', icon: 'fa-ellipsis-h' },
                                    ].map(r => (
                                        <button
                                            key={r.key}
                                            onClick={() => setSelectedReason(r.label)}
                                            className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                                                selectedReason === r.label 
                                                ? 'border-red-500 bg-red-50 text-red-700 shadow-md shadow-red-50' 
                                                : 'border-gray-50 bg-gray-50 text-gray-500 hover:border-gray-200'
                                            }`}
                                        >
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedReason === r.label ? 'bg-red-500 text-white' : 'bg-white text-gray-400'}`}>
                                                <i className={`fas ${r.icon}`}></i>
                                            </div>
                                            <span className="text-sm font-bold">{r.label}</span>
                                            {selectedReason === r.label && <i className="fas fa-check-circle ml-auto text-red-500"></i>}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {selectedReason === 'Lý do khác...' && (
                                <div className="animate-in slide-in-from-top-2 duration-300">
                                    <textarea
                                        placeholder="Nhập lý do cụ thể..."
                                        value={customReason}
                                        onChange={e => setCustomReason(e.target.value)}
                                        className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm outline-none focus:border-red-400 focus:ring-4 focus:ring-red-50 transition-all resize-none"
                                        rows={3}
                                    />
                                </div>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button 
                                    onClick={() => setCancelModal(null)} 
                                    className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl font-bold hover:bg-gray-200 transition-all active:scale-95"
                                >
                                    Đóng
                                </button>
                                <button
                                    onClick={handleConfirmCancel}
                                    disabled={updating === cancelModal.orderId}
                                    className="flex-1 py-4 bg-red-500 text-white rounded-2xl font-black shadow-xl shadow-red-100 hover:bg-red-600 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {updating === cancelModal.orderId ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-ban"></i>}
                                    Xác nhận hủy
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminOrders;
