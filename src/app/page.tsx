'use client'

import React, { useState, useEffect } from 'react';
import { signOut, onAuthStateChanged, signInAnonymously, signInWithCustomToken, User } from 'firebase/auth';
import { doc, getDoc, DocumentData } from 'firebase/firestore';
import { auth, db, appId } from '/firebase/config';

import Spinner from './components/shared/Spinner';
import AuthPage from './AuthPage';
import Navbar from './components/shared/Navbar';
import StoreOwnerDashboard from './components/shared/StoreOwnerDashboard';
import MarketerDashboard from './MarketerDashboard';

// Define an interface for our user data structure for TypeScript
interface UserProfile {
  role: 'storeOwner' | 'marketer';
  email: string;
}

export default function Home() {
    const [user, setUser] = useState<User | null>(null);
    const [userData, setUserData] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [notification, setNotification] = useState('');

    useEffect(() => {
        const handleAuth = async () => {
            // Check if __initial_auth_token is defined on the window object
            const token = (typeof window !== 'undefined' && (window as any).__initial_auth_token) ? (window as any).__initial_auth_token : null;
            
            if (token) {
                try {
                    await signInWithCustomToken(auth, token);
                } catch (e) {
                    console.error("Custom token sign-in failed, trying anonymous.", e);
                    await signInAnonymously(auth);
                }
            } else {
                // Sign in anonymously if no token is present
                if (auth.currentUser === null) {
                    await signInAnonymously(auth);
                }
            }
        };
        handleAuth();
    }, []);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser: User | null) => {
            if (currentUser && !currentUser.isAnonymous) {
                setUser(currentUser);
                const userDocPath = `/artifacts/${appId}/users/${currentUser.uid}/profile/data`;
                const docSnap = await getDoc(doc(db, userDocPath));
                if (docSnap.exists()) {
                    setUserData(docSnap.data() as UserProfile);
                } else {
                    setUserData(null);
                }
            } else {
                setUser(null);
                setUserData(null);
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (notification) {
            const timer = setTimeout(() => setNotification(''), 3000);
            return () => clearTimeout(timer);
        }
    }, [notification]);

    const handleSignOut = async () => {
        await signOut(auth);
        setNotification('You have been signed out.');
    };
    
    const renderContent = () => {
        if (loading) {
            return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;
        }

        if (user && userData) {
            return (
                <div className="min-h-screen bg-gray-100">
                    <Navbar user={user} userData={userData} handleSignOut={handleSignOut} />
                    <main className="container mx-auto px-6 py-4">
                        {userData.role === 'storeOwner' && <StoreOwnerDashboard userId={user.uid} setNotification={setNotification} />}
                        {userData.role === 'marketer' && <MarketerDashboard userId={user.uid} userEmail={user.email!} setNotification={setNotification} />}
                    </main>
                </div>
            );
        }
        
        return <AuthPage setNotification={setNotification} />;
    };

    return (
        <>
            {notification && (
                <div className="fixed top-5 right-5 bg-blue-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-pulse">
                    {notification}
                </div>
            )}
            {renderContent()}
        </>
    );
}

