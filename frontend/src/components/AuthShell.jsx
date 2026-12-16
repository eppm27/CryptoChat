import React from "react";
import PropTypes from "prop-types";
import { BitFace } from "./ui";

// The frame every signed-out page sits in: the name, Bit saying hello, one short form.
const AuthShell = ({ title, heading, subheading, children, footer }) => (
  <div className="flex min-h-screen items-center justify-center px-6 py-12">
    <div className="w-full max-w-md">
      <p className="mb-8 flex items-center gap-3">
        <span className="font-display text-[28px] leading-none text-amber">CryptoChat</span>
        <BitFace mood="ready" className="text-xl" />
      </p>

      <h1 className="font-display text-[3.25rem] leading-none text-amber">{heading}</h1>
      {subheading && <p className="mt-2 text-muted">{subheading}</p>}

      <section className="mt-8" aria-labelledby="auth-section-title">
        <h2 id="auth-section-title" className="sr-only">
          {title}
        </h2>
        {children}
      </section>

      {footer && <div className="mt-6 text-sm text-muted">{footer}</div>}
      <p className="mt-10 text-sm text-muted">
        A portfolio project. Crypto information here is educational, not financial advice.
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
