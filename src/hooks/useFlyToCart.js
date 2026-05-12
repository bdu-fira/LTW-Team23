import React, { useRef, useCallback } from 'react';

/**
 * useFlyToCart — Hook quản lý animation "bay vào giỏ hàng"
 *
 * @param {React.RefObject} cartIconRef - ref trỏ tới icon giỏ hàng trên Header
 * @returns {{ triggerFly, FlyContainer }} — hàm kích hoạt và component render
 */
const useFlyToCart = (cartIconRef) => {
    const containerRef = useRef(null);

    /**
     * triggerFly(imageUrl, sourceElement)
     * - imageUrl: URL ảnh mon ăn
     * - sourceElement: nút "+" hoặc DOM element xuất phát
     */
    const triggerFly = useCallback((imageUrl, sourceEl) => {
        if (!sourceEl || !cartIconRef?.current || !containerRef.current) return;

        const cartRect = cartIconRef.current.getBoundingClientRect();
        const srcRect = sourceEl.getBoundingClientRect();

        // Starting position = center of source element
        const startX = srcRect.left + srcRect.width / 2;
        const startY = srcRect.top + srcRect.height / 2;

        // Ending position = center of cart icon
        const endX = cartRect.left + cartRect.width / 2;
        const endY = cartRect.top + cartRect.height / 2;

        // Create fly element
        const fly = document.createElement('img');
        fly.src = imageUrl || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=80';
        fly.className = 'fly-item';
        fly.style.cssText = `
            left: ${startX - 20}px;
            top: ${startY - 20}px;
            width: 40px;
            height: 40px;
            --fly-x: ${endX - startX}px;
            --fly-y: ${endY - startY}px;
            --fly-x-mid: ${(endX - startX) * 0.3}px;
            --fly-y-mid: ${Math.min(endY - startY - 80, -60)}px;
        `;

        document.body.appendChild(fly);

        // Trigger cart bounce
        if (cartIconRef.current) {
            cartIconRef.current.classList.remove('cart-bounce');
            void cartIconRef.current.offsetWidth; // reflow
        }

        // Remove fly element after animation
        setTimeout(() => {
            fly.remove();
            // Add bounce to cart icon
            if (cartIconRef.current) {
                cartIconRef.current.classList.add('cart-bounce');
                setTimeout(() => cartIconRef.current?.classList.remove('cart-bounce'), 700);
            }
        }, 800);

    }, [cartIconRef]);

    return { triggerFly, containerRef };
};

export default useFlyToCart;
