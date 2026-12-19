"use client";

import { memo } from "react";

const CATEGORIES = [
  {
    name: "All",
    icon: "M3 3h7v7H3V3zm11 0h7v7h-7V3zm0 11h7v7h-7v-7zM3 14h7v7H3v-7z"
  },
  {
    name: "Fashion",
    icon: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
  },
  {
    name: "Kirana",
    icon: "M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6-2c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2zm6 16H6V8h2v2c0 .55.45 1 1 1s1-.45 1-1V8h4v2c0 .55.45 1 1 1s1-.45 1-1V8h2v12z"
  },
  {
    name: "Dairy",
    icon: "M12 2c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9zm0 16c-3.86 0-7-3.14-7-7s3.14-7 7-7 7 3.14 7 7-3.14 7-7 7z"
  },
  {
    name: "Fruits & vegetables",
    icon: "M6.05 8.05c-2.73 2.73-2.73 7.15-.02 9.88 1.47-3.4 4.09-6.24 7.36-7.93-2.77 2.34-4.71 5.61-5.39 9.32 2.6 1.23 5.8.78 7.95-1.37C19.43 14.47 20 4 20 4S9.53 4.57 6.05 8.05z"
  },
  {
    name: "TechTools",
    icon: "M16 1H8C6.34 1 5 2.34 5 4v16c0 1.66 1.34 3 3 3h8c1.66 0 3-1.34 3-3V4c0-1.66-1.34-3-3-3zm-2 20h-4v-1h4v1zm3.25-3H6.75V4h10.5v14z"
  },
  {
    name: "Stat.",
    icon: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
  },
  {
    name: "Others",
    icon: "M12 2l-5.5 9h11z M17.5 17.5m-4.5 0a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0 -9 0 M3 13.5h8v8H3z"
  },
];

// Memoize each category button
const CategoryButton = memo(function CategoryButton({
  cat,
  isActive,
  onSelect
}: {
  cat: { name: string; icon: string };
  isActive: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={`flex items-center justify-center gap-1 px-3 py-1 rounded-full text-[13px] font-medium whitespace-nowrap border transition-all active:scale-95 touch-action-manipulation ${
        isActive
          ? 'bg-[#6200EE]/80 text-white border-transparent'
          : 'bg-[#F5F5F5] text-[#424242] border-[#E5E7EB]'
      }`}
    >
      <svg className={`w-[14px] h-[14px] ${isActive ? 'text-white' : 'text-[#424242]'}`} fill="currentColor" viewBox="0 0 24 24">
        <path d={cat.icon} />
      </svg>
      <span>{cat.name}</span>
    </button>
  );
});

export default function CategoryScrollRow({
  selected,
  onSelect
}: {
  selected: string,
  onSelect: (category: string) => void
}) {
  return (
    <div className="px-4 py-[2px] overflow-x-auto no-scrollbar flex gap-[6px]"
      style={{
        scrollSnapType: 'x mandatory',
        scrollPadding: '0 16px',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      {CATEGORIES.map((cat) => {
        const isActive = cat.name === selected;
        return (
          <CategoryButton
            key={cat.name}
            cat={cat}
            isActive={isActive}
            onSelect={() => onSelect(cat.name)}
          />
        );
      })}
    </div>
  );
}