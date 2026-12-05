import React from 'react'
import { FiArrowDownLeft, FiArrowUpRight } from 'react-icons/fi';

const formatDate = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const Transaction = ({ value, date, title, style }) => {
    const credit = value > 0;
    return (
        <div style={style} className='flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50 transition-colors animate-fade-in'>
            <div className='flex items-center gap-3 min-w-0'>
                <span className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${credit ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                    {credit ? <FiArrowDownLeft size={20} /> : <FiArrowUpRight size={20} />}
                </span>
                <div className='min-w-0'>
                    <p className='font-medium truncate'>{title}</p>
                    <p className='text-xs text-gray-500'>{formatDate(date)}</p>
                </div>
            </div>
            <p className={`shrink-0 font-semibold tabular-nums ${credit ? 'text-green-600' : 'text-gray-900'}`}>
                {credit ? '+' : ''}{value} pts
            </p>
        </div>
    )
}

export default Transaction
