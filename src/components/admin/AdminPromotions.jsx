import React, { useState, useEffect } from 'react';
import api from '../../api/api';

const AdminPromotions = () => {
    const [promotions, setPromotions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        promo_code: '',
        discount_type: 'percentage',
        discount_value: '',
        min_order_amount: 0,
        description: '',
        target_type: 'all',
        target_ids: ''
    });

    useEffect(() => {
        fetchPromotions();
    }, []);

    const fetchPromotions = async () => {
        try {
            setLoading(true);
            const data = await api.adminGetPromotions();
            if (!data.error) setPromotions(data || []);
        } catch (error) {
            console.error('Error fetching promotions:', error);
        } finally {
            setLoading(false);
        }
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = await api.adminCreateVoucher({
                ...formData,
                promo_code: formData.promo_code.toUpperCase(),
                discount_value: parseFloat(formData.discount_value),
                min_order_amount: parseFloat(formData.min_order_amount)
            });
            
            if (data.success) {
                alert('Tạo mã khuyến mãi thành công!');
                setShowModal(false);
                fetchPromotions();
            } else {
                alert('Lỗi: ' + data.error);
            }
        } catch (error) {
            alert('Lỗi kết nối server');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa mã này?')) return;
        try {
            const data = await api.adminDeletePromotion(id);
            if (data.success) fetchPromotions();
        } catch (error) {
            alert('Lỗi kết nối server');
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition flex items-center space-x-2"
                >
                    <i className="fas fa-plus"></i>
                    <span>Tạo Voucher mới</span>
                </button>
            </div>

            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50/50 border-b border-gray-50">
                            <tr>
                                <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-widest text-[10px]">Mã Code</th>
                                <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-widest text-[10px]">Loại giảm</th>
                                <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-widest text-[10px]">Giá trị</th>
                                <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-widest text-[10px]">Đơn tối thiểu</th>
                                <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-widest text-[10px]">Mô tả</th>
                                <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-widest text-[10px] text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr><td colSpan="6" className="px-6 py-10 text-center text-gray-400">Đang tải dữ liệu...</td></tr>
                            ) : (!promotions || !Array.isArray(promotions) || promotions.length === 0) ? (
                                <tr><td colSpan="6" className="px-6 py-10 text-center text-gray-400">Chưa có mã giảm giá nào</td></tr>
                            ) : (
                                promotions.map(promo => (
                                    <tr key={promo.promo_id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-5 font-bold text-blue-600">{promo.promo_code}</td>
                                        <td className="px-6 py-5 text-xs uppercase font-bold text-gray-500">{promo.discount_type === 'percentage' ? 'Phần trăm' : 'Cố định'}</td>
                                        <td className="px-6 py-5 font-black text-gray-800">{promo.discount_type === 'percentage' ? `${promo.discount_value}%` : `${(promo.discount_value || 0).toLocaleString()}đ`}</td>
                                        <td className="px-6 py-5 text-sm">{(promo.min_order_amount || 0).toLocaleString()}đ</td>
                                        <td className="px-6 py-5 text-gray-400 text-xs italic">{promo.description}</td>
                                        <td className="px-6 py-5 text-right">
                                            <button 
                                                onClick={() => handleDelete(promo.promo_id)}
                                                className="w-8 h-8 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition"
                                            >
                                                <i className="fas fa-trash-alt"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-8 border-b border-gray-50 flex justify-between items-center bg-blue-600 text-white">
                            <h3 className="text-2xl font-bold">Thêm Voucher mới</h3>
                            <button onClick={() => setShowModal(false)} className="hover:rotate-90 transition-transform">
                                <i className="fas fa-times text-xl"></i>
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Mã Code</label>
                                    <input 
                                        type="text" required placeholder="VÍ DỤ: GIAM50K"
                                        value={formData.promo_code}
                                        onChange={(e) => setFormData({...formData, promo_code: e.target.value})}
                                        className="w-full bg-gray-50 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-blue-600"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Loại giảm</label>
                                    <select 
                                        value={formData.discount_type}
                                        onChange={(e) => setFormData({...formData, discount_type: e.target.value})}
                                        className="w-full bg-gray-50 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-blue-500 outline-none"
                                    >
                                        <option value="percentage">Phần trăm (%)</option>
                                        <option value="fixed">Cố định (đ)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Giá trị</label>
                                    <input 
                                        type="number" required
                                        value={formData.discount_value}
                                        onChange={(e) => setFormData({...formData, discount_value: e.target.value})}
                                        className="w-full bg-gray-50 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Đơn tối thiểu</label>
                                    <input 
                                        type="number"
                                        value={formData.min_order_amount}
                                        onChange={(e) => setFormData({...formData, min_order_amount: e.target.value})}
                                        className="w-full bg-gray-50 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Mô tả</label>
                                    <input 
                                        type="text"
                                        value={formData.description}
                                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                                        className="w-full bg-gray-50 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Áp dụng cho</label>
                                    <select 
                                        value={formData.target_type}
                                        onChange={(e) => setFormData({...formData, target_type: e.target.value})}
                                        className="w-full bg-gray-50 rounded-2xl px-5 py-3 focus:ring-2 focus:ring-blue-500 outline-none"
                                    >
                                        <option value="all">Tất cả đơn hàng</option>
                                        <option value="category">Theo danh mục</option>
                                        <option value="product">Theo sản phẩm</option>
                                    </select>
                                </div>
                            </div>
                            <button type="submit" className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition active:scale-95">
                                TẠO VOUCHER NGAY
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPromotions;
