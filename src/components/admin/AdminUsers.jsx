import React, { useState, useEffect } from 'react';
import { API_URL } from '../../api/api';

const AdminUsers = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [updating, setUpdating] = useState(null);

    useEffect(() => { fetchUsers(); }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_URL}/admin/users`, {
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (Array.isArray(data)) setUsers(data);
        } catch (err) {
            console.error('Error fetching users:', err);
        } finally {
            setLoading(false);
        }
    };

    const toggleRole = async (user) => {
        const newRole = user.role === 'admin' ? 'customer' : 'admin';
        const label = newRole === 'admin' ? 'thêm quyền Admin' : 'hạ xuống Khách hàng';
        if (!window.confirm(`Bạn muốn ${label} cho tài khoản "${user.username}"?`)) return;

        setUpdating(user.user_id);
        try {
            const res = await fetch(`${API_URL}/admin/users/${user.user_id}/role`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ role: newRole })
            });
            const data = await res.json();
            if (data.success) {
                setUsers(prev => prev.map(u => u.user_id === user.user_id ? { ...u, role: newRole } : u));
            } else {
                alert(data.error || 'Lỗi cập nhật');
            }
        } catch {
            alert('Lỗi kết nối server');
        } finally {
            setUpdating(null);
        }
    };

    const deleteUser = async (user) => {
        if (user.role === 'admin') { alert('Không thể xóa tài khoản Admin!'); return; }
        if (!window.confirm(`Xóa tài khoản "${user.username}"? Thao tác không thể hoàn tác.`)) return;
        try {
            const res = await fetch(`${API_URL}/admin/users/${user.user_id}`, {
                method: 'DELETE',
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            const data = await res.json();
            if (data.success) {
                setUsers(prev => prev.filter(u => u.user_id !== user.user_id));
            } else {
                alert(data.error || 'Lỗi xóa tài khoản');
            }
        } catch {
            alert('Lỗi kết nối server');
        }
    };

    const filteredUsers = users.filter(u =>
        !searchTerm ||
        (u.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const customerCount = users.filter(u => u.role === 'customer').length;
    const adminCount = users.filter(u => u.role === 'admin').length;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                </div>
                <div className="flex gap-2">
                    <div className="relative">
                        <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                        <input
                            type="text"
                            placeholder="Tìm tên, email..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="pl-9 pr-4 py-2.5 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none w-52"
                        />
                    </div>
                    <button onClick={fetchUsers} className="p-2.5 bg-white border border-gray-100 rounded-xl text-gray-400 hover:text-red-500 transition">
                        <i className="fas fa-sync-alt"></i>
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50/80 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Người dùng</th>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Email</th>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Điện thoại</th>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">Vai trò</th>
                                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-16 text-center">
                                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-500 mx-auto mb-2"></div>
                                        <p className="text-gray-400 text-sm">Đang tải...</p>
                                    </td>
                                </tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-16 text-center text-gray-400">
                                        <i className="fas fa-users text-4xl text-gray-200 block mb-2"></i>
                                        Không tìm thấy người dùng nào
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map(user => {
                                    const isAdmin = user.role === 'admin';
                                    const isUpdating = updating === user.user_id;
                                    return (
                                        <tr key={user.user_id} className="group hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-9 h-9 ${isAdmin ? 'bg-red-100' : 'bg-gray-100'} rounded-xl flex items-center justify-center flex-shrink-0`}>
                                                        <span className={`text-sm font-black ${isAdmin ? 'text-red-500' : 'text-gray-500'}`}>
                                                            {(user.full_name || user.username || '?')[0].toUpperCase()}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-gray-800 text-sm">{user.full_name || '—'}</p>
                                                        <p className="text-[10px] text-gray-400">@{user.username}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-xs text-gray-500">{user.email || '—'}</td>
                                            <td className="px-6 py-4 text-xs text-gray-500">{user.phone || '—'}</td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
                                                    isAdmin
                                                        ? 'bg-red-50 text-red-500 border-red-100'
                                                        : 'bg-green-50 text-green-600 border-green-100'
                                                }`}>
                                                    {isAdmin ? '🛡 Admin' : '👤 Khách'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => toggleRole(user)}
                                                        disabled={isUpdating}
                                                        className={`px-2 py-1.5 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
                                                            isAdmin
                                                                ? 'bg-yellow-50 text-yellow-600 hover:bg-yellow-500 hover:text-white'
                                                                : 'bg-blue-50 text-blue-500 hover:bg-blue-500 hover:text-white'
                                                        } disabled:opacity-50`}
                                                        title={isAdmin ? 'Hạ xuống Khách' : 'Nâng lên Admin'}
                                                    >
                                                        {isUpdating ? (
                                                            <i className="fas fa-spinner fa-spin"></i>
                                                        ) : (
                                                            <i className={`fas ${isAdmin ? 'fa-user-minus' : 'fa-user-shield'}`}></i>
                                                        )}
                                                        {isAdmin ? 'Hạ role' : 'Thêm Admin'}
                                                    </button>
                                                    {!isAdmin && (
                                                        <button
                                                            onClick={() => deleteUser(user)}
                                                            className="w-8 h-8 bg-red-50 text-red-400 rounded-lg hover:bg-red-500 hover:text-white transition flex items-center justify-center"
                                                            title="Xóa tài khoản"
                                                        >
                                                            <i className="fas fa-trash text-xs"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdminUsers;
