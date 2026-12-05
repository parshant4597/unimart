import React, { useId, useState } from "react";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";

// Labelled text field. Password fields get a show/hide button.
function InputVal({ disabled, fieldVal, type, value, onChange, max, min, placeholder, autoComplete, icon: Icon }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="flex flex-col gap-1.5 mb-4 w-full">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">{fieldVal}</label>
      <div className="relative">
        {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg pointer-events-none" />}
        <input
          id={id}
          disabled={disabled}
          maxLength={max}
          minLength={min}
          onChange={onChange}
          value={value ?? ""}
          placeholder={placeholder}
          autoComplete={autoComplete}
          type={isPassword && show ? "text" : type}
          className={`input ${Icon ? "pl-11" : ""} ${isPassword ? "pr-12" : ""} disabled:bg-gray-100 disabled:text-gray-500`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <AiOutlineEyeInvisible size={20} /> : <AiOutlineEye size={20} />}
          </button>
        )}
      </div>
    </div>
  );
}

export default InputVal;
