import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api/api';

const STATUS_MAP = {
    // Backend values
    pending:    { label: 'Chờ xác nhận', color: 'bg-yellow-100 text-yellow-700', icon: 'fa-clock',        step: 0 },
    confirmed:  { label: 'Đã xác nhận',  color: 'bg-blue-100 text-blue-700',    icon: 'fa-check',         step: 1 },
    preparing:  { label: 'Đang chuẩn bị',color: 'bg-orange-100 text-orange-700',icon: 'fa-fire',          step: 2 },
    delivering: { label: 'Đang giao',    color: 'bg-purple-100 text-purple-700', icon: 'fa-motorcycle',   step: 3 },
    completed:  { label: 'Hoàn thành',   color: 'bg-green-100 text-green-700',  icon: 'fa-check-circle',  step: 4 },
    cancelled:  { label: 'Đã hủy',       color: 'bg-red-100 text-red-700',      icon: 'fa-times-circle',  step: -1 },
    // Tương thích trạng thái cũ
    'đang xử lý': { label: 'Chờ xác nhận', color: 'bg-yellow-100 text-yellow-700', icon: 'fa-clock', step: 0 },
    shipping: { label: 'Đang giao', color: 'bg-purple-100 text-purple-700', icon: 'fa-motorcycle', step: 3 },
};

const STEPS = [
    { key: 'pending', label: 'Đặt hàng', icon: 'fa-shopping-bag' },
    { key: 'confirmed', label: 'Xác nhận', icon: 'fa-check' },
    { key: 'preparing', label: 'Chuẩn bị', icon: 'fa-fire' },
    { key: 'delivering', label: 'Đang giao', icon: 'fa-motorcycle' },
    { key: 'completed', label: 'Hoàn thành', icon: 'fa-flag-checkered' },
];

const ProfilePage = ({ onOpenAuth }) => {
    const { currentUser, logout, updateUser } = useAuth();
    const [activeTab, setActiveTab] = useState('info');
    const [orders, setOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [expandedOrder, setExpandedOrder] = useState(null);
    const [notifPush, setNotifPush] = useState(true);
    const [notifEmail, setNotifEmail] = useState(false);
    const [backendUrl, setBackendUrl] = useState(localStorage.getItem('BACKEND_URL') || '');
    const isAdmin = currentUser?.role === 'admin';

    // Edit states
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState({ full_name: '', phone: '', address: '' });
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    
    // Password states
    const [showPasswordForm, setShowPasswordForm] = useState(false);
    const [pwdData, setPwdData] = useState({ old: '', new: '', confirm: '' });

    // Address Book states
    const [addresses, setAddresses] = useState([]);
    const [showAddressForm, setShowAddressForm] = useState(false);
    const [newAddr, setNewAddr] = useState({ 
        recipient_name: '', phone_number: '', street_address: '', 
        city: '', address_type: 'home', is_default: 0 
    });

    // Cancel Order states
    const [cancelModalData, setCancelModalData] = useState(null);
    const [cancelReason, setCancelReason] = useState('');
    const [otherReason, setOtherReason] = useState('');
    const [isCancelling, setIsCancelling] = useState(false);

    const loadOrders = React.useCallback(async () => {
        if (!currentUser?.id) return;
        setLoadingOrders(true);
        try {
            const res = await fetch(`${API_URL}/orders/user/${currentUser.id}/details`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            setOrders(Array.isArray(data) ? data : []);
        } catch {
            setOrders([]);
        } finally {
            setLoadingOrders(false);
        }
    }, [currentUser?.id]);

    useEffect(() => {
        if (currentUser && activeTab === 'orders') {
            loadOrders();
        }
        if (currentUser && activeTab === 'info') {
            fetchAddresses();
        }
    }, [currentUser, activeTab, loadOrders]);

    useEffect(() => {
        if (currentUser) {
            setEditData({
                full_name: currentUser.full_name || '',
                phone: currentUser.phone || '',
                address: currentUser.address || ''
            });
        }
    }, [currentUser]);

    const fetchAddresses = async () => {
        try {
            const res = await fetch(`${API_URL}/user/${currentUser.id}/addresses`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            setAddresses(Array.isArray(data) ? data : []);
        } catch (e) { console.error(e); }
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            alert('Dung lượng ảnh tối đa 5MB');
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        setUploadingAvatar(true);
        try {
            const res = await fetch(`${API_URL}/user/${currentUser.id}/avatar`, {
                method: 'POST',
                body: formData,
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (data.success) {
                updateUser({ avatar_url: data.avatar_url });
                alert('Cập nhật ảnh đại diện thành công');
            } else {
                alert(data.error || 'Lỗi khi tải ảnh lên');
            }
        } catch (error) {
            alert('Lỗi kết nối server');
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleUpdateProfile = async () => {
        const formData = new FormData();
        formData.append('full_name', editData.full_name);
        formData.append('phone', editData.phone);
        formData.append('address', editData.address);

        try {
            const res = await fetch(`${API_URL}/user/${currentUser.id}/profile`, {
                method: 'PUT',
                body: formData,
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (data.success) {
                updateUser(editData);
                setIsEditing(false);
                alert('Cập nhật thông tin thành công');
            } else {
                alert(data.error || 'Lỗi cập nhật');
            }
        } catch {
            alert('Lỗi kết nối server');
        }
    };

    const handleChangePassword = async () => {
        if (pwdData.new !== pwdData.confirm) {
            alert('Mật khẩu mới không khớp');
            return;
        }
        const formData = new FormData();
        formData.append('old_password', pwdData.old);
        formData.append('new_password', pwdData.new);

        try {
            const res = await fetch(`${API_URL}/user/${currentUser.id}/password`, {
                method: 'PUT',
                body: formData,
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (data.success) {
                alert('Đổi mật khẩu thành công');
                setShowPasswordForm(false);
                setPwdData({ old: '', new: '', confirm: '' });
            } else {
                alert(data.error || 'Lỗi đổi mật khẩu');
            }
        } catch {
            alert('Lỗi kết nối');
        }
    };

    const handleAddAddress = async () => {
        const formData = new FormData();
        Object.keys(newAddr).forEach(key => formData.append(key, newAddr[key]));

        try {
            const res = await fetch(`${API_URL}/user/${currentUser.id}/addresses`, {
                method: 'POST',
                body: formData,
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (data.success) {
                fetchAddresses();
                setShowAddressForm(false);
                setNewAddr({ recipient_name: '', phone_number: '', street_address: '', city: '', address_type: 'home', is_default: 0 });
            }
        } catch (e) { console.error(e); }
    };

    const handleDeleteAddress = async (id) => {
        if (!window.confirm('Xóa địa chỉ này?')) return;
        try {
            await fetch(`${API_URL}/user/addresses/${id}`, { method: 'DELETE' });
            fetchAddresses();
        } catch (e) { console.error(e); }
    };

    // SCRUM-60 & 62: Chức năng hủy đơn hàng cho khách (mở modal)
    const handleCancelOrder = (orderId) => {
        setCancelModalData({ orderId });
        setCancelReason('');
        setOtherReason('');
    };

    const confirmCancelOrder = async () => {
        if (!cancelModalData) return;
        
        let finalReason = cancelReason;
        if (cancelReason === 'Khác') {
            if (!otherReason.trim()) {
                alert('Vui lòng nhập lý do hủy đơn');
                return;
            }
            finalReason = otherReason;
        } else if (!cancelReason) {
            alert('Vui lòng chọn lý do hủy đơn');
            return;
        }

        setIsCancelling(true);
        try {
            const res = await fetch(`${API_URL}/orders/${cancelModalData.orderId}/cancel`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true' 
                },
                body: JSON.stringify({ 
                    cancel_reason: finalReason, 
                    cancelled_by: 'customer' 
                })
            });
            const data = await res.json();
            console.log('[DEBUG] Cancel Order Response:', data);
            
            if (res.ok && (data.success === true || data.success === undefined && !data.error)) {
                alert(data.message || 'Hủy đơn hàng thành công!');
                loadOrders(); // Refresh order list
                setCancelModalData(null);
            } else {
                let errorMsg = data.error || data.detail;
                if (Array.isArray(errorMsg)) errorMsg = JSON.stringify(errorMsg);
                alert(`Lỗi: ${errorMsg || 'Không thể hủy đơn hàng'} (HTTP ${res.status})\nURL: ${API_URL}/orders/${cancelModalData.orderId}/cancel\n\nDEBUG: ${JSON.stringify(data)}`);
            }
        } catch (error) {
            console.error('Error cancelling order:', error);
            alert('Lỗi kết nối server, không thể hủy đơn. Chi tiết: ' + error.message);
        } finally {
            setIsCancelling(false);
        }
    };

    // Chưa đăng nhập
    if (!currentUser) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
                <div className="text-center max-w-md">
                    <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <i className="fas fa-user text-5xl text-red-400"></i>
                    </div>
                    <h2 className="text-2xl font-black text-gray-800 mb-2">Chưa đăng nhập</h2>
                    <p className="text-gray-500 mb-8 text-sm">Đăng nhập để xem thông tin cá nhân và lịch sử đơn hàng</p>
                    <div className="flex gap-3 justify-center">
                        <button onClick={() => onOpenAuth('login')}
                            className="fast-food-gradient text-white px-8 py-3 rounded-xl font-bold hover:opacity-90 transition shadow-lg">
                            Đăng nhập
                        </button>
                        <button onClick={() => onOpenAuth('register')}
                            className="border-2 border-red-500 text-red-500 px-8 py-3 rounded-xl font-bold hover:bg-red-50 transition">
                            Đăng ký
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const avatarUrl = currentUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.full_name || currentUser.username)}&background=ef4444&color=fff&size=128`;

    const getOrderStatus = (status) => STATUS_MAP[status] || STATUS_MAP.pending;

    const getOrderStep = (status) => {
        const cfg = STATUS_MAP[status];
        return cfg ? cfg.step : 0;
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-20 md:pb-0">
            {/* Header */}
            <div className="fast-food-gradient py-10 px-4 text-white text-center relative overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute -top-10 -right-10 w-48 h-48 bg-white rounded-full"></div>
                    <div className="absolute -bottom-8 -left-8 w-36 h-36 bg-white rounded-full"></div>
                </div>
                <div className="relative z-10">
                    <div className="relative w-24 h-24 mx-auto mb-3 group">
                        <img src={currentUser.avatar_url ? (currentUser.avatar_url.startsWith('http') ? currentUser.avatar_url : `${API_URL}${currentUser.avatar_url}`) : avatarUrl} 
                            alt="avatar"
                            className="w-full h-full rounded-full border-4 border-white/50 shadow-xl object-cover" />
                        
                        <label className="absolute bottom-0 right-0 w-8 h-8 bg-red-500 rounded-full border-2 border-white flex items-center justify-center cursor-pointer hover:bg-red-600 transition shadow-lg overflow-hidden">
                            {uploadingAvatar ? <i className="fas fa-spinner fa-spin text-white text-xs"></i> : <i className="fas fa-camera text-white text-xs"></i>}
                            <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} disabled={uploadingAvatar} />
                        </label>
                    </div>
                    <h2 className="text-xl font-black">{currentUser.full_name || currentUser.username}</h2>
                    <p className="text-white/70 text-sm">{currentUser.email}</p>
                    {isAdmin && (
                        <span className="mt-2 inline-block bg-white/20 text-white text-xs px-3 py-1 rounded-full font-bold">
                            <i className="fas fa-shield-alt mr-1"></i>Quản trị viên
                        </span>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="bg-white border-b sticky top-16 z-10 flex justify-center">
                {[
                    { key: 'info', icon: 'fa-user', label: 'Thông tin' },
                    { key: 'orders', icon: 'fa-shopping-bag', label: 'Đơn hàng' },
                    { key: 'settings', icon: 'fa-cog', label: 'Cài đặt' },
                ].map(t => (
                    <button
                        key={t.key}
                        onClick={() => setActiveTab(t.key)}
                        className={`flex items-center gap-2 px-6 py-4 font-bold text-sm transition border-b-2 ${
                            activeTab === t.key
                                ? 'text-red-500 border-red-500'
                                : 'text-gray-400 border-transparent hover:text-gray-600'
                        }`}
                    >
                        <i className={`fas ${t.icon}`}></i>
                        {t.label}
                        {t.key === 'orders' && orders.length > 0 && (
                            <span className="bg-red-100 text-red-600 text-xs px-1.5 py-0.5 rounded-full font-bold">{orders.length}</span>
                        )}
                    </button>
                ))}
            </div>

            <div className="max-w-2xl mx-auto px-4 py-8">
                {/* ===== TAB THÔNG TIN ===== */}
                {activeTab === 'info' && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-gray-800">Thông tin cá nhân</h3>
                            <button 
                                onClick={() => setIsEditing(!isEditing)}
                                className="text-red-500 text-sm font-bold hover:underline"
                            >
                                {isEditing ? 'Hủy' : 'Chỉnh sửa'}
                            </button>
                        </div>

                        {isEditing ? (
                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
                                <div>
                                    <label className="text-xs font-bold text-gray-400 mb-1 block">Họ và tên</label>
                                    <input 
                                        type="text" 
                                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-200 outline-none transition"
                                        value={editData.full_name}
                                        onChange={e => setEditData({...editData, full_name: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-400 mb-1 block">Số điện thoại</label>
                                    <input 
                                        type="text" 
                                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-200 outline-none transition"
                                        value={editData.phone}
                                        onChange={e => setEditData({...editData, phone: e.target.value})}
                                    />
                                </div>
                                <button 
                                    onClick={handleUpdateProfile}
                                    className="w-full fast-food-gradient text-white rounded-xl py-3 font-bold shadow-lg shadow-red-100 transition active:scale-95"
                                >
                                    Lưu thay đổi
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[
                                    { icon: 'fa-user', label: 'Họ và tên', value: currentUser.full_name },
                                    { icon: 'fa-at', label: 'Username', value: currentUser.username },
                                    { icon: 'fa-envelope', label: 'Email', value: currentUser.email },
                                    { icon: 'fa-phone', label: 'Số điện thoại', value: currentUser.phone },
                                    { icon: 'fa-shield-alt', label: 'Vai trò', value: isAdmin ? 'Quản trị viên' : 'Khách hàng' },
                                ].map((item, i) => (
                                    <div key={i} className="bg-white rounded-2xl p-5 flex items-center gap-4 shadow-sm border border-gray-100">
                                        <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center flex-shrink-0">
                                            <i className={`fas ${item.icon} text-red-400`}></i>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs text-gray-400 font-medium">{item.label}</p>
                                            <p className="font-bold text-gray-800 truncate">{item.value || '—'}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* SỔ ĐỊA CHỈ */}
                        <div className="pt-4">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-bold text-gray-800">Sổ địa chỉ</h3>
                                <button 
                                    onClick={() => setShowAddressForm(true)}
                                    className="bg-red-50 text-red-500 text-xs px-3 py-1.5 rounded-lg font-bold hover:bg-red-100"
                                >
                                    <i className="fas fa-plus mr-1"></i>Thêm địa chỉ
                                </button>
                            </div>

                            <div className="space-y-3">
                                {addresses.map(addr => (
                                    <div key={addr.address_id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 relative group">
                                        <div className="flex items-start gap-3">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                                addr.address_type === 'work' ? 'bg-blue-50 text-blue-500' : 
                                                addr.address_type === 'other' ? 'bg-purple-50 text-purple-500' : 
                                                'bg-red-50 text-red-500'
                                            }`}>
                                                <i className={`fas ${
                                                    addr.address_type === 'work' ? 'fa-building' : 
                                                    addr.address_type === 'other' ? 'fa-map-pin' : 
                                                    'fa-home'
                                                }`}></i>
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="font-bold text-sm text-gray-800">{addr.recipient_name}</span>
                                                    <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                                                        addr.address_type === 'work' ? 'bg-blue-100 text-blue-600' :
                                                        addr.address_type === 'other' ? 'bg-purple-100 text-purple-600' :
                                                        'bg-red-100 text-red-600'
                                                    }`}>
                                                        {addr.address_type === 'work' ? 'Công ty' : addr.address_type === 'other' ? 'Khác' : 'Nhà riêng'}
                                                    </span>
                                                    {addr.is_default === 1 && (
                                                        <span className="bg-green-100 text-green-600 text-[9px] px-2 py-0.5 rounded-md font-bold uppercase">Mặc định</span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-500 mb-1 leading-none">{addr.phone_number}</p>
                                                <p className="text-xs text-gray-400 leading-tight">{addr.street_address}, {addr.city}</p>
                                            </div>
                                            <button 
                                                onClick={() => handleDeleteAddress(addr.address_id)}
                                                className="text-gray-300 hover:text-red-500 transition p-1"
                                            >
                                                <i className="fas fa-trash-alt text-xs"></i>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {addresses.length === 0 && (
                                    <div className="text-center py-6 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                                        <p className="text-xs text-gray-400">Chưa có địa chỉ nào được lưu</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ĐỔI MẬT KHẨU */}
                        <div className="pt-4">
                            <button 
                                onClick={() => setShowPasswordForm(!showPasswordForm)}
                                className="w-full bg-white border border-gray-100 rounded-2xl p-4 text-left font-bold text-gray-700 flex items-center justify-between"
                            >
                                <span className="flex items-center gap-3">
                                    <i className="fas fa-key text-yellow-500"></i>Đổi mật khẩu
                                </span>
                                <i className={`fas fa-chevron-${showPasswordForm ? 'up' : 'down'} text-gray-300`}></i>
                            </button>

                            {showPasswordForm && (
                                <div className="mt-3 bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-4">
                                    <input 
                                        type="password" placeholder="Mật khẩu hiện tại"
                                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm outline-none"
                                        value={pwdData.old} onChange={e => setPwdData({...pwdData, old: e.target.value})}
                                    />
                                    <input 
                                        type="password" placeholder="Mật khẩu mới"
                                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm outline-none"
                                        value={pwdData.new} onChange={e => setPwdData({...pwdData, new: e.target.value})}
                                    />
                                    <input 
                                        type="password" placeholder="Xác nhận mật khẩu mới"
                                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm outline-none"
                                        value={pwdData.confirm} onChange={e => setPwdData({...pwdData, confirm: e.target.value})}
                                    />
                                    <button 
                                        onClick={handleChangePassword}
                                        className="w-full bg-gray-800 text-white rounded-xl py-3 font-bold"
                                    >
                                        Cập nhật mật khẩu
                                    </button>
                                </div>
                            )}
                        </div>

                        {isAdmin && (
                            <Link to="/admin"
                                className="block w-full bg-blue-50 border border-blue-200 text-blue-700 rounded-2xl p-5 text-center font-bold hover:bg-blue-100 transition">
                                <i className="fas fa-user-cog mr-2"></i>Vào trang Quản trị
                            </Link>
                        )}

                        <button onClick={logout}
                            className="w-full border-2 border-red-200 text-red-500 rounded-2xl p-4 font-bold hover:bg-red-50 transition flex items-center justify-center gap-2">
                            <i className="fas fa-sign-out-alt"></i>Đăng xuất
                        </button>
                    </div>
                )}

                {/* ===== TAB ĐƠN HÀNG ===== */}
                {activeTab === 'orders' && (
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-gray-800">Lịch sử đơn hàng</h3>
                            <button onClick={loadOrders} className="text-red-500 text-sm hover:underline font-medium">
                                <i className="fas fa-sync-alt mr-1 text-xs"></i>Làm mới
                            </button>
                        </div>

                        {loadingOrders ? (
                            <div className="text-center py-16">
                                <i className="fas fa-spinner fa-spin text-3xl text-red-400"></i>
                                <p className="text-gray-400 mt-3 text-sm">Đang tải đơn hàng...</p>
                            </div>
                        ) : orders.length === 0 ? (
                            <div className="text-center py-16">
                                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <i className="fas fa-shopping-bag text-3xl text-gray-300"></i>
                                </div>
                                <p className="font-bold text-gray-600">Chưa có đơn hàng nào</p>
                                <p className="text-sm text-gray-400 mt-1">Hãy đặt món ngay!</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {orders.map((order) => {
                                    const statusCfg = getOrderStatus(order.status);
                                    const currentStep = getOrderStep(order.status);
                                    const isExpanded = expandedOrder === order.order_id;
                                    const isCancelled = order.status === 'cancelled';

                                    return (
                                        <div key={order.order_id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                                            {/* Order Header */}
                                            <div
                                                className="flex items-center justify-between px-5 py-4 border-b border-gray-50 cursor-pointer hover:bg-gray-50 transition"
                                                onClick={() => setExpandedOrder(isExpanded ? null : order.order_id)}
                                            >
                                                <div>
                                                    <p className="font-black text-gray-800">#{order.order_number || order.order_id}</p>
                                                    <p className="text-xs text-gray-400 mt-0.5">
                                                        {order.created_at ? new Date(order.created_at).toLocaleDateString('vi-VN', {
                                                            day: '2-digit', month: '2-digit', year: 'numeric',
                                                            hour: '2-digit', minute: '2-digit'
                                                        }) : ''}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className={`text-xs px-3 py-1.5 rounded-full font-bold ${statusCfg.color}`}>
                                                        <i className={`fas ${statusCfg.icon} mr-1`}></i>{statusCfg.label}
                                                    </span>
                                                    <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'} text-gray-400 text-xs`}></i>
                                                </div>
                                            </div>

                                            {/* Progress Bar - chỉ hiện khi không bị hủy */}
                                            {!isCancelled && (
                                                <div className="px-5 py-4 bg-gray-50/50">
                                                    <div className="flex justify-between items-center relative">
                                                        <div className="absolute top-3.5 left-0 right-0 h-0.5 bg-gray-200 z-0">
                                                            <div
                                                                className="h-full bg-red-400 transition-all duration-700"
                                                                style={{ width: `${Math.max(0, (currentStep / 4) * 100)}%` }}
                                                            ></div>
                                                        </div>
                                                        {STEPS.map((step, i) => {
                                                            const done = currentStep >= i;
                                                            return (
                                                                <div key={step.key} className="flex flex-col items-center z-10">
                                                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[9px] transition-all ${
                                                                        done ? 'bg-red-500 text-white shadow-sm shadow-red-200' : 'bg-white border-2 border-gray-200 text-gray-400'
                                                                    }`}>
                                                                        <i className={`fas ${step.icon}`}></i>
                                                                    </div>
                                                                    <p className={`text-[8px] mt-1 font-bold ${done ? 'text-red-500' : 'text-gray-400'}`}>
                                                                        {step.label}
                                                                    </p>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Expanded Detail */}
                                            {isExpanded && (
                                                <div className="px-5 pb-4">
                                                    {order.items && order.items.length > 0 && (
                                                        <div className="space-y-2 mb-4 pt-2">
                                                            {order.items.map((item, i) => (
                                                                <div key={i} className="flex items-center justify-between text-sm bg-gray-50 rounded-xl p-3">
                                                                    <div className="flex items-center gap-2 flex-1 min-w-0">
                                                                        {item.image_url && (
                                                                            <img src={item.image_url} alt={item.product_name} className="w-8 h-8 rounded-lg object-cover flex-shrink-0"/>
                                                                        )}
                                                                        <div className="min-w-0">
                                                                            <p className="font-bold text-gray-800 truncate text-xs">{item.product_name}</p>
                                                                            <p className="text-gray-400 text-xs">x{item.quantity}</p>
                                                                        </div>
                                                                    </div>
                                                                    <span className="text-gray-700 font-bold text-xs flex-shrink-0 ml-2">
                                                                        {(Number(item.price_at_time || item.price || 0) * item.quantity).toLocaleString()}đ
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}

                                                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                                                        <span className="text-xs text-gray-500">
                                                            <i className="fas fa-credit-card mr-1"></i>
                                                            {order.payment_method === 'qr' ? 'Chuyển khoản' : 'Tiền mặt (COD)'}
                                                        </span>
                                                        <div className="flex items-center gap-4">
                                                            {/* SCRUM-62: Nút hủy đơn (khách hàng) */}
                                                            {['pending', 'confirmed', 'preparing', 'đang xử lý', 'chờ xác nhận', 'đang chuẩn bị'].includes(order.status?.toLowerCase()) && (
                                                                <button
                                                                    onClick={(e) => { e.stopPropagation(); handleCancelOrder(order.order_id); }}
                                                                    className="px-3 py-1.5 border border-red-200 text-red-500 rounded-lg text-[10px] font-bold hover:bg-red-50 transition flex items-center gap-1"
                                                                >
                                                                    <i className="fas fa-ban"></i> Hủy đơn
                                                                </button>
                                                            )}
                                                            <span className="font-black text-red-600">
                                                                {Number(order.total_amount || 0).toLocaleString()}đ
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Footer tổng tiền khi không mở rộng */}
                                            {!isExpanded && (
                                                <div className="flex items-center justify-between px-5 py-3 bg-gray-50">
                                                    <span className="text-xs text-gray-500">
                                                        <i className="fas fa-credit-card mr-1"></i>
                                                        {order.payment_method === 'qr' ? 'Chuyển khoản' : 'Tiền mặt (COD)'}
                                                    </span>
                                                    <span className="font-black text-red-600">
                                                        {Number(order.total_amount || 0).toLocaleString()}đ
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* ===== TAB CÀI ĐẶT ===== */}
                {activeTab === 'settings' && (
                    <div className="space-y-4">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="px-5 py-4 border-b">
                                <h3 className="font-bold text-gray-800">Thông báo</h3>
                            </div>
                            {[
                                { label: 'Thông báo đẩy', sub: 'Nhận thông báo đơn hàng mới', state: notifPush, set: setNotifPush },
                                { label: 'Email khuyến mãi', sub: 'Nhận email ưu đãi hấp dẫn', state: notifEmail, set: setNotifEmail },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between px-5 py-4 border-b last:border-b-0">
                                    <div>
                                        <p className="font-bold text-sm text-gray-800">{item.label}</p>
                                        <p className="text-xs text-gray-400">{item.sub}</p>
                                    </div>
                                    <button
                                        onClick={() => item.set(!item.state)}
                                        className={`w-12 h-6 rounded-full transition-colors relative ${item.state ? 'bg-red-500' : 'bg-gray-200'}`}
                                    >
                                        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${item.state ? 'translate-x-7' : 'translate-x-1'}`}></span>
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="px-5 py-4 border-b">
                                <h3 className="font-bold text-gray-800">Kết nối Backend</h3>
                                <p className="text-[10px] text-gray-400">Dành cho nhà phát triển / Ngrok remote</p>
                            </div>
                            <div className="p-5 space-y-3">
                                <div>
                                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Ngrok / API URL</label>
                                    <input 
                                        type="text" 
                                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs outline-none focus:ring-2 focus:ring-blue-200 transition"
                                        placeholder="https://xxx.ngrok-free.dev"
                                        value={backendUrl}
                                        onChange={e => setBackendUrl(e.target.value)}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => {
                                            localStorage.setItem('BACKEND_URL', backendUrl);
                                            alert('Đã lưu URL Backend. Trang web sẽ tải lại để áp dụng.');
                                            window.location.reload();
                                        }}
                                        className="flex-1 bg-blue-500 text-white py-2.5 rounded-xl font-bold text-xs hover:bg-blue-600 transition"
                                    >
                                        Lưu & Kết nối
                                    </button>
                                    <button
                                        onClick={() => {
                                            localStorage.removeItem('BACKEND_URL');
                                            setBackendUrl('');
                                            alert('Đã xóa cấu hình riêng. Sẽ sử dụng link mặc định.');
                                            window.location.reload();
                                        }}
                                        className="px-4 bg-gray-100 text-gray-500 py-2.5 rounded-xl font-bold text-xs hover:bg-gray-200 transition"
                                    >
                                        Reset
                                    </button>
                                </div>
                                <p className="text-[10px] text-gray-400 italic font-medium">
                                    <i className="fas fa-info-circle mr-1"></i> Lưu ý: URL phải bao gồm http:// hoặc https://
                                </p>
                            </div>
                        </div>

                        {isAdmin && (
                            <Link to="/admin"
                                className="block w-full bg-blue-50 border-2 border-blue-200 text-blue-700 rounded-2xl p-4 text-center font-bold hover:bg-blue-100 transition">
                                <i className="fas fa-shield-alt mr-2"></i>Trang quản trị Admin
                            </Link>
                        )}

                        <button onClick={logout}
                            className="w-full bg-red-500 text-white rounded-2xl p-4 font-bold hover:bg-red-600 transition shadow-md flex items-center justify-center gap-2">
                            <i className="fas fa-sign-out-alt"></i>Đăng xuất tài khoản
                        </button>
                    </div>
                )}
            </div>

            {/* MODAL THÊM ĐỊA CHỈ */}
            {showAddressForm && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
                        <div className="fast-food-gradient p-6 text-white text-center">
                            <h3 className="text-xl font-black">Thêm địa chỉ mới</h3>
                        </div>
                        <div className="p-6 space-y-4">
                            <input 
                                type="text" placeholder="Tên người nhận"
                                className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm outline-none"
                                value={newAddr.recipient_name} onChange={e => setNewAddr({...newAddr, recipient_name: e.target.value})}
                            />
                            <input 
                                type="text" placeholder="Số điện thoại"
                                className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm outline-none"
                                value={newAddr.phone_number} onChange={e => setNewAddr({...newAddr, phone_number: e.target.value})}
                            />
                            <input 
                                type="text" placeholder="Địa chỉ chi tiết (Số nhà, đường...)"
                                className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm outline-none"
                                value={newAddr.street_address} onChange={e => setNewAddr({...newAddr, street_address: e.target.value})}
                            />
                            <input 
                                type="text" placeholder="Thành phố / Tỉnh"
                                className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm outline-none"
                                value={newAddr.city} onChange={e => setNewAddr({...newAddr, city: e.target.value})}
                            />
                            
                            <div>
                                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 block">Loại địa chỉ</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        { key: 'home', label: 'Nhà riêng', icon: 'fa-home' },
                                        { key: 'work', label: 'Công ty', icon: 'fa-building' },
                                        { key: 'other', label: 'Khác', icon: 'fa-map-pin' },
                                    ].map(type => (
                                        <button
                                            key={type.key}
                                            onClick={() => setNewAddr({...newAddr, address_type: type.key})}
                                            className={`flex flex-col items-center py-2 rounded-xl border-2 transition-all ${
                                                newAddr.address_type === type.key 
                                                ? 'border-red-500 bg-red-50 text-red-500' 
                                                : 'border-gray-50 bg-gray-50 text-gray-400 hover:border-gray-200'
                                            }`}
                                        >
                                            <i className={`fas ${type.icon} text-sm mb-1`}></i>
                                            <span className="text-[10px] font-bold">{type.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer pt-2">
                                <input 
                                    type="checkbox" className="w-4 h-4 accent-red-500"
                                    checked={newAddr.is_default === 1} onChange={e => setNewAddr({...newAddr, is_default: e.target.checked ? 1 : 0})}
                                />
                                <span className="text-xs font-bold text-gray-500">Đặt làm địa chỉ mặc định</span>
                            </label>
                            
                            <div className="flex gap-2 pt-2">
                                <button 
                                    onClick={() => setShowAddressForm(false)}
                                    className="flex-1 border-2 border-gray-100 text-gray-400 py-3 rounded-xl font-bold hover:bg-gray-50"
                                >
                                    Hủy
                                </button>
                                <button 
                                    onClick={handleAddAddress}
                                    className="flex-1 fast-food-gradient text-white py-3 rounded-xl font-bold shadow-lg shadow-red-100"
                                >
                                    Thêm mới
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL HỦY ĐƠN HÀNG (SCRUM-60) CHÍNH THỨC */}
            {cancelModalData && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', backdropFilter: 'blur(4px)', overflowY: 'auto' }}>
                    <div style={{ backgroundColor: '#fff', borderRadius: '24px', width: '100%', maxWidth: '448px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', position: 'relative' }}>
                        <div className="bg-red-50 p-6 flex flex-col items-center border-b border-red-100 relative">
                            <button 
                                onClick={() => setCancelModalData(null)}
                                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-white text-gray-400 hover:text-gray-600 shadow-sm"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                            <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-3 shadow-inner">
                                <i className="fas fa-exclamation-triangle text-2xl"></i>
                            </div>
                            <h3 className="text-xl font-black text-gray-800">Xác nhận Hủy Đơn</h3>
                            <p className="text-sm text-gray-500 mt-1 text-center">
                                Vui lòng cho chúng tôi biết lý do bạn muốn hủy đơn hàng này. Việc này giúp chúng tôi cải thiện dịch vụ.
                            </p>
                        </div>
                        
                        <div className="p-6 space-y-3">
                            {[
                                'Thay đổi ý định',
                                'Muốn thay đổi món ăn/địa chỉ',
                                'Thời gian giao hàng quá lâu',
                                'Khác'
                            ].map((reason) => (
                                <button
                                    key={reason}
                                    onClick={() => setCancelReason(reason)}
                                    className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all flex items-center justify-between ${
                                        cancelReason === reason 
                                        ? 'border-red-500 bg-red-50 text-red-700' 
                                        : 'border-gray-100 hover:border-red-200 hover:bg-gray-50 text-gray-700'
                                    }`}
                                >
                                    <span className="font-bold text-sm">{reason}</span>
                                    {cancelReason === reason && <i className="fas fa-check-circle text-red-500"></i>}
                                </button>
                            ))}
                            
                            {cancelReason === 'Khác' && (
                                <textarea
                                    autoFocus
                                    placeholder="Nhập lý do hủy đơn của bạn..."
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 transition min-h-[80px]"
                                    value={otherReason}
                                    onChange={(e) => setOtherReason(e.target.value)}
                                ></textarea>
                            )}
                            
                            <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 mt-4 flex items-start gap-2">
                                <i className="fas fa-info-circle text-orange-400 mt-0.5"></i>
                                <p className="text-xs text-orange-700 font-medium leading-tight">
                                    Lưu ý: Quá trình hủy đơn không thể hoàn tác. Nếu bạn đã thanh toán trước, tiền sẽ được hoàn về tài khoản trong 3-5 ngày làm việc.
                                </p>
                            </div>

                            <div className="flex gap-3 pt-3">
                                <button 
                                    onClick={() => setCancelModalData(null)}
                                    className="flex-1 bg-gray-100 text-gray-600 py-3.5 rounded-xl font-bold hover:bg-gray-200 transition"
                                >
                                    Giữ lại đơn
                                </button>
                                <button 
                                    onClick={confirmCancelOrder}
                                    disabled={!cancelReason || isCancelling}
                                    className="flex-1 bg-red-500 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-red-200 hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isCancelling ? <><i className="fas fa-spinner fa-spin"></i> Đang hủy...</> : 'Xác nhận hủy'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfilePage;
