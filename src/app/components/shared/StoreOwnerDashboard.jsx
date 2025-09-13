import React, { useState, useEffect } from 'react';
import { doc, getDoc, addDoc, collection, query, where, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, appId } from '/firebase/config';
import Spinner from './shared/Spinner';
import Modal from './shared/Modal';

const StoreOwnerDashboard = ({ userId, setNotification }) => {
    const [isShopifyConnected, setIsShopifyConnected] = useState(false);
    const [showCampaignModal, setShowCampaignModal] = useState(false);
    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(true);

    const [campaignTitle, setCampaignTitle] = useState('');
    const [customerDiscount, setCustomerDiscount] = useState('');
    const [marketerCommission, setMarketerCommission] = useState('');

    useEffect(() => {
        const profilePath = `/artifacts/${appId}/users/${userId}/profile/data`;
        const unsubProfile = onSnapshot(doc(db, profilePath), (doc) => {
            if (doc.exists()) {
                setIsShopifyConnected(!!doc.data().shopifyConnected);
            }
        });

        const campaignsPath = `/artifacts/${appId}/public/data/campaigns`;
        const q = query(collection(db, campaignsPath), where("storeOwnerId", "==", userId));
        const unsubCampaigns = onSnapshot(q, (snapshot) => {
            const camps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCampaigns(camps);
            setLoading(false);
        });

        return () => {
            unsubProfile();
            unsubCampaigns();
        };
    }, [userId]);

    const handleConnectShopify = async () => {
        setNotification("Connecting to Shopify...");
        const profilePath = `/artifacts/${appId}/users/${userId}/profile/data`;
        await updateDoc(doc(db, profilePath), { shopifyConnected: true, storeName: "My Awesome Dropship Store" });
        setNotification("Shopify store connected successfully!");
    };

    const handleCreateCampaign = async (e) => {
        e.preventDefault();
        if (!customerDiscount || !marketerCommission || !campaignTitle) {
            setNotification("Please fill all fields.");
            return;
        }
        
        try {
            const campaignsPath = `/artifacts/${appId}/public/data/campaigns`;
            const profilePath = `/artifacts/${appId}/users/${userId}/profile/data`;
            const userProfile = await getDoc(doc(db, profilePath));

            await addDoc(collection(db, campaignsPath), {
                storeOwnerId: userId,
                storeName: userProfile.data()?.storeName || "Unnamed Store",
                campaignTitle,
                customerDiscount: Number(customerDiscount),
                marketerCommission: Number(marketerCommission),
                createdAt: serverTimestamp(),
                isActive: true,
            });
            setNotification("Campaign created!");
            setCampaignTitle('');
            setCustomerDiscount('');
            setMarketerCommission('');
            setShowCampaignModal(false);
        } catch (error) {
            console.error("Error creating campaign:", error);
            setNotification("Failed to create campaign.");
        }
    };

    return (
        <div className="p-8">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Store Owner Dashboard</h2>
            {!isShopifyConnected ? (
                <div className="bg-white p-6 rounded-lg shadow-md text-center">
                    <h3 className="text-xl font-semibold mb-4">Connect Your Store</h3>
                    <p className="text-gray-600 mb-6">To create campaigns, you first need to connect your Shopify store.</p>
                    <button onClick={handleConnectShopify} className="px-6 py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600">Connect to Shopify</button>
                </div>
            ) : (
                <div>
                    <button onClick={() => setShowCampaignModal(true)} className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 mb-6">Create New Campaign</button>
                    <h3 className="text-2xl font-semibold text-gray-700 mb-4">Your Campaigns</h3>
                    {loading ? <Spinner/> : campaigns.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {campaigns.map(c => (
                                <div key={c.id} className="bg-white p-6 rounded-lg shadow-md">
                                    <h4 className="text-xl font-bold text-gray-800">{c.campaignTitle}</h4>
                                    <p className="text-gray-600 mt-2">Customer Discount: <span className="font-semibold text-green-600">{c.customerDiscount}%</span></p>
                                    <p className="text-gray-600">Marketer Commission: <span className="font-semibold text-blue-600">{c.marketerCommission}%</span></p>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-gray-500">You haven't created any campaigns yet.</p>}
                </div>
            )}
            {showCampaignModal && (
                <Modal onClose={() => setShowCampaignModal(false)}>
                    <h3 className="text-2xl font-bold mb-4">New Campaign</h3>
                    <form onSubmit={handleCreateCampaign} className="space-y-4">
                        <input type="text" placeholder="Campaign Title (e.g., 'Summer Sale')" value={campaignTitle} onChange={e => setCampaignTitle(e.target.value)} className="w-full px-4 py-2 border rounded-lg" required />
                        <input type="number" placeholder="Customer Discount (%)" value={customerDiscount} onChange={e => setCustomerDiscount(e.target.value)} className="w-full px-4 py-2 border rounded-lg" required min="1" max="100" />
                        <input type="number" placeholder="Marketer Commission (%)" value={marketerCommission} onChange={e => setMarketerCommission(e.target.value)} className="w-full px-4 py-2 border rounded-lg" required min="1" max="100"/>
                        <button type="submit" className="w-full py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700">Create</button>
                    </form>
                </Modal>
            )}
        </div>
    );
};

export default StoreOwnerDashboard;
