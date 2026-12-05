import React from 'react';
import { MdErrorOutline } from "react-icons/md";

const ErrorPop = ({ text }) => (
    <div role="alert" className="animate-slide-up flex items-start gap-2 w-full bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3 rounded-xl mt-2">
        <MdErrorOutline className="text-lg shrink-0 mt-px" />
        <span>{text}</span>
    </div>
);

export default ErrorPop
