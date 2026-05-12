import React, { useState, useRef, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './layout/Navbar';
import Footer from './layout/Footer';
import Home from './pages/Home';
import MenuPage from './pages/MenuPage';
import KhuyenMaiPage from './pages/KhuyenMaiPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import AuthModal from './components/AuthModal';
import CartDrawer from './components/CartDrawer';
import ProductDetailModal from './components/ProductDetailModal';
import MobileBottomNav from './components/MobileBottomNav';
import BackendStatus from './components/BackendStatus';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { Toaster } from 'react-hot-toast';
import './assets/css/style.css';

// ── Page Transition Wrapper ──
const PageTransition = ({ children }) => {
    const location = useLocation();
    return (
        <div
            key={location.pathname}
            className="animate-fadeUp"
            style={{ animationDuration: '0.4s' }}
        >
            {children}
        </div>
    );
};

// ── Confetti Effect ──
const triggerConfetti = () => {
    const colors = ['#FF5733', '#C70039', '#FF9A50', '#FFD700', '#00C9A7'];
    const container = document.body;
    for (let i = 0; i < 80; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.cssText = `
            left: ${Math.random() * 100}vw;
            top: -20px;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            width: ${Math.random() * 10 + 6}px;
            height: ${Math.random() * 10 + 6}px;
            border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
            animation-duration: ${Math.random() * 2 + 2}s;
            animation-delay: ${Math.random() * 0.5}s;
            transform: rotate(${Math.random() * 360}deg);
        `;
        container.appendChild(piece);
        setTimeout(() => piece.remove(), 4000);
    }
};

function AppContent() {
    const { currentUser, logout } = useAuth();
    const location = useLocation();
    const isAdminPage = location.pathname.startsWith('/admin');

    // Auth modal
    const [authModal, setAuthModal] = useState({ open: false, tab: 'login' });
    const openAuth = (tab = 'login') => setAuthModal({ open: true, tab });
    const closeAuth = () => setAuthModal({ open: false, tab: 'login' });

    // Cart state
    const [cartItems, setCartItems] = useState([]);
    const [cartOpen, setCartOpen] = useState(false);
    const [cartBounce, setCartBounce] = useState(false);

    // Product detail modal
    const [detailProduct, setDetailProduct] = useState(null);

    // Cart icon ref for fly-to-cart
    const cartIconRef = useRef(null);

    const cartCount = cartItems.reduce((s, i) => s + (i.qty || 1), 0);

    const triggerCartBounce = useCallback(() => {
        setCartBounce(true);
        setTimeout(() => setCartBounce(false), 700);
    }, []);

    const handleAddToCart = useCallback((product) => {
        if (!currentUser) { openAuth('login'); return; }
        if (currentUser.role === 'admin') { return; }

        setCartItems(prev => {
            const exist = prev.find(i => i.product_id === product.product_id);
            if (exist) {
                return prev.map(i =>
                    i.product_id === product.product_id ? { ...i, qty: (i.qty || 1) + 1 } : i
                );
            }
            return [...prev, { ...product, qty: 1 }];
        });
        triggerCartBounce();
        setCartOpen(true);
    }, [currentUser, triggerCartBounce]);

    const handleUpdateQty = useCallback((productId, newQty) => {
        if (newQty <= 0) {
            setCartItems(prev => prev.filter(i => i.product_id !== productId));
            return;
        }
        setCartItems(prev =>
            prev.map(i => i.product_id === productId ? { ...i, qty: newQty } : i)
        );
    }, []);

    const handleRemoveItem = useCallback((productId) => {
        setCartItems(prev => prev.filter(i => i.product_id !== productId));
    }, []);

    return (
        <div className="min-h-screen bg-[#fafafa]" style={{ fontFamily: "'Roboto', sans-serif" }}>
            {!isAdminPage && (
                <Navbar
                    currentUser={currentUser}
                    onOpenAuth={openAuth}
                    onToggleCart={() => setCartOpen(o => !o)}
                    cartCount={cartCount}
                    onLogout={logout}
                    cartBounce={cartBounce}
                    cartIconRef={cartIconRef}
                />
            )}

            <PageTransition>
                <Routes>
                    <Route path="/" element={
                        <Home
                            onAddToCart={handleAddToCart}
                            onOpenDetail={setDetailProduct}
                            cartIconRef={cartIconRef}
                        />
                    } />
                    <Route path="/menu" element={
                        <MenuPage
                            onAddToCart={handleAddToCart}
                            onOpenDetail={setDetailProduct}
                            cartIconRef={cartIconRef}
                        />
                    } />
                    <Route path="/khuyenmai" element={<KhuyenMaiPage />} />
                    <Route path="/profile" element={<ProfilePage onOpenAuth={openAuth} />} />
                    <Route path="/admin" element={<AdminPage />} />
                </Routes>
            </PageTransition>

            {!isAdminPage && <Footer />}

            {/* Mobile Bottom Nav */}
            {!isAdminPage && (
                <MobileBottomNav
                    currentUser={currentUser}
                    cartCount={cartCount}
                    onOpenAuth={openAuth}
                    onToggleCart={() => setCartOpen(o => !o)}
                />
            )}

            {/* Auth Modal */}
            <AuthModal
                isOpen={authModal.open}
                defaultTab={authModal.tab}
                onClose={closeAuth}
            />

            {/* Cart Drawer */}
            <CartDrawer
                isOpen={cartOpen}
                onClose={() => setCartOpen(false)}
                cartItems={cartItems}
                onUpdateQty={handleUpdateQty}
                onRemove={handleRemoveItem}
                onOpenAuth={openAuth}
                onCheckoutSuccess={triggerConfetti}
            />

            {/* Product Detail Modal */}
            <ProductDetailModal
                product={detailProduct}
                isOpen={!!detailProduct}
                onClose={() => setDetailProduct(null)}
                onAddToCart={handleAddToCart}
            />

            <BackendStatus />

            {/* Toast */}
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        fontFamily: "'Lexend', sans-serif",
                        fontSize: '13px',
                        fontWeight: 600,
                        borderRadius: '14px',
                        padding: '12px 16px',
                    },
                    success: {
                        iconTheme: { primary: '#FF5733', secondary: '#fff' },
                    },
                }}
            />
        </div>
    );
}

function App() {
    return (
        <AuthProvider>
            <SocketProvider>
                <Router>
                    <AppContent />
                </Router>
            </SocketProvider>
        </AuthProvider>
    );
}

export default App;
