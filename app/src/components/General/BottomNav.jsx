import React, { useContext } from 'react'
import { AiFillHome, AiOutlineUser, AiOutlineWallet } from 'react-icons/ai'
import { NavLink } from 'react-router-dom'
import { BiFoodMenu } from "react-icons/bi";
import { MdAdminPanelSettings, MdOutlineLocalPrintshop } from "react-icons/md";
import { IoBagCheckOutline } from "react-icons/io5";
import { UserDataContext } from '../../context/UserContext';
import Logo from './Logo';

// Phone: fixed bar at the bottom. Laptop (lg and up): fixed sidebar on the left.
const BottomNav = () => {
    const { user } = useContext(UserDataContext);

    const links = [
        user?.role !== 'Admin' && { to: '/', label: 'Home', icon: AiFillHome, end: true },
        user?.role === 'Admin' && { to: '/admininsights', label: 'Admin', icon: MdAdminPanelSettings },
        user?.role === 'Student' && { to: '/pdf', label: 'Print', icon: MdOutlineLocalPrintshop },
        user?.role === 'Shopkeeper' && user?.shopType === 'food' && { to: '/editmenu', label: 'Menu', icon: BiFoodMenu },
        user?.role !== 'Admin' && { to: '/order', label: 'Orders', icon: IoBagCheckOutline },
        { to: '/wallet', label: 'Wallet', icon: AiOutlineWallet },
        { to: '/userpage', label: 'Profile', icon: AiOutlineUser },
    ].filter(Boolean);

    const linkClass = ({ isActive }) =>
        `group relative flex flex-col items-center gap-0.5 text-xs font-medium transition-all duration-200
         lg:flex-row lg:gap-3 lg:px-4 lg:py-3 lg:rounded-xl lg:text-[15px]
         ${isActive
            ? 'text-brand lg:bg-brand/10'
            : 'text-gray-500 hover:text-brand lg:hover:bg-gray-100 lg:hover:translate-x-1'}`;

    return (
        <nav className="fixed z-40 bg-white/95 backdrop-blur
                        bottom-0 left-0 w-full pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex justify-around items-center
                        border-t border-gray-200
                        lg:top-0 lg:bottom-0 lg:w-64 lg:h-screen lg:flex-col lg:justify-start lg:items-stretch lg:gap-1
                        lg:px-4 lg:py-6 lg:border-t-0 lg:border-r">
            <div className="hidden lg:block px-2 mb-8">
                <Logo />
            </div>

            {links.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={linkClass}>
                    {({ isActive }) => (
                        <>
                            <span className={`flex items-center justify-center rounded-full px-4 py-1 transition-colors lg:p-0
                                ${isActive ? 'bg-brand/10 lg:bg-transparent' : ''}`}>
                                <Icon className="text-[22px] lg:text-xl transition-transform group-active:scale-90" />
                            </span>
                            <span>{label}</span>
                        </>
                    )}
                </NavLink>
            ))}

            {user && (
                <NavLink to="/userpage" className="hidden lg:flex mt-auto items-center gap-3 p-2 rounded-xl border-t border-gray-100 pt-4 hover:bg-gray-50 transition-colors">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-brand to-orange-400 text-white font-bold flex items-center justify-center">
                        {user?.name?.[0]}
                    </div>
                    <div className="min-w-0">
                        <p className="font-semibold truncate">{user?.name}</p>
                        <p className="text-xs text-gray-500 truncate">{user?.role}{user?.sid ? ` · ${user.sid}` : ''}</p>
                    </div>
                </NavLink>
            )}
        </nav>
    )
}

export default BottomNav
