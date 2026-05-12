import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Đọc từ cả 2 key để tương thích với hệ thống HTML cũ
        const stored = localStorage.getItem('currentUser') || localStorage.getItem('user');
        if (stored) {
            try {
                setCurrentUser(JSON.parse(stored));
            } catch {
                localStorage.removeItem('currentUser');
                localStorage.removeItem('user');
            }
        }
        setIsLoading(false);
    }, []);

    const login = (userData) => {
        setCurrentUser(userData);
        // Lưu cả 2 key để tương thích với public/index.js
        localStorage.setItem('currentUser', JSON.stringify(userData));
        localStorage.setItem('user', JSON.stringify(userData));
    };

    const logout = () => {
        if (!window.confirm('Bạn có chắc muốn đăng xuất?')) return;
        setCurrentUser(null);
        localStorage.removeItem('currentUser');
        localStorage.removeItem('user');
        localStorage.removeItem('authToken');
    };

    const updateUser = (newData) => {
        const updatedUser = { ...currentUser, ...newData };
        setCurrentUser(updatedUser);
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        localStorage.setItem('user', JSON.stringify(updatedUser));
    };

    return (
        <AuthContext.Provider value={{ currentUser, login, logout, updateUser, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
};
