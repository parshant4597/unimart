import React from 'react';

// Grey placeholder with a moving shine, shown while data loads
export const Skeleton = ({ className = '' }) => (
    <div className={`relative overflow-hidden bg-gray-200/80 rounded-xl ${className}`}>
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </div>
);

export const CardSkeleton = () => (
    <div className="card overflow-hidden">
        <Skeleton className="h-40 rounded-none" />
        <div className="p-4 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
        </div>
    </div>
);

export const ListSkeleton = ({ rows = 3 }) => (
    <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="card p-4 flex items-center gap-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                </div>
            </div>
        ))}
    </div>
);
