import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { API_URL } from '../api/api';

const ProductDetailModal = ({ product, isOpen, onClose, onAddToCart }) => {
    const { currentUser } = useAuth();
    const [reviews, setReviews] = useState([]);
    const [loadingReviews, setLoadingReviews] = useState(false);
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [reviewText, setReviewText] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [reviewMsg, setReviewMsg] = useState('');

    const loadReviews = React.useCallback(async () => {
        if (!product?.product_id) return;
        setLoadingReviews(true);
        try {
            const res = await fetch(`${API_URL}/products/${product.product_id}/reviews`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            setReviews(Array.isArray(data) ? data : []);
        } catch {
            setReviews([]);
        } finally {
            setLoadingReviews(false);
        }
    }, [product?.product_id]);

    useEffect(() => {
        if (isOpen && product?.product_id) {
            loadReviews();
            setRating(0);
            setReviewText('');
            setReviewMsg('');
        }
    }, [isOpen, product?.product_id, loadReviews]);

    const handleSubmitReview = async () => {
        if (!currentUser) { setReviewMsg('Vui lòng đăng nhập để đánh giá!'); return; }
        if (rating === 0) { setReviewMsg('Hãy chọn số sao!'); return; }
        if (!reviewText.trim()) { setReviewMsg('Hãy nhập nội dung đánh giá!'); return; }

        setSubmitting(true);
        try {
            const form = new URLSearchParams();
            form.append('user_id', currentUser.id);
            form.append('rating', rating);
            form.append('comment', reviewText.trim());

            const res = await fetch(`${API_URL}/products/${product.product_id}/reviews`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'ngrok-skip-browser-warning': 'true'
                },
                body: form
            });
            const data = await res.json();
            if (data.success) {
                setReviewMsg('✅ Đánh giá đã được gửi! Chờ admin phê duyệt.');
                setRating(0);
                setReviewText('');
            } else {
                setReviewMsg(data.error || 'Lỗi gửi đánh giá!');
            }
        } catch {
            setReviewMsg('Lỗi kết nối!');
        } finally {
            setSubmitting(false);
        }
    };

    // Reviews section
    const [replyingTo, setReplyingTo] = useState(null);
    const [replyText, setReplyText] = useState('');

    const handleReplyReview = async (reviewId) => {
        if (!currentUser) { setReviewMsg('Vui lòng đăng nhập để phản hồi!'); return; }
        if (!replyText.trim()) return;
        
        try {
            const data = await api.replyToReview(reviewId, {
                user_id: currentUser.id,
                reply_text: replyText.trim()
            });
            if (data.success) {
                setReplyText('');
                setReplyingTo(null);
                loadReviews();
            } else {
                alert(data.error || 'Lỗi gửi phản hồi');
            }
        } catch {
            alert('Lỗi kết nối!');
        }
    };

    if (!isOpen || !product) return null;

    const displayPrice = product.discount_price || product.price;
    const avgRating = reviews.length > 0
        ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1)
        : 0;

    // Calculate rating stats
    const starStats = [5,4,3,2,1].map(star => {
        const count = reviews.filter(r => r.rating === star).length;
        const percent = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
        return { star, count, percent };
    });

    return (
        <div
            className="fixed inset-0 bg-black/60 z-[110] flex items-end md:items-center justify-center backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div className="bg-white w-full md:max-w-5xl md:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[95vh] md:max-h-[85vh] animate-in slide-in-from-bottom duration-300">
                {/* Close Button */}
                <button onClick={onClose} className="absolute top-4 right-4 z-[120] w-10 h-10 rounded-xl bg-white/90 text-gray-500 hover:text-red-500 hover:rotate-90 transition-all shadow-lg flex items-center justify-center">
                    <i className="fas fa-times text-xl"></i>
                </button>

                {/* Left Panel: Product Image & Basic Info */}
                <div className="w-full md:w-[45%] h-64 md:h-auto relative bg-gray-50 flex-shrink-0">
                    <img
                        src={product.image_url || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600'}
                        className="w-full h-full object-cover"
                        alt={product.product_name}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent md:hidden"></div>
                    <div className="absolute bottom-4 left-4 text-white md:hidden">
                        <h2 className="text-2xl font-black">{product.product_name}</h2>
                        <p className="text-xl font-bold text-yellow-400">{Number(displayPrice).toLocaleString()}đ</p>
                    </div>
                </div>

                {/* Right Panel: Content & Reviews */}
                <div className="w-full md:w-[55%] flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {/* Header Info (Desktop) */}
                        <div className="p-8 pb-6 hidden md:block">
                            <div className="flex items-center gap-3 mb-2 text-xs font-bold uppercase tracking-widest text-red-500">
                                <span>{product.category_name}</span>
                                {product.is_featured && <span className="bg-red-500 text-white px-2 py-0.5 rounded-full flex items-center"><i className="fas fa-fire mr-1"></i>Hot</span>}
                            </div>
                            <h2 className="text-3xl font-black text-gray-800 mb-2 leading-tight">{product.product_name}</h2>
                            <div className="flex items-center gap-4 mb-4">
                                <span className="text-3xl font-black text-red-600">{Number(displayPrice).toLocaleString()}đ</span>
                                {product.discount_price && (
                                    <span className="text-base text-gray-400 line-through">{Number(product.price).toLocaleString()}đ</span>
                                )}
                            </div>
                            <p className="text-gray-500 leading-relaxed mb-6">{product.description || 'Chưa có mô tả cho sản phẩm này.'}</p>
                            
                            <div className="flex gap-6 text-sm">
                                <div className="flex flex-col">
                                    <span className="text-gray-400 text-[10px] uppercase font-bold mb-1">Dinh dưỡng</span>
                                    <span className="font-bold text-gray-700"><i className="fas fa-fire-alt text-orange-400 mr-1"></i>{product.calories || '--'} kcal</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-gray-400 text-[10px] uppercase font-bold mb-1">Chế biến</span>
                                    <span className="font-bold text-gray-700"><i className="fas fa-clock text-blue-400 mr-1"></i>{product.preparation_time || '--'} phút</span>
                                </div>
                            </div>
                        </div>

                        {/* Reviews Section */}
                        <div className="bg-gray-50 p-6 md:p-8 min-h-full">
                            <div className="flex items-center justify-between mb-8">
                                <h3 className="text-xl font-black text-gray-800 tracking-tight">ĐÁNH GIÁ TỪ KHÁCH HÀNG</h3>
                                <div className="text-right">
                                    <div className="text-2xl font-black text-gray-800">{avgRating} / 5</div>
                                    <div className="flex text-amber-400 text-xs">
                                        {[1,2,3,4,5].map(s => <i key={s} className={`fas fa-star ${s <= Math.round(avgRating) ? '' : 'text-gray-200'}`}></i>)}
                                    </div>
                                </div>
                            </div>

                            {/* Star Stats */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                                <div className="space-y-2">
                                    {starStats.map(item => (
                                        <div key={item.star} className="flex items-center gap-3 text-xs">
                                            <span className="w-4 font-bold text-gray-500">{item.star}</span>
                                            <i className="fas fa-star text-[10px] text-amber-400"></i>
                                            <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                                <div className="h-full bg-amber-400 transition-all duration-500" style={{ width: `${item.percent}%` }}></div>
                                            </div>
                                            <span className="w-8 text-gray-400 text-right">{item.count}</span>
                                        </div>
                                    ))}
                                </div>
                                <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col justify-center items-center text-center">
                                    <p className="text-xs font-bold text-gray-400 mb-2 uppercase">Chia sẻ cảm nhận của bạn</p>
                                    <div className="flex gap-2 mb-3">
                                        {[1,2,3,4,5].map(s => (
                                            <button key={s} onClick={() => setRating(s)} className="text-2xl hover:scale-110 transition">
                                                <i className={`fas fa-star ${s <= rating ? 'text-amber-400' : 'text-gray-200'}`}></i>
                                            </button>
                                        ))}
                                    </div>
                                    <button 
                                        onClick={() => document.getElementById('reviewInput')?.focus()}
                                        className="text-[10px] font-black uppercase tracking-widest bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-black"
                                    >
                                        Viết đánh giá
                                    </button>
                                </div>
                            </div>

                            {/* Review List */}
                            <div className="space-y-6">
                                {loadingReviews ? (
                                    <div className="text-center py-10"><i className="fas fa-spinner fa-spin text-3xl text-red-500"></i></div>
                                ) : reviews.length === 0 ? (
                                    <div className="text-center py-10 bg-white rounded-3xl border-2 border-dashed border-gray-200">
                                        <i className="fas fa-comments text-4xl text-gray-200 mb-2"></i>
                                        <p className="text-gray-400 text-sm">Chưa có đánh giá nào cho sản phẩm này.</p>
                                    </div>
                                ) : (
                                    reviews.map((r, i) => (
                                        <div key={r.review_id || i} className="group">
                                            <div className="flex gap-4">
                                                <img 
                                                    src={r.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(r.full_name || 'User')}&background=random&color=fff`}
                                                    className="w-10 h-10 rounded-2xl object-cover shadow-sm"
                                                    alt=""
                                                />
                                                <div className="flex-1">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="font-black text-gray-800 text-sm">{r.full_name}</span>
                                                        <span className="text-[10px] text-gray-300 font-bold">{new Date(r.created_at).toLocaleDateString('vi-VN')}</span>
                                                    </div>
                                                    <div className="flex text-amber-400 text-[10px] mb-2">
                                                        {[1,2,3,4,5].map(s => <i key={s} className={`fas fa-star ${s <= r.rating ? '' : 'text-gray-200'}`}></i>)}
                                                    </div>
                                                    <p className="text-gray-600 text-sm leading-relaxed mb-3 bg-white p-3 rounded-2xl rounded-tl-none inline-block shadow-sm">{r.comment}</p>
                                                    
                                                    {/* Official Admin Reply */}
                                                    {r.admin_reply && (
                                                        <div className="ml-4 mt-3 bg-blue-50 p-4 rounded-2xl border-l-4 border-blue-400 shadow-sm animate-in fade-in slide-in-from-left-4 duration-500">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <span className="text-[10px] font-black text-blue-600 uppercase tracking-tighter">PHẢN HỒI TỪ CỬA HÀNG</span>
                                                                <i className="fas fa-check-circle text-blue-500 text-[10px]"></i>
                                                            </div>
                                                            <p className="text-sm text-blue-800 leading-relaxed font-medium">{r.admin_reply}</p>
                                                        </div>
                                                    )}

                                                    {/* Threaded User Replies */}
                                                    {r.replies && r.replies.map((rp, idx) => (
                                                        <div key={rp.reply_id || idx} className="ml-8 mt-4 flex gap-3 animate-in fade-in duration-300">
                                                            <img 
                                                                src={rp.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(rp.full_name || 'User')}&background=random&color=fff`}
                                                                className="w-7 h-7 rounded-xl object-cover"
                                                                alt=""
                                                            />
                                                            <div className="flex-1">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <span className="font-bold text-xs text-gray-700">{rp.full_name}</span>
                                                                    <span className="text-[9px] text-gray-300">vừa xong</span>
                                                                </div>
                                                                <p className="text-xs text-gray-600 bg-white/50 px-3 py-2 rounded-xl inline-block border border-gray-100">{rp.reply_text}</p>
                                                            </div>
                                                        </div>
                                                    ))}

                                                    {/* Reply Action */}
                                                    <div className="mt-2 ml-4">
                                                        {replyingTo === r.review_id ? (
                                                            <div className="flex gap-2 mt-3 bg-white p-2 rounded-2xl shadow-inner border border-gray-100">
                                                                <input 
                                                                    autoFocus
                                                                    value={replyText}
                                                                    onChange={e => setReplyText(e.target.value)}
                                                                    placeholder="Viết phản hồi..."
                                                                    className="flex-1 bg-transparent border-none outline-none text-xs px-2"
                                                                    onKeyDown={e => e.key === 'Enter' && handleReplyReview(r.review_id)}
                                                                />
                                                                <button onClick={() => handleReplyReview(r.review_id)} className="bg-blue-500 text-white w-8 h-8 rounded-xl flex items-center justify-center hover:bg-blue-600 transition">
                                                                    <i className="fas fa-paper-plane text-xs"></i>
                                                                </button>
                                                                <button onClick={() => setReplyingTo(null)} className="text-gray-400 px-2 h-8 rounded-xl flex items-center justify-center hover:text-gray-600">
                                                                    <i className="fas fa-times text-xs"></i>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button 
                                                                onClick={() => setReplyingTo(r.review_id)}
                                                                className="text-[10px] font-black text-gray-400 hover:text-blue-500 uppercase tracking-widest flex items-center gap-1 transition-colors"
                                                            >
                                                                <i className="fas fa-reply-all"></i> Phản hồi
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Submit Review Form */}
                            <div className="mt-12 pt-10 border-t border-gray-200">
                                <h4 className="font-black text-gray-800 mb-6">ĐÁNH GIÁ CỦA BẠN</h4>
                                <div className="bg-white rounded-[2rem] p-6 shadow-xl border border-gray-100">
                                    <div className="flex gap-2 mb-6">
                                        {[1,2,3,4,5].map(s => (
                                            <button 
                                                key={s} 
                                                onClick={() => setRating(s)}
                                                onMouseEnter={() => setHoverRating(s)}
                                                onMouseLeave={() => setHoverRating(0)}
                                                className="text-4xl hover:scale-125 transition-transform"
                                            >
                                                <i className={`fas fa-star ${s <= (hoverRating || rating) ? 'text-amber-400 drop-shadow-sm' : 'text-gray-100'}`}></i>
                                            </button>
                                        ))}
                                    </div>
                                    <textarea 
                                        id="reviewInput"
                                        value={reviewText}
                                        onChange={e => setReviewText(e.target.value)}
                                        placeholder="Để lại cảm nhận của bạn về món ăn này nhé..."
                                        className="w-full bg-gray-50 rounded-2xl p-5 text-sm focus:ring-4 focus:ring-red-100 outline-none resize-none h-32 mb-6 border-none"
                                    />
                                    {reviewMsg && (
                                        <div className={`flex items-center gap-3 p-4 rounded-2xl mb-6 animate-in slide-in-from-top-2 duration-300 ${reviewMsg.startsWith('✅') ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                                            <i className={`fas ${reviewMsg.startsWith('✅') ? 'fa-check-circle' : 'fa-exclamation-circle'}`}></i>
                                            <p className="text-xs font-bold leading-none">{reviewMsg}</p>
                                        </div>
                                    )}
                                    <button 
                                        onClick={handleSubmitReview}
                                        disabled={submitting}
                                        className="w-full bg-gray-900 text-white rounded-2xl py-4 font-black flex items-center justify-center gap-3 hover:bg-black transition-all shadow-xl active:scale-95 disabled:opacity-50"
                                    >
                                        {submitting ? <><i className="fas fa-spinner fa-spin mr-2"></i>ĐANG GỬI...</> : <><i className="fas fa-paper-plane mr-2"></i>GỬI ĐÁNH GIÁ NGAY</>}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer: Add to Cart */}
                    <div className="p-6 md:p-8 border-t border-gray-100 bg-white/80 backdrop-blur-md">
                        <div className="flex items-center justify-between gap-6">
                            <div className="hidden md:block">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Tổng cộng</p>
                                <p className="text-2xl font-black text-red-600">{Number(displayPrice).toLocaleString()}đ</p>
                            </div>
                            <button
                                onClick={() => { onAddToCart(product); onClose(); }}
                                className="flex-1 md:flex-none md:min-w-[280px] fast-food-gradient text-white rounded-2xl py-4 md:py-5 font-black flex items-center justify-center gap-3 hover:shadow-2xl hover:-translate-y-1 transition-all active:scale-95 shadow-lg group"
                            >
                                <i className="fas fa-cart-plus text-xl group-hover:rotate-12 transition-transform"></i>
                                THÊM VÀO GIỎ HÀNG
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProductDetailModal;
