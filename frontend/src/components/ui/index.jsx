import React from "react";
import { cn } from "../../utils/cn";

// Terminal UI kit: square, flat, amber on near-black. See tailwind.config.js for the palette.

export const Button = React.forwardRef(
  (
    {
      className,
      variant = "primary",
      size = "md",
      children,
      disabled,
      loading,
      icon,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center gap-2 font-bold uppercase tracking-[0.06em] transition-colors duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber disabled:opacity-50 disabled:cursor-not-allowed";

    const variants = {
      primary: "bg-amber text-screen hover:bg-primary-700",
      default: "bg-amber text-screen hover:bg-primary-700",
      secondary: "border border-bit text-bit hover:bg-secondary-100",
      outline: "border border-amber text-amber hover:bg-selected",
      ghost: "text-cream hover:bg-selected hover:text-amber",
      success: "border border-up text-up hover:bg-success-50",
      danger: "border border-down text-down hover:bg-danger-50",
    };

    const sizes = {
      sm: "h-9 px-3 text-xs",
      md: "h-11 px-4 text-sm",
      lg: "h-12 px-6 text-sm",
      xl: "h-14 px-8 text-base",
    };

    return (
      <button
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <span className="term-cursor bg-current" aria-hidden="true" />}
        {icon && !loading && <span className="inline-flex">{icon}</span>}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

// A bordered panel. Pass `title` for a terminal title bar, `focus` for the amber frame.
export const Card = React.forwardRef(
  ({ className, children, hover = false, title, titleRight, focus = false, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          focus ? "term-panel-focus" : "term-panel",
          hover && "transition-colors hover:border-amber",
          className
        )}
        {...props}
      >
        {title && (
          <div className={focus ? "term-title-focus" : "term-title"}>
            <span>{title}</span>
            {titleRight && <span className={focus ? "" : "text-muted"}>{titleRight}</span>}
          </div>
        )}
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

export const Input = React.forwardRef(
  ({ className, type = "text", label, error, icon, ...props }, ref) => {
    const inputId = props.id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="term-label mb-1.5 block">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-amber">
              {icon}
            </div>
          )}
          <input
            id={inputId}
            type={type}
            className={cn(
              "w-full border border-rule bg-screen px-3 py-2.5 text-cream transition-colors",
              "focus:border-amber focus:outline-none",
              "disabled:cursor-not-allowed disabled:opacity-50",
              icon && "pl-10",
              error && "border-down focus:border-down",
              className
            )}
            ref={ref}
            {...props}
          />
        </div>
        {error && <p className="mt-1.5 text-sm text-down">! {error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";

export const Badge = ({ children, variant = "default", className, ...props }) => {
  const variants = {
    default: "border border-rule text-muted",
    primary: "bg-selected text-amber",
    secondary: "bg-secondary-100 text-bit",
    success: "bg-success-50 text-up",
    danger: "bg-danger-50 text-down",
    warning: "border border-amber text-amber",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 text-xs font-bold uppercase tracking-[0.06em]",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export const Skeleton = ({ className, ...props }) => (
  <div className={cn("shimmer", className)} aria-hidden="true" {...props} />
);

// A percentage move: arrow + sign + colour, so it never relies on colour alone.
// The arrow sits in its own hidden span, leaving the number's text as "+2.80%".
// `size` is accepted for older callers and ignored.
// eslint-disable-next-line no-unused-vars
export const PriceChange = ({ value: raw, className, size, ...props }) => {
  const value = Number(raw);
  if (raw === null || raw === undefined || raw === "" || !Number.isFinite(value)) {
    return (
      <span className={cn("inline-flex items-center font-bold text-muted", className)} {...props}>
        —
      </span>
    );
  }
  const isPositive = value > 0;
  const isNegative = value < 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-bold tabular",
        isPositive && "text-up",
        isNegative && "text-down",
        value === 0 && "text-muted",
        className
      )}
      {...props}
    >
      <span aria-hidden="true">{isPositive ? "▲" : isNegative ? "▼" : "■"}</span>
      <span>
        {isPositive && "+"}
        {value.toFixed(2)}%
      </span>
    </span>
  );
};

// Bottom sheet on phones, centred window on larger screens.
export const BottomSheet = ({ isOpen, onClose, children, title }) => {
  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-screen/80" onClick={onClose} />

      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-amber bg-panel md:hidden">
        {title && <h3 className="term-title-focus">{title}</h3>}
        <div className="p-4">{children}</div>
      </div>

      <div
        className="fixed inset-0 z-50 hidden items-center justify-center p-4 md:flex"
        onClick={onClose}
      >
        <div
          className="term-panel-focus max-h-[80vh] w-full max-w-md overflow-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {title && <h3 className="term-title-focus">{title}</h3>}
          <div className="p-5">{children}</div>
        </div>
      </div>
    </>
  );
};

export const TabBarItem = ({ icon, label, isActive, onClick, badge }) => (
  <button
    onClick={onClick}
    className={cn(
      "relative flex flex-col items-center justify-center p-2 text-xs font-bold uppercase",
      isActive ? "bg-amber text-screen" : "text-cream hover:text-amber"
    )}
  >
    <div className="relative">
      {icon}
      {badge && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-down" />}
    </div>
    <span className="mt-1">{label}</span>
  </button>
);

export const GlassCard = ({ children, className, ...props }) => (
  <div className={cn("term-panel", className)} {...props}>
    {children}
  </div>
);

// Bit, the assistant, drawn as a text face. One face per state.
const BIT_FACES = {
  ready: "[•‿•]",
  thinking: "[•_•]",
  happy: "[^‿^]",
  error: "[x_x]",
  limit: "[-_-]",
  empty: "[o_o]",
};

const FACE_COLOURS = {
  ready: "text-bit",
  thinking: "text-bit",
  happy: "text-up",
  error: "text-down",
  limit: "text-amber",
  empty: "text-muted",
};

export const BitFace = ({ mood = "ready", className, ...props }) => (
  <span
    aria-hidden="true"
    className={cn("font-display leading-none whitespace-nowrap", FACE_COLOURS[mood], className)}
    {...props}
  >
    {BIT_FACES[mood] || BIT_FACES.ready}
  </span>
);

// A full-panel message with Bit's face, for empty, error and limit states.
export const BitMessage = ({ mood = "empty", title, children, action, className }) => (
  <div className={cn("flex flex-col items-center gap-3 px-6 py-10 text-center", className)}>
    <BitFace mood={mood} className="text-6xl" />
    {title && <p className="font-bold uppercase tracking-[0.08em] text-cream">{title}</p>}
    {children && <div className="max-w-md text-muted">{children}</div>}
    {action}
  </div>
);
