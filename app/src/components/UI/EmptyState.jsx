import React from 'react';

// Friendly "nothing here yet" block with an optional action
const EmptyState = ({ icon: Icon, title, text, action }) => (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 animate-fade-in">
        {Icon && (
            <div className="w-16 h-16 rounded-2xl bg-brand-light text-brand flex items-center justify-center mb-4">
                <Icon className="text-3xl" />
            </div>
        )}
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {text && <p className="text-gray-500 mt-1 max-w-xs">{text}</p>}
        {action && <div className="mt-5">{action}</div>}
    </div>
);

export default EmptyState;
