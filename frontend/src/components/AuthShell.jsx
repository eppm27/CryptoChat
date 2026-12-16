import React from "react";
import PropTypes from "prop-types";
import { BitFace } from "./ui";

const BOOT_LINES = ["market feed", "news wire", "bit"];

// The boot screen every signed-out page sits in: a short start-up log, then one panel.
const AuthShell = ({ title, heading, subheading, children, footer }) => (
  <div className="flex min-h-screen items-center justify-center px-4 py-10">
    <div className="w-full max-w-md">
      <div className="mb-6 space-y-0.5 text-xs text-muted" aria-hidden="true">
        <p className="font-bold text-amber">■ CRYPTOCHAT//TERM</p>
        {BOOT_LINES.map((line) => (
          <p key={line}>
            &gt; {`${line} `.padEnd(24, ".")} ok
            {line === "bit" && <BitFace mood="ready" className="ml-2 text-bit" />}
          </p>
        ))}
      </div>

      <h1 className="font-display text-6xl leading-none text-amber">{heading}</h1>
      {subheading && <p className="mt-1 text-muted">{subheading}</p>}

      <section className="term-panel-focus mt-5" aria-label={title}>
        <h2 className="term-title-focus">{title}</h2>
        <div className="p-5">{children}</div>
      </section>

      {footer && <div className="mt-4 text-center text-sm text-muted">{footer}</div>}
      <p className="mt-6 text-center text-xs text-muted">
        Portfolio demonstration project. Crypto information is educational, not financial advice.
      </p>
    </div>
  </div>
);

AuthShell.propTypes = {
  title: PropTypes.string.isRequired,
  heading: PropTypes.node.isRequired,
  subheading: PropTypes.node,
  children: PropTypes.node,
  footer: PropTypes.node,
};

export default AuthShell;
