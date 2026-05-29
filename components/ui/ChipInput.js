"use client";

import { useState } from "react";

export default function ChipInput({ title, items, onItemsChange, placeholder }) {
  const [inputValue, setInputValue] = useState("");

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = inputValue.trim();
      if (val) {
        const parts = val.split(",").map(s => s.trim()).filter(Boolean);
        const uniqueParts = parts.filter(p => !items.includes(p));
        if (uniqueParts.length > 0) {
          onItemsChange([...items, ...uniqueParts]);
        }
      }
      setInputValue("");
    }
  }

  function handleBlur() {
    const val = inputValue.trim();
    if (val) {
      const parts = val.split(",").map(s => s.trim()).filter(Boolean);
      const uniqueParts = parts.filter(p => !items.includes(p));
      if (uniqueParts.length > 0) {
        onItemsChange([...items, ...uniqueParts]);
      }
      setInputValue("");
    }
  }

  function removeItem(item) {
    onItemsChange(items.filter((i) => i !== item));
  }

  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">
        {title}
      </label>
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder || "Type and press Enter"}
        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all"
      />
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 text-teal-700 text-sm font-medium rounded-full border border-teal-200"
            >
              {item}
              <button
                type="button"
                onClick={() => removeItem(item)}
                className="hover:text-red-500 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
