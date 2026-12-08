
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const PasswordInput = ({
  name = 'password',
  value,
  onChange,
  placeholder = 'Enter your password',
  required = true,
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">

      <input
        type={visible ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-lg border border-slate-200 bg-[#f2f4ff] px-4 py-3 pr-12 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 placeholder:text-slate-400"
      />

      <button
        type="button"
        onClick={() => setVisible(!visible)}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-violet-600"
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>

    </div>
  );
};

export default PasswordInput;
