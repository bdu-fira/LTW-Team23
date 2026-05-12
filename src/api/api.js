// src/api/api.js - Tập trung tất cả API calls

// NẾU DÙNG NGROK: Hãy dán link vào biến NGROK_URL dưới đây.
// Luu vao localStorage de khong phai sua code khi Pinggy/Ngrok doi link
const SAVED_NGROK_URL = localStorage.getItem('BACKEND_URL');
// Link Ngrok mac dinh (Hay thay doi link nay neu ban muon mac dinh la link khac)
const NGROK_URL = ""; 

// Kiem tra xem co dang dung che do Local hay khong
// Neu ban muon ep dung remote BE khi dang code tren localhost, hay set localStorage['USE_LOCAL'] = 'false'
const useLocal = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && 
                 localStorage.getItem('USE_LOCAL') !== 'false';

// Ep dung localhost cho moi truong phat trien
export const API_URL = "http://localhost:8000";
export const SOCKET_URL = "http://localhost:8000";

export const DEFAULT_HEADERS = {
    'ngrok-skip-browser-warning': 'true',
};

async function callAPI(endpoint, method = 'GET', data = null, isJSON = false) {
    const options = {
        method,
        headers: { ...DEFAULT_HEADERS }
    };

    if (data && (method === 'POST' || method === 'PUT')) {
        if (isJSON) {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(data);
        } else {
            options.headers['Content-Type'] = 'application/x-www-form-urlencoded';
            const formData = new URLSearchParams();
            for (const key in data) formData.append(key, data[key]);
            options.body = formData;
        }
    }

    try {
        const url = `${API_URL}${endpoint}`;
        console.log(`[API CALL] ${method} ${url}`, data);
        
        const response = await fetch(url, options);
        if (!response.ok) {
            console.error(`[API ERROR] Status: ${response.status}`, response.statusText);
            return { error: `HTTP ${response.status}: ${response.statusText}` };
        }
        return await response.json();
    } catch (error) {
        console.error('[API FATAL ERROR]', error);
        return { error: 'Lỗi kết nối đến server! Hãy kiểm tra link Ngrok trong api.js' };
    }
}

const api = {
    // Core
    test:                       () => callAPI('/test'),

    // Auth
    login:                      (username, password) => callAPI('/login', 'POST', { username, password }),
    register:                   (data) => callAPI('/register', 'POST', data),
    googleAuth:                 (token) => callAPI('/auth/google', 'POST', { token }, true),

    // User Profile
    getProfile:                 (userId) => callAPI(`/user/${userId}/profile`),
    updateProfile:              (userId, data) => callAPI(`/user/${userId}/profile`, 'PUT', data),

    // Products
    getProducts:                () => callAPI('/products'),
    getFeaturedProducts:        () => callAPI('/products/featured'),
    getProduct:                 (id) => callAPI(`/products/${id}`),
    searchProducts:             (keyword) => callAPI(`/products/search?keyword=${encodeURIComponent(keyword)}`),
    getProductsByCategory:      (id) => callAPI(`/products/category/${id}`),
    getCategories:              () => callAPI('/categories'),

    // Reviews
    getProductReviews:          (productId) => callAPI(`/products/${productId}/reviews`),
    submitReview:               (productId, data) => callAPI(`/products/${productId}/reviews`, 'POST', data, true),
    replyToReview:              (reviewId, data) => callAPI(`/reviews/${reviewId}/reply`, 'POST', data),

    // Cart
    getCart:                    (userId) => callAPI(`/cart/${userId}`),
    syncCart:                   (data) => callAPI('/cart/sync', 'POST', data, true),

    // Orders
    checkout:                   (data) => callAPI('/checkout', 'POST', data, true),
    getOrders:                  (userId) => callAPI(`/orders/user/${userId}/details`),

    // Promotions (public)
    getPromotions:              () => callAPI('/promotions'),
    validatePromo:              (data) => callAPI('/promotions/validate', 'POST', data, true),

    // Admin - Orders
    adminGetOrders:             () => callAPI('/admin/orders'),
    adminUpdateOrderStatus:     (orderId, status) => callAPI(`/admin/orders/${orderId}/status`, 'PUT', { status }, true),

    // Admin - Products
    adminCreateProduct:         (data) => callAPI('/products', 'POST', data),
    adminUpdateProduct:         (id, data) => callAPI(`/products/${id}`, 'PUT', data),
    adminDeleteProduct:         (id) => callAPI(`/products/${id}`, 'DELETE'),

    // Admin - Promotions
    adminGetPromotions:         () => callAPI('/admin/promotions'),
    adminCreateVoucher:         (data) => callAPI('/vouchers/create', 'POST', data, true),
    adminDeletePromotion:       (id) => callAPI(`/promotions/${id}`, 'DELETE'),
    adminTogglePromotion:       (id, isActive) => callAPI(`/promotions/${id}/toggle`, 'PUT', { is_active: isActive }, true),

    // Admin - Reviews
    adminGetReviews:            () => callAPI('/admin/reviews'),
    adminUpdateReviewStatus:    (id, status) => callAPI(`/admin/reviews/${id}/status`, 'PUT', { status }, true),
    adminReplyReview:           (id, reply) => callAPI(`/admin/reviews/${id}/reply`, 'PUT', { reply }, true),
    adminDeleteReview:          (id) => callAPI(`/admin/reviews/${id}`, 'DELETE'),

    // Admin - Users
    adminGetUsers:              () => callAPI('/admin/users'),
    adminUpdateUserRole:        (id, role) => callAPI(`/admin/users/${id}/role`, 'PUT', { role }, true),
    adminDeleteUser:            (id) => callAPI(`/admin/users/${id}`, 'DELETE'),

    // Admin - Stats
    adminGetSummary:            () => callAPI('/admin/stats/summary'),
    adminGetRevenue:            () => callAPI('/admin/stats/revenue'),
    
    // Notifications
    getNotifications:           (userId) => callAPI(`/notifications/${userId}`),
    markNotificationRead:       (id) => callAPI(`/notifications/${id}/read`, 'PUT'),
    markAllNotificationsRead:   (userId) => callAPI(`/notifications/user/${userId}/read-all`, 'PUT'),

    // Payment Proof (SCRUM-37, 40, 41)
    uploadPaymentProof:         (orderId, userId, file) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('user_id', userId);
        return fetch(`${API_URL}/orders/${orderId}/payment-proof`, {
            method: 'POST',
            headers: { 'ngrok-skip-browser-warning': 'true' },
            body: formData
        }).then(r => r.json()).catch(() => ({ error: 'Lỗi kết nối' }));
    },
    adminUpdatePaymentStatus:   (orderId, paymentStatus) => callAPI(`/admin/orders/${orderId}/payment-status`, 'PUT', { payment_status: paymentStatus }, true),

    // Addresses
    getAddresses:               (userId) => callAPI(`/user/${userId}/addresses`),
    addAddress:                 (userId, data) => callAPI(`/user/${userId}/addresses`, 'POST', data),
    updateAddress:              (addressId, data) => callAPI(`/user/addresses/${addressId}`, 'PUT', data),
    deleteAddress:              (addressId) => callAPI(`/user/addresses/${addressId}`, 'DELETE'),
};

export { api };
export default api;
