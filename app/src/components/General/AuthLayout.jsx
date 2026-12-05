import React from 'react';
import { MdDeliveryDining, MdOutlineLocalPrintshop, MdOutlineFastfood } from 'react-icons/md';
import Logo from './Logo';

const features = [
  { icon: MdOutlineFastfood, title: 'Skip the canteen queue', text: 'Pre-order food from campus shops.' },
  { icon: MdOutlineLocalPrintshop, title: 'Print on demand', text: 'Upload a PDF, collect your prints.' },
  { icon: MdDeliveryDining, title: 'Deliver and earn', text: 'Drop orders for friends and earn coins.' },
];

// Laptop: brand panel on the left, form on the right. Phone: just the form.
const AuthLayout = ({ title, subtitle, children }) => (
  <div className="min-h-screen w-full lg:grid lg:grid-cols-2 bg-white">
    <aside className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 bg-gradient-to-br from-brand via-[#ff5a3c] to-orange-400 text-white">
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10" />
      <div className="absolute -bottom-32 -left-16 w-96 h-96 rounded-full bg-black/10" />
      <div className="relative"><Logo light size={40} /></div>
      <div className="relative">
        <h2 className="text-4xl font-bold leading-tight mb-3">Everything your campus<br />needs, in one place.</h2>
        <p className="text-white/85 text-lg mb-10">Food, prints and friendly delivery, all with UniMart coins.</p>
        <ul className="space-y-5">
          {features.map(({ icon: Icon, title: t, text }, i) => (
            <li key={t} className="flex items-start gap-4 animate-slide-up" style={{ animationDelay: `${i * 120}ms` }}>
              <span className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center shrink-0">
                <Icon className="text-2xl" />
              </span>
              <span>
                <p className="font-semibold">{t}</p>
                <p className="text-white/80 text-sm">{text}</p>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="relative text-white/70 text-sm">© {new Date().getFullYear()} UniMart</p>
    </aside>

    <section className="flex min-h-screen items-center justify-center px-6 py-10">
      <div className="w-full max-w-md animate-slide-up">
        <div className="lg:hidden flex justify-center mb-6"><Logo /></div>
        {title && <h1 className="text-2xl lg:text-3xl font-bold text-center lg:text-left">{title}</h1>}
        {subtitle && <p className="text-gray-500 text-center lg:text-left mt-2 mb-8">{subtitle}</p>}
        {children}
      </div>
    </section>
  </div>
);

export default AuthLayout;
