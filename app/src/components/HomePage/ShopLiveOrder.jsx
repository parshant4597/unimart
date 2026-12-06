import axios from 'axios';
import React, { useEffect, useState } from 'react'
import { MdDone, MdOutlineCancel } from 'react-icons/md';

const ShopLiveOrder = ({ sortedOrders, user }) => {
    const [orders, setOrders] = useState(sortedOrders);

    useEffect(() => {
        setOrders(sortedOrders);
    }, [sortedOrders])
    
    async function cancelOrder(orderId) {
        try {
            const response = await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/order/cancel`, {
                orderId,
                shopkeeperId: user?._id,
            });
            setOrders((prevOrders) => prevOrders.filter((order) => order._id !== orderId));
        } catch (error) {
            // console.error("Error canceling the order:", error);


        }
    }
    
    async function markForPickup(orderId) {
        try {
            const response = await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/order/markForPickup`, {
                orderId,
                shopkeeperId: user?._id,
            });
            setOrders((prevOrders) =>
                prevOrders.map((order) =>
                    order._id === orderId ? { ...order, orderStatus: "Completed" } : order
                )
            );
        } catch (error) {
            // console.error("Error marking the order for pickup:", error);


        }
    }
    
    return (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 items-start">
            {
                orders.map((order) => {
                    // Filter items for the current shopkeeper
                    const filteredItems = order.productDetails.filter(
                        (product) => product?.item?.shopkeeperId === user._id
                    );

                    // Skip rendering if no matching items
                    if (filteredItems.length === 0) return null;

                    return (
                        <div
                            key={order._id}
                            className={order?.orderStatus === "Accepted" ?
                                "bg-white overflow-hidden border border-orange-200 border-t-8 border-t-orange-500 rounded-2xl shadow-card hover:shadow-lift hover:-translate-y-0.5 transition-all duration-200 animate-slide-up" :
                                "bg-white overflow-hidden border border-green-200 border-t-8 border-t-emerald-500 rounded-2xl shadow-card hover:shadow-lift hover:-translate-y-0.5 transition-all duration-200 animate-slide-up"}
                        >
                            {/* Header */}
                            <div className="bg-gray-100 p-4 rounded-t-lg">
                                <h5 className="text-lg font-semibold">Order #{order._id.slice(-6).toUpperCase()}</h5>
                                <p className="mt-1 text-sm text-gray-600">
                                    Status:{" "}
                                    <span className="text-green-600 font-medium">
                                        {order.orderStatus}
                                    </span>
                                </p>
                                <p className="text-sm text-gray-600">
                                    Prepayment:{" "}
                                    <span
                                        className={`font-medium ${order.prePayment ? "text-green-600" : "text-red-600"
                                            }`}
                                    >
                                        {order.prePayment ? "Yes" : "No"}
                                    </span>
                                </p>
                            </div>

                            {/* Products Section */}
                            <div className="p-4">
                                <h6 className="text-md font-medium mb-2">Products:</h6>
                                <ul className="space-y-2">
                                    {filteredItems.map((product, index) => (
                                        <li
                                            key={index}
                                            className="flex items-center space-x-4 text-sm text-gray-700"
                                        >
                                            <img
                                                src={product.item.productImg}
                                                alt={product.item.productName}
                                                className="w-12 h-12 object-cover rounded"
                                            />
                                            <div className="flex-1">
                                                <p className="font-medium">{product.item.productName}</p>
                                                <p className="text-xs text-gray-500">
                                                    {product.item.desc}
                                                </p>
                                            </div>
                                            <div>
                                                <p>Qty: {product.totalPrice / product.item.price}</p>
                                                <p>₹{product.totalPrice}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Footer */}
                            <div className="bg-gray-50 p-4 rounded-b-lg text-sm">
                                <p className="mb-2 font-medium text-green-700">
                                    You get {Math.ceil(0.87 * filteredItems.reduce((n, p) => n + (p.totalPrice || 0), 0))} pts once this order is delivered.
                                </p>
                                <p className="mb-1">
                                    Comments:{" "}
                                    <span className="font-medium text-gray-800">
                                        {order?.comments || "N/A"}
                                    </span>
                                </p>
                                <p className="mb-1">
                                    Delivery Person:{" "}
                                    <span className="font-medium text-gray-800">
                                        {order.deliveryPersonId?.name || "N/A"}
                                    </span>
                                </p>
                                <p>
                                    Contact:{" "}
                                    <span className="font-medium text-gray-800">
                                        {order.deliveryPersonId?.phone || "N/A"}
                                    </span>
                                </p>
                                <p className="text-xs text-gray-500 my-2">
                                    Created At:{" "}
                                    {new Date(order.createdAt).toLocaleString("en-US", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                    })}
                                </p>
                                {order?.orderStatus === "Pending" && (
                                    <div className='mt-3'>
                                        <p className="text-sm text-gray-500 mb-2">Waiting for a delivery partner to accept.</p>
                                        <button onClick={() => cancelOrder(order?._id)} className="btn w-full bg-white border border-red-200 text-red-600 hover:bg-red-50 text-sm">
                                            <MdOutlineCancel size={20} /> Decline and refund
                                        </button>
                                    </div>
                                )}
                                {order?.orderStatus === "Accepted" && (
                                    <div className='w-full justify-evenly gap-2 mt-3 flex'>
                                        <button onClick={() => markForPickup(order?._id)} className="btn flex-1 bg-green-600 hover:bg-green-700 text-white text-sm">
                                            <MdDone size={20} /> Mark ready
                                        </button>
                                        <button onClick={() => cancelOrder(order?._id)} className="btn flex-1 bg-white border border-red-200 text-red-600 hover:bg-red-50 text-sm">
                                            <MdOutlineCancel size={20} /> Decline
                                        </button>
                                    </div>
                                )}
                                {order?.orderStatus === "Completed" && (
                                    <p className="mt-3 text-sm font-medium text-indigo-700 bg-indigo-50 rounded-xl px-3 py-2">Ready. Waiting for the delivery partner to collect it.</p>
                                )}
                                {order?.orderStatus === "Out for Delivery" && (
                                    <p className="mt-3 text-sm font-medium text-orange-700 bg-orange-50 rounded-xl px-3 py-2">Picked up. On the way to the customer.</p>
                                )}
                            </div>
                        </div>
                    );
                })
            }
        </div>
    )
}

export default ShopLiveOrder
