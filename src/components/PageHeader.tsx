import React from 'react';

interface PageHeaderProps {
  label: string;
  title: string;
  subtitle: string;
  headingId: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  label,
  title,
  subtitle,
  headingId,
}) => {
  return (
    <header className="mb-8 md:mb-12 pb-6 md:pb-8 border-b border-white/[0.08] space-y-2.5 max-w-3xl">
      <p className="font-mono text-xs tracking-wider uppercase text-sky-300/90">
        {label}
      </p>
      <h1
        id={headingId}
        className="font-display text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight text-white leading-[1.12]"
      >
        {title}
      </h1>
      <p className="text-slate-300/90 text-sm sm:text-base md:text-lg leading-relaxed">
        {subtitle}
      </p>
    </header>
  );
};
