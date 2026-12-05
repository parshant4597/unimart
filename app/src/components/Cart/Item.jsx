import React from 'react'

const Item = ({ ItemName, ItemImg, ItemPrice, ItemQty, isVeg }) => {
  return (
    <div className='flex items-center gap-4 p-4'>
      <img src={ItemImg} alt={ItemName} className='w-16 h-16 rounded-xl object-cover bg-gray-100 shrink-0' />
      <div className='flex-1 min-w-0'>
        <p className='font-semibold truncate flex items-center gap-2'>
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isVeg ? 'bg-green-600' : 'bg-red-700'}`} />
          {ItemName}
        </p>
        <p className='text-sm text-gray-500'>₹{ItemPrice} × {ItemQty}</p>
      </div>
      <p className='font-semibold tabular-nums'>₹{ItemPrice * ItemQty}</p>
    </div>
  )
}

export default Item
