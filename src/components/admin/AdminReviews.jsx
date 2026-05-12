import React, { useState, useEffect } from 'react';
import { API_URL } from '../../api/api';

const AdminReviews = () => {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('all');
    const [replyModal, setReplyModal] = useState({ open: false, reviewId: null, existing: '' });
    const [replyText, setReplyText] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => { fetchReviews(); }, []);

    const fetchReviews = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_URL}/admin/reviews`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (Array.isArray(data)) setReviews(data);
        } catch (err) {
            console.error('Error fetching reviews:', err);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (reviewId, status) => {
        const label = status === 'approved' ? 'Phê duyệt' : 'Từ chối';
        if (!window.confirm(`${label} đánh giá này?`)) return;
        try {
            const res = await fetch(`${API_URL}/admin/reviews/${reviewId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ status })
            });
            const data = await res.json();
            if (data.success) {
                setReviews(prev => prev.map(r => r.review_id === reviewId ? { ...r, status } : r));
            } else {
                alert(data.error || 'Lỗi cập nhật');
            }
        } catch {
            alert('Lỗi kết nối server');
        }
    };

    const handleReplySubmit = async () => {
        if (!replyText.trim()) return;
        setSubmitting(true);
        try {
            const res = await fetch(`${API_URL}/admin/reviews/${replyModal.reviewId}/reply`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ reply: replyText.trim() })
            });
            const data = await res.json();
            if (data.success) {
                setReviews(prev => prev.map(r =>
                    r.review_id === replyModal.reviewId ? { ...r, admin_reply: replyText.trim() } : r
                ));
                setReplyModal({ open: false, reviewId: null, existing: '' });
                setReplyText('');
            } else {
                alert(data.error || 'Lỗi gửi phản hồi');
            }
        } catch {
            alert('Lỗi kết nối server');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (reviewId) => {
        if (!window.confirm('Xóa vĩnh viễn đánh giá này? Thao tác không thể hoàn tác.')) return;
        try {
            const res = await fetch(`${API_URL}/admin/reviews/${reviewId}`, {
                method: 'DELETE',
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (data.success) {
                setReviews(prev => prev.filter(r => r.review_id !== reviewId));
            } else {
                alert(data.error || 'Lỗi xóa đánh giá');
            }
        } catch {
            alert('Lỗi kết nối server');
        }
    };

    const openReplyModal = (review) => {
        setReplyModal({ open: true, reviewId: review.review_id, existing: review.admin_reply || '' });
        setReplyText(review.admin_reply || '');
    };

    const filteredReviews = reviews.filter(r => {
        if (filterStatus === 'all') return true;
        return r.status === filterStatus;
    });

    const stats = {
        all: reviews.length,
        pending: reviews.filter(r => r.status === 'pending' || !r.status).length,
        approved: reviews.filter(r => r.status === 'approved').length,
        rejected: reviews.filter(r => r.status === 'rejected').length,
    };

    const renderStars = (rating) => (
        <div className="flex text-yellow-400 gap-0.5">
            {Array(5).fill(0).map((_, i) => (
                <i key={i} className={`${i < rating ? 'fas' : 'far'} fa-star text-xs`}></i>
            ))}
        </div>
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                </div>
                <button onClick={fetchReviews} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-100 rounded-xl text-gray-400 hover:text-red-500 transition text-sm font-bold">
                    <i className="fas fa-sync-alt"></i> Làm mới
                </button>
            </div>

            {/* Filter tabs */}
            <div className="flex gap-2 flex-wrap">
                {[
                    { key: 'all', label: `Tất cả (${stats.all})`, color: 'bg-gray-100 text-gray-700' },
                    { key: 'pending', label: `Chờ duyệt (${stats.pending})`, color: 'bg-yellow-100 text-yellow-700' },
                    { key: 'approved', label: `Đã duyệt (${stats.approved})`, color: 'bg-green-100 text-green-700' },
                    { key: 'rejected', label: `Đã từ chối (${stats.rejected})`, color: 'bg-red-100 text-red-700' },
                ].map(f => (
                    <button
                        key={f.key}
                        onClick={() => setFilterStatus(f.key)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition ${filterStatus === f.key ? f.color + ' shadow-sm' : 'bg-white border border-gray-100 text-gray-500 hover:bg-gray-50'}`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {loading ? (
                    [1, 2, 3, 4].map(i => (
                        <div key={i} className="bg-white p-6 rounded-3xl border border-gray-100 animate-pulse">
                            <div className="flex space-x-3 mb-4">
                                <div className="w-12 h-12 bg-gray-100 rounded-full"></div>
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 bg-gray-100 rounded w-1/3"></div>
                                    <div className="h-3 bg-gray-100 rounded w-1/4"></div>
                                </div>
                            </div>
                            <div className="h-10 bg-gray-100 rounded w-full"></div>
                        </div>
                    ))
                ) : filteredReviews.length === 0 ? (
                    <div className="col-span-full py-20 text-center text-gray-400 bg-white rounded-3xl border border-dashed border-gray-200">
                        <i className="fas fa-star text-4xl text-gray-200 mb-3 block"></i>
                        Không có đánh giá nào {filterStatus !== 'all' ? `ở trạng thái này` : ''}.
                    </div>
                ) : filteredReviews.map(rev => {
                    const statusStyles = {
                        approved: 'bg-green-50 text-green-600',
                        rejected: 'bg-red-50 text-red-600',
                        pending: 'bg-yellow-50 text-yellow-600',
                    };
                    const statusLabel = { approved: '✓ Đã duyệt', rejected: '✗ Từ chối', pending: '⏳ Chờ duyệt' };
                    const currentStatus = rev.status || 'pending';

                    return (
                        <div key={rev.review_id} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                            {/* Header */}
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-3">
                                    <img
                                        src={rev.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(rev.user_name || 'User')}&background=random&color=fff`}
                                        className="w-11 h-11 rounded-2xl object-cover"
                                        alt="User"
                                    />
                                    <div>
                                        <h4 className="font-bold text-gray-800 text-sm">{rev.user_name}</h4>
                                        <p className="text-[10px] text-gray-400">
                                            {new Date(rev.created_at).toLocaleDateString('vi-VN')}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {renderStars(rev.rating)}
                                    <button
                                        onClick={() => handleDelete(rev.review_id)}
                                        className="text-gray-200 hover:text-red-500 transition ml-1"
                                        title="Xóa đánh giá"
                                    >
                                        <i className="fas fa-trash text-xs"></i>
                                    </button>
                                </div>
                            </div>

                            {/* Tags */}
                            <div className="flex gap-2 flex-wrap mb-3">
                                <span className="text-[10px] bg-red-50 text-red-500 px-2.5 py-1 rounded-full font-bold">
                                    {rev.product_name}
                                </span>
                                <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${statusStyles[currentStatus] || statusStyles.pending}`}>
                                    {statusLabel[currentStatus] || statusLabel.pending}
                                </span>
                            </div>

                            {/* Comment */}
                            <p className="text-gray-600 italic text-sm mb-3 leading-relaxed bg-gray-50 rounded-xl p-3">
                                "{rev.comment || 'Không có bình luận'}"
                            </p>

                            {/* Admin Reply */}
                            {rev.admin_reply && (
                                <div className="mt-2 p-3 bg-blue-50 rounded-xl">
                                    <p className="text-xs font-black text-blue-600 uppercase tracking-widest mb-1">
                                        <i className="fas fa-reply mr-1"></i>Phản hồi của Admin:
                                    </p>
                                    <p className="text-xs text-blue-700 leading-relaxed">{rev.admin_reply}</p>
                                </div>
                            )}

                            {/* Actions */}
                            <div className="mt-4 pt-3 border-t border-gray-50 flex gap-2 flex-wrap">
                                {currentStatus !== 'approved' && (
                                    <button
                                        onClick={() => updateStatus(rev.review_id, 'approved')}
                                        className="text-[10px] font-black uppercase tracking-widest bg-green-500 text-white px-3 py-1.5 rounded-xl hover:bg-green-600 transition"
                                    >
                                        <i className="fas fa-check mr-1"></i>Duyệt
                                    </button>
                                )}
                                {currentStatus !== 'rejected' && (
                                    <button
                                        onClick={() => updateStatus(rev.review_id, 'rejected')}
                                        className="text-[10px] font-black uppercase tracking-widest bg-red-50 text-red-500 px-3 py-1.5 rounded-xl hover:bg-red-500 hover:text-white transition"
                                    >
                                        <i className="fas fa-ban mr-1"></i>Từ chối
                                    </button>
                                )}
                                <button
                                    onClick={() => openReplyModal(rev)}
                                    className="text-[10px] font-black uppercase tracking-widest border border-blue-400 text-blue-500 px-3 py-1.5 rounded-xl hover:bg-blue-50 transition"
                                >
                                    <i className="fas fa-reply mr-1"></i>{rev.admin_reply ? 'Sửa phản hồi' : 'Phản hồi'}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Reply Modal */}
            {replyModal.open && (
                <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-800">Phản hồi đánh giá</h3>
                            <button onClick={() => setReplyModal({ open: false })} className="text-gray-400 hover:text-gray-600">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <div className="p-6">
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Nội dung phản hồi</label>
                            <textarea
                                value={replyText}
                                onChange={e => setReplyText(e.target.value)}
                                rows={4}
                                placeholder="Nhập phản hồi của bạn..."
                                className="w-full bg-gray-50 rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-400 outline-none resize-none"
                            />
                            <div className="flex gap-3 mt-4">
                                <button
                                    onClick={handleReplySubmit}
                                    disabled={submitting || !replyText.trim()}
                                    className="flex-1 bg-blue-500 text-white py-3 rounded-xl font-bold hover:bg-blue-600 transition disabled:opacity-50"
                                >
                                    {submitting ? <><i className="fas fa-spinner fa-spin mr-2"></i>Đang gửi...</> : 'Gửi phản hồi'}
                                </button>
                                <button
                                    onClick={() => setReplyModal({ open: false })}
                                    className="px-6 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition"
                                >
                                    Hủy
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminReviews;
