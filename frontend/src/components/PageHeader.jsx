import React from "react";
import SectionTabs from "./SectionTabs";

// Every page starts the same way: a title, one plain line saying what the page is for,
// the section's tabs if it has any, and at most one or two actions on the right.
export default function PageHeader({ title, purpose, section, actions }) {
  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1>{title}</h1>
          {purpose && <p className="mt-2 text-muted">{purpose}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {section && <SectionTabs section={section} className="mt-5 border-b border-rule" />}
    </header>
  );
}
