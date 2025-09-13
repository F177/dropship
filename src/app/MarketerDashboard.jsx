'use client';

import React, { useState, useEffect } from 'react';
import { doc, getDoc, addDoc, collection, query, where, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, appId } from '/firebase/config';
import Spinner from './shared/Spinner';

const MarketerDashboard = ({ userId, userEmail, setNotification }) => {
    const [campaigns, setCampaigns] = useState([]);
    const [myCoupons, setMyCoupons] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const campaignsPath = `/artifacts/${appId}/public/data/campaigns`;
        const qCampaigns = query(collection(db, campaignsPath), where("isActive", "==", true));
        const unsubCampaigns = onSnapshot(qCampaigns, (snapshot) => {
            const camps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCampaigns(camps);
            setLoading(false);
        });

        const couponsPath = `/artifacts/${appId}/public/data/coupons`;
        const qCoupons = query(collection(db, couponsPath), where("marketerId", "==", userId));
        const unsubCoupons = onSnapshot(qCoupons, (snapshot) => {
            const coups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            const fetchCampaignDetails = async () => {
                const couponsWithDetails = await Promise.all(coups.map(async (coupon) => {
                    const campaignDoc = await getDoc(doc(db, `/artifacts/${appId}/public/data/campaigns`, coupon.campaignId));
                    return { ...coupon, campaign: campaignDoc.data() };
                }));
                setMyCoupons(couponsWithDetails);
            };
            if (coups.length > 0) fetchCampaignDetails();
            else setMyCoupons([]);
        });

        return () => {
            unsubCampaigns();
            unsubCoupons();
        };
    }, [userId]);
    
    const generateCoupon = async (campaign) => {
        try {
            const marketerUsername = userEmail.split('@')[0].toUpperCase();
            const couponCode = `${marketerUsername}-${campaign.customerDiscount}-${Math.random().toString(36).substring(2, 6)}`;
            
            const couponsPath = `/artifacts/${appId}/public/data/coupons`;
            await addDoc(collection(db, couponsPath), {
                marketerId: userId,
                campaignId: campaign.id,
                couponCode,
                uses: 0,
                earnings: 0,
                createdAt: serverTimestamp()
            });
            setNotification(`Coupon generated: ${couponCode}`);
        } catch (error) {
            console.error("Error generating coupon:", error);
            setNotification("Failed to generate coupon.");
        }
    };
    
    const simulateSale = async (couponId, currentUses) => {
        const couponRef = doc(db, `/artifacts/${appId}/public/data/coupons`, couponId);
        await updateDoc(couponRef, {
            uses: currentUses + 1
        });
        setNotification('Sale simulated! Coupon uses incremented.');
    };

    return (
        <div className="p-8">
            <h2 className="text-3xl font-bold text-gray-800 mb-8">Marketer Dashboard</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div>
                    <h3 className="text-2xl font-semibold text-gray-700 mb-4">Your Generated Coupons</h3>
                    {myCoupons.length > 0 ? (
                        <div className="space-y-4">
                            {myCoupons.map(c => (
                                <div key={c.id} className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center">
                                    <div>
                                        <p className="font-bold text-indigo-600 text-lg">{c.couponCode}</p>
                                        <p className="text-sm text-gray-500">{c.campaign?.campaignTitle || 'Campaign'}</p>
                                        <p className="text-sm text-gray-500">Uses: {c.uses}</p>
                                    </div>
                                    <button onClick={() => simulateSale(c.id, c.uses)} className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full hover:bg-green-200">Simulate Sale</button>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-gray-500">You haven't generated any coupons yet.</p>}
                </div>
                <div>
                    <h3 className="text-2xl font-semibold text-gray-700 mb-4">Campaign Marketplace</h3>
                    {loading ? <Spinner/> : campaigns.length > 0 ? (
                         <div className="space-y-4">
                            {campaigns.map(c => (
                                <div key={c.id} className="bg-white p-4 rounded-lg shadow-md">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h4 className="text-lg font-bold text-gray-800">{c.campaignTitle}</h4>
                                            <p className="text-sm text-gray-500">from {c.storeName}</p>
                                        </div>
                                        <button onClick={() => generateCoupon(c)} className="px-4 py-2 text-sm bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700">Generate Coupon</button>
                                    </div>
                                    <div className="mt-4 flex space-x-6">
                                        <p className="text-gray-700">Discount: <span className="font-semibold text-green-600">{c.customerDiscount}%</span></p>
                                        <p className="text-gray-700">Commission: <span className="font-semibold text-blue-600">{c.marketerCommission}%</span></p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-gray-500">No active campaigns available right now.</p>}
                </div>
            </div>
        </div>
    );
};

export default MarketerDashboard;

