import React, { useState, useEffect, useMemo } from 'react';
import ProductCard, { SkeletonCard } from '../components/ProductCard';
import api from '../api/api';

const SORT_OPTIONS = [
    { value: 'default', label: 'Mặc định' },
    { value: 'price_asc', label: 'Giá: Thấp → Cao' },
    { value: 'price_desc', label: 'Giá: Cao → Thấp' },
    { value: 'name_asc', label: 'Tên A → Z' },
];

const MenuPage = ({ onAddToCart, onOpenDetail, cartIconRef }) => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [activeCategory, setActiveCategory] = useState(null);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('default');
    const [priceRange, setPriceRange] = useState([0, 500000]);
    const [isLoading, setIsLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            const [prods, cats] = await Promise.all([api.getProducts(), api.getCategories()]);
            if (!prods.error) setProducts(prods);
            if (!cats.error) setCategories(cats);
            setIsLoading(false);
        };
        load();
    }, []);

    const filtered = useMemo(() => {
        let result = products.filter(p => {
            const matchCat = !activeCategory || p.category_id === activeCategory;
            const matchSearch = p.product_name?.toLowerCase().includes(search.toLowerCase());
            const price = Number(p.price);
            const matchPrice = price >= priceRange[0] && price <= priceRange[1];
            return matchCat && matchSearch && matchPrice;
        });

        switch (sortBy) {
            case 'price_asc': return result.sort((a, b) => Number(a.price) - Number(b.price));
            case 'price_desc': return result.sort((a, b) => Number(b.price) - Number(a.price));
            case 'name_asc': return result.sort((a, b) => a.product_name?.localeCompare(b.product_name));
            default: return result;
        }
    }, [products, activeCategory, search, sortBy, priceRange]);

    return (
        <div className="min-h-screen bg-[#fafafa]">
            {/* Page Header */}
            <div className="bg-white border-b border-gray-100">
                <div className="container mx-auto px-6 py-10">
                    <p className="text-[11px] font-['Lexend'] font-600 text-[#FF5733] uppercase tracking-[0.25em] mb-2">Our Specialties</p>
                    <h1 className="text-4xl md:text-5xl font-['Lexend'] font-black text-gray-900 tracking-tight mb-3">
                        Thực Đơn <span className="brand-gradient-text">Cực Phẩm</span>
                    </h1>
                    <p className="text-[15px] text-gray-400 font-['Roboto'] max-w-xl">
                        Khám phá hàng trăm món ngon được chế biến từ nguyên liệu tươi sạch mỗi ngày.
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-6 py-8">
                <div className="flex gap-8">
                    {/* ── Sidebar Filter ── */}
                    <aside className={`
                        flex-shrink-0 w-64 space-y-6
                        hidden lg:block
                    `}>
                        {/* Category Filter */}
                        <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm">
                            <h3 className="font-['Lexend'] font-700 text-gray-800 text-[15px] mb-4 flex items-center gap-2">
                                <i className="fas fa-layer-group text-[#FF5733] text-[13px]"></i>
                                Danh Mục
                            </h3>
                            <div className="space-y-1">
                                {[{ category_id: null, category_name: 'Tất cả món ăn', icon: '🍽️' }, ...categories.map(c => ({ ...c, icon: '🍴' }))].map(cat => (
                                    <button
                                        key={cat.category_id ?? 'all'}
                                        onClick={() => setActiveCategory(cat.category_id)}
                                        className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-['Lexend'] font-500 transition-all duration-200 ${
                                            activeCategory === cat.category_id
                                                ? 'bg-orange-50 text-[#FF5733] font-600 border border-orange-100'
                                                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
                                        }`}
                                    >
                                        <span>{cat.icon}</span>
                                        <span className="truncate">{cat.category_name}</span>
                                        {activeCategory === cat.category_id && (
                                            <i className="fas fa-check text-[10px] ml-auto"></i>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Price Range Filter */}
                        <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm">
                            <h3 className="font-['Lexend'] font-700 text-gray-800 text-[15px] mb-4 flex items-center gap-2">
                                <i className="fas fa-filter text-[#FF5733] text-[13px]"></i>
                                Lọc Giá
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between text-[12px] font-['Lexend'] font-600">
                                    <span className="text-gray-500">{(priceRange[0]/1000).toFixed(0)}K đ</span>
                                    <span className="text-[#FF5733]">{(priceRange[1]/1000).toFixed(0)}K đ</span>
                                </div>
                                <input
                                    type="range"
                                    min="0"
                                    max="500000"
                                    step="10000"
                                    value={priceRange[1]}
                                    onChange={e => setPriceRange([priceRange[0], Number(e.target.value)])}
                                    className="w-full accent-[#FF5733] cursor-pointer"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                    {[[0, 100000], [100000, 200000], [200000, 350000], [0, 500000]].map(([min, max], i) => (
                                        <button
                                            key={i}
                                            onClick={() => setPriceRange([min, max])}
                                            className="px-3 py-1.5 rounded-lg border border-gray-100 text-[11px] font-['Lexend'] font-500 text-gray-500 hover:border-orange-200 hover:text-[#FF5733] hover:bg-orange-50 transition-all"
                                        >
                                            {min === 0 && max === 500000 ? 'Tất cả' : `${min/1000}K-${max/1000}K`}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* ── Main Content ── */}
                    <div className="flex-1 min-w-0">
                        {/* Top toolbar */}
                        <div className="flex items-center gap-3 mb-6 flex-wrap">
                            {/* Search */}
                            <div className="relative flex-1 min-w-[200px]">
                                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-[13px]"></i>
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm món ăn..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-gray-100 text-[14px] font-['Roboto'] text-gray-700 placeholder:text-gray-300 focus:outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 transition-all shadow-sm"
                                />
                                {search && (
                                    <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                                        <i className="fas fa-times text-[12px]"></i>
                                    </button>
                                )}
                            </div>

                            {/* Sort */}
                            <select
                                value={sortBy}
                                onChange={e => setSortBy(e.target.value)}
                                className="py-3 px-4 rounded-2xl bg-white border border-gray-100 text-[13px] font-['Lexend'] font-500 text-gray-600 focus:outline-none focus:border-orange-300 shadow-sm cursor-pointer"
                            >
                                {SORT_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>

                            {/* Mobile filter toggle */}
                            <button
                                onClick={() => setSidebarOpen(!sidebarOpen)}
                                className="lg:hidden btn btn-ghost btn-sm"
                            >
                                <i className="fas fa-sliders"></i>
                                Bộ lọc
                            </button>

                            {/* Result count */}
                            <div className="flex items-center gap-2 ml-auto">
                                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                                <span className="text-[12px] text-gray-400 font-['Roboto']">
                                    {filtered.length} món ăn
                                </span>
                            </div>
                        </div>

                        {/* Category quick pills (mobile/tablet) */}
                        <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 lg:hidden">
                            {[{ category_id: null, category_name: 'Tất cả' }, ...categories].map(cat => (
                                <button
                                    key={cat.category_id ?? 'all'}
                                    onClick={() => setActiveCategory(cat.category_id)}
                                    className={`flex-shrink-0 px-4 py-2 rounded-full text-[12px] font-['Lexend'] font-600 transition-all ${
                                        activeCategory === cat.category_id
                                            ? 'brand-gradient text-white shadow-md'
                                            : 'bg-white border border-gray-100 text-gray-500'
                                    }`}
                                >
                                    {cat.category_name}
                                </button>
                            ))}
                        </div>

                        {/* Products grid */}
                        {isLoading ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                                {Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)}
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="text-center py-24 bg-white rounded-[28px] border border-gray-100">
                                <div className="text-5xl mb-4">🔍</div>
                                <h3 className="font-['Lexend'] font-700 text-gray-600 text-lg mb-2">Không tìm thấy kết quả</h3>
                                <p className="text-[14px] text-gray-400 font-['Roboto']">Thử tìm kiếm với từ khóa khác hoặc thay đổi bộ lọc</p>
                                <button
                                    onClick={() => { setSearch(''); setActiveCategory(null); setSortBy('default'); }}
                                    className="btn btn-outline mt-6"
                                >
                                    Xóa bộ lọc
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                                {filtered.map(product => (
                                    <ProductCard
                                        key={product.product_id}
                                        product={product}
                                        onAddToCart={onAddToCart}
                                        onOpenDetail={onOpenDetail}
                                        cartIconRef={cartIconRef}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MenuPage;
