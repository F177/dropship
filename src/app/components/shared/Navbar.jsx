import React from 'react';

const Navbar = ({ user, userData, handleSignOut }) => {
    return (
        <header className="bg-white shadow-sm">
            <nav className="container mx-auto px-6 py-3 flex justify-between items-center">
                <h1 className="text-xl font-bold text-indigo-600">CouponDeals</h1>
                <div>
                    <span className="text-gray-600 mr-4">{user.email} ({userData.role})</span>
                    <button onClick={handleSignOut} className="px-4 py-2 bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600">Logout</button>
                </div>
            </nav>
        </header>
    );
};

export default Navbar;
