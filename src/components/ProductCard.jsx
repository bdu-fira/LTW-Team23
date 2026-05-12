import React, { useRef } from 'react';
import useFlyToCart from '../hooks/useFlyToCart';

// Star rating component
const StarRating = ({ rating = 4.5, count = 0 }) => (
    <div className="flex items-center gap-1.5">
        <div className="flex gap-0.5">
            {[1,2,3,4,5].map(i => (
                <i
                    key={i}
                    className={`fas fa-star text-[10px] ${i <= Math.floor(rating) ? 'text-amber-400' : i - 0.5 <= rating ? 'text-amber-300' : 'text-gray-200'}`}
                ></i>
            ))}
        </div>
        {count > 0 && <span className="text-[11px] text-gray-400 font-['Roboto']">({count})</span>}
    </div>
);

// Skeleton Card
export const SkeletonCard = () => (
    <div className="skeleton-card overflow-hidden">
        <div className="skeleton h-52 m-2 rounded-[20px]"></div>
        <div className="p-5 space-y-3">
            <div className="skeleton h-4 w-3/4 rounded-lg"></div>
            <div className="skeleton h-3 w-1/2 rounded-lg"></div>
            <div className="flex justify-between items-center pt-1">
                <div className="skeleton h-6 w-1/3 rounded-lg"></div>
                <div className="skeleton h-10 w-10 rounded-xl"></div>
            </div>
        </div>
    </div>
);

const ProductCard = ({ product, onAddToCart, onOpenDetail, cartIconRef }) => {
    const { product_id, product_name, price, discount_price, image_url, category_name } = product;
    const addBtnRef = useRef(null);
    const { triggerFly } = useFlyToCart(cartIconRef);

    const handleAddToCart = (e) => {
        e.stopPropagation();
        triggerFly(image_url, addBtnRef.current);
        onAddToCart(product);
    };

    const discountPct = discount_price
        ? Math.round((1 - Number(price) / Number(discount_price)) * 100)
        : null;

    return (
        <div
            className="group bg-white rounded-[28px] overflow-hidden border border-gray-100 transition-all duration-500 cursor-pointer hover-float"
            style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}
        >
            {/* Image Area */}
            <div
                className="relative overflow-hidden mx-2 mt-2 rounded-[22px]"
                style={{ height: '210px' }}
                onClick={() => onOpenDetail(product)}
            >
                <img
                    src={image_url || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600'}
                    alt={product_name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    loading="lazy"
                />

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                {/* Category badge */}
                {category_name && (
                    <div className="absolute top-3 left-3">
                        <span className="badge bg-white/90 backdrop-blur-sm text-gray-700 border border-white/50 shadow-sm text-[10px]">
                            {category_name}
                        </span>
                    </div>
                )}

                {/* Discount badge */}
                {discountPct && (
                    <div className="absolute top-3 right-3">
                        <div className="w-10 h-10 brand-gradient rounded-full flex items-center justify-center shadow-lg text-white text-[10px] font-['Lexend'] font-black animate-pulse">
                            -{discountPct}%
                        </div>
                    </div>
                )}

                {/* Quick view on hover */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                    <span className="px-3 py-1.5 bg-white/90 backdrop-blur-sm rounded-full text-[11px] font-['Lexend'] font-600 text-gray-700 shadow-sm whitespace-nowrap">
                        👁 Xem chi tiết
                    </span>
                </div>
            </div>

            {/* Content */}
            <div className="px-5 pb-5 pt-3">
                {/* Name */}
                <h3
                    className="font-['Lexend'] font-700 text-[15px] text-gray-900 truncate mb-1 tracking-tight"
                    title={product_name}
                    onClick={() => onOpenDetail(product)}
                >
                    {product_name}
                </h3>

                {/* Rating */}
                <div className="mb-3">
                    <StarRating rating={4.5} count={Math.floor(Math.random() * 300 + 50)} />
                </div>

                {/* Price + Add Button */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-col">
                        <span className="font-['Lexend'] font-black text-[18px] text-gray-900 leading-tight">
                            {Number(price).toLocaleString('vi-VN')}
                            <span className="text-[11px] ml-0.5 text-gray-400 font-['Roboto'] font-normal">đ</span>
                        </span>
                        {discount_price && (
                            <span className="text-[12px] line-through text-gray-300 font-['Roboto']">
                                {Number(discount_price).toLocaleString('vi-VN')}đ
                            </span>
                        )}
                    </div>

                    <button
                        ref={addBtnRef}
                        onClick={handleAddToCart}
                        className="w-11 h-11 rounded-2xl brand-gradient text-white flex items-center justify-center shadow-md hover:shadow-lg hover:scale-110 active:scale-95 transition-all duration-200 flex-shrink-0"
                        style={{ boxShadow: '0 6px 16px rgba(255,87,51,0.3)' }}
                    >
                        <i className="fas fa-plus text-[13px]"></i>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProductCard;
