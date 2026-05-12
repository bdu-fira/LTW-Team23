import React, { useState, useEffect } from 'react';
import { API_URL } from '../../api/api';

const AdminProducts = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({
        product_name: '',
        category_id: '',
        price: '',
        description: '',
        image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500',
        stock_quantity: 100,
        is_featured: 0
    });

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_URL}/products`);
            const data = await response.json();
            if (!data.error) setProducts(data);
        } catch (error) {
            console.error('Error fetching products:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await fetch(`${API_URL}/categories`);
            const data = await response.json();
            if (!data.error) setCategories(data);
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    };

    const handleOpenModal = (product = null) => {
        if (product) {
            setEditingProduct(product);
            setFormData({
                product_name: product.product_name,
                category_id: product.category_id,
                price: product.price,
                description: product.description || '',
                image_url: product.image_url,
                stock_quantity: product.stock_quantity,
                is_featured: product.is_featured ? 1 : 0
            });
        } else {
            setEditingProduct(null);
            setFormData({
                product_name: '',
                category_id: categories[0]?.category_id || '',
                price: '',
                description: '',
                image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500',
                stock_quantity: 100,
                is_featured: 0
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const method = editingProduct ? 'PUT' : 'POST';
        const url = editingProduct ? `${API_URL}/products/${editingProduct.product_id}` : `${API_URL}/products`;

        try {
            const body = new URLSearchParams();
            Object.keys(formData).forEach(key => body.append(key, formData[key]));

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body
            });
            const data = await response.json();

            if (data.success || !data.error) {
                alert(editingProduct ? 'Cập nhật thành công!' : 'Thêm sản phẩm thành công!');
                setShowModal(false);
                fetchProducts();
            } else {
                alert('Lỗi: ' + data.error);
            }
        } catch (error) {
            alert('Lỗi kết nối server');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa sản phẩm này không?')) return;
        try {
            const response = await fetch(`${API_URL}/products/${id}`, { method: 'DELETE' });
            const data = await response.json();
            if (data.success) fetchProducts();
        } catch (error) {
            alert('Lỗi kết nối server');
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center bg-white/60 backdrop-blur-md p-6 rounded-3xl border border-white/20 shadow-sm mb-6">
                <button 
                    onClick={() => handleOpenModal()}
                    className="bg-red-500 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-red-100 hover:bg-red-600 transition flex items-center space-x-2"
                >
                    <i className="fas fa-plus"></i>
                    <span>Thêm món mới</span>
                </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {loading ? (
                    [1, 2, 3, 4].map(i => (
                        <div key={i} className="bg-white p-4 rounded-[2rem] border border-gray-100 shadow-sm animate-pulse flex items-center space-x-4">
                            <div className="w-20 h-20 bg-gray-100 rounded-2xl"></div>
                            <div className="flex-1 space-y-2">
                                <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                                <div className="h-4 bg-gray-100 rounded w-1/2"></div>
                            </div>
                        </div>
                    ))
                ) : products.map(product => (
                    <div key={product.product_id} className="bg-white p-4 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-md transition-all group relative">
                        <img 
                            src={product.image_url} 
                            alt={product.product_name} 
                            className="w-full h-40 object-cover rounded-[1.5rem] mb-4"
                        />
                        <div className="space-y-1 px-1">
                            <div className="flex justify-between items-start">
                                <h4 className="font-bold text-gray-800 line-clamp-1">{product.product_name}</h4>
                                {product.is_featured && <span className="text-[10px] bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-bold">HOT</span>}
                            </div>
                            <p className="text-red-500 font-black">{(product?.price || 0).toLocaleString()}đ</p>
                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${product.stock_quantity > 0 ? 'bg-blue-50 text-blue-500' : 'bg-red-50 text-red-500'}`}>
                                    Kho: {product.stock_quantity}
                                </span>
                                <div className="flex space-x-1">
                                    <button 
                                        onClick={() => handleOpenModal(product)}
                                        className="w-8 h-8 bg-gray-50 text-gray-400 rounded-lg hover:bg-blue-500 hover:text-white transition flex items-center justify-center"
                                    >
                                        <i className="fas fa-edit text-xs"></i>
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(product.product_id)}
                                        className="w-8 h-8 bg-gray-50 text-gray-400 rounded-lg hover:bg-red-500 hover:text-white transition flex items-center justify-center"
                                    >
                                        <i className="fas fa-trash text-xs"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Modal Components (Simplified for structure) */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-8 border-b border-gray-50 flex justify-between items-center">
                            <h3 className="text-2xl font-bold text-gray-800">{editingProduct ? 'Sửa món ăn' : 'Thêm món mới'}</h3>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-light">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Tên món ăn</label>
                                    <input 
                                        type="text" required
                                        value={formData.product_name}
                                        onChange={(e) => setFormData({...formData, product_name: e.target.value})}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-5 py-3 focus:ring-2 focus:ring-red-500 outline-none font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Giá (VNĐ)</label>
                                    <input 
                                        type="number" required
                                        value={formData.price}
                                        onChange={(e) => setFormData({...formData, price: e.target.value})}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-5 py-3 focus:ring-2 focus:ring-red-500 outline-none font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Danh mục</label>
                                    <select 
                                        value={formData.category_id}
                                        onChange={(e) => setFormData({...formData, category_id: e.target.value})}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-5 py-3 focus:ring-2 focus:ring-red-500 outline-none font-medium"
                                    >
                                        {categories.map(cat => <option key={cat.category_id} value={cat.category_id}>{cat.category_name}</option>)}
                                    </select>
                                </div>
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Mô tả</label>
                                    <textarea 
                                        value={formData.description}
                                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-5 py-3 focus:ring-2 focus:ring-red-500 outline-none font-medium h-24"
                                    ></textarea>
                                </div>
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">URL hình ảnh</label>
                                    <input 
                                        type="url" required
                                        value={formData.image_url}
                                        onChange={(e) => setFormData({...formData, image_url: e.target.value})}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-5 py-3 focus:ring-2 focus:ring-red-500 outline-none font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Số lượng kho</label>
                                    <input 
                                        type="number" required
                                        value={formData.stock_quantity}
                                        onChange={(e) => setFormData({...formData, stock_quantity: e.target.value})}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-5 py-3 focus:ring-2 focus:ring-red-500 outline-none font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Món HOT?</label>
                                    <select 
                                        value={formData.is_featured}
                                        onChange={(e) => setFormData({...formData, is_featured: parseInt(e.target.value)})}
                                        className="w-full bg-gray-50 border-none rounded-2xl px-5 py-3 focus:ring-2 focus:ring-red-500 outline-none font-medium"
                                    >
                                        <option value={1}>Có nổ bật</option>
                                        <option value={0}>Không nổi bật</option>
                                    </select>
                                </div>
                            </div>
                            <div className="pt-6">
                                <button type="submit" className="w-full bg-red-500 text-white py-4 rounded-2xl font-bold shadow-lg shadow-red-100 hover:bg-red-600 transition shadow-lg active:scale-95">
                                    {editingProduct ? 'CẬP NHẬT NGAY' : 'THÊM SẢN PHẨM'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminProducts;
