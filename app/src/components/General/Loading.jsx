import React from 'react';

// size: "sm" for inside buttons, default for page sections
const Loading = ({ size = "md", light = false }) => {
    const dims = size === "sm" ? "w-5 h-5 border-2" : "w-10 h-10 border-4";
    const colors = light ? "border-white/40 border-t-white" : "border-gray-200 border-t-brand";
    return (
        <div className="flex items-center justify-center" aria-label="Loading">
            <div className={`${dims} ${colors} rounded-full animate-spin`} />
        </div>
    );
};

export default Loading;
