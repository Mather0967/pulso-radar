// Unlumen UI (leovvx/unlumen-ui-docs@a1f0c10) · MIT · ver LICENSE.md
"use client";

import * as React from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";

import { cn } from "@/lib/utils";

export type OrbitSkillItem = {
  /** Short label displayed under the icon (or as tooltip in button mode) */
  label: string;
  /** Icon element (e.g. an <svg> or <img>) */
  icon?: React.ReactNode;
  /** Optional badge shown on the corner of the item (button mode only) */
  badge?: React.ReactNode;
};

export interface OrbitingSkillsProps {
  /** Skill items to orbit around the center element */
  items: OrbitSkillItem[];
  /**
   * Orbit radius in pixels.
   * @default 88
   */
  radius?: number;
  /**
   * Duration of one full orbit rotation, in seconds.
   * @default 18
   */
  duration?: number;
  /** Whether to render the circular orbit path */
  showPath?: boolean;
  /**
   * On desktop the orbit appears only on hover and follows the cursor.
   * Set to `false` to keep it centered at all times.
   * Ignored when `open` is set (controlled mode).
   * @default true
   */
  followCursor?: boolean;
  /** Center content (avatar, logo, …) */
  children?: React.ReactNode;
  className?: string;
  /**
   * Button mode: every item becomes a `<button aria-label={label}>` and
   * calls `onSelect(index)` when chosen.
   */
  onSelect?: (index: number) => void;
  /** Active item index: muted orange background and dot. Button mode only. */
  activeIndex?: number;
  /**
   * Controlled mode: the orbit is shown only while `open` is true, is centered on
   * the children (not on the cursor) and its items are always reachable by keyboard.
   */
  open?: boolean;
  /** Offset of the orbit center from the center of `children`, in px (controlled mode). */
  offset?: { x: number; y: number };
  /** Angle of the first item in degrees, 0 = top, clockwise (controlled mode). @default 0 */
  startAngle?: number;
  /** Degrees between consecutive items (controlled mode). @default 360 / items.length */
  step?: number;
}

/** Angle in degrees (0 = top, clockwise) of item `index`. */
function angleOf(index: number, total: number, startAngle = 0, step?: number): number {
  return startAngle + (step ?? 360 / total) * index;
}

function useIsMobile() {
  const [mobile, setMobile] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return mobile;
}

type BadgeProps = {
  item: OrbitSkillItem;
  index: number;
  angle: number;
  radius: number;
  duration: number;
  size?: "sm" | "md";
  reduced?: boolean;
  onSelect?: () => void;
  active?: boolean;
};

function OrbitBadge({
  item,
  index,
  angle,
  radius,
  duration,
  size = "md",
  reduced = false,
  onSelect,
  active = false,
}: BadgeProps) {
  const isSm = size === "sm";

  // Button mode: compact round button; label appears as a tooltip on hover/focus.
  const content = onSelect ? (
    <button
      type="button"
      aria-label={item.label}
      aria-current={active ? "true" : undefined}
      data-orbit-item=""
      onClick={onSelect}
      className={cn(
        "group pointer-events-auto relative flex size-11 items-center justify-center rounded-full border border-hairline-strong bg-surface-1 text-ink-2 shadow-sm transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1",
        active && "border-primary/50 bg-primary/15 text-ink",
      )}
    >
      <span aria-hidden="true" className="flex items-center justify-center [&>svg]:size-[18px]">
        {item.icon}
      </span>
      {active && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-primary"
        />
      )}
      {item.badge && (
        <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-2">
          {item.badge}
        </span>
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-control border border-hairline-strong bg-surface-1 px-2 py-1 text-caption text-ink opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {item.label}
      </span>
    </button>
  ) : (
    <div
      className={cn(
        "flex flex-col items-center gap-0.5 whitespace-nowrap rounded-xl border border-border bg-background shadow-sm",
        isSm ? "px-2 py-1" : "px-3 py-2",
      )}
    >
      {item.icon && (
        <span className={cn("leading-none", isSm ? "text-sm" : "text-base")}>
          {item.icon}
        </span>
      )}
      <span className={cn("font-medium leading-none", isSm ? "text-[8px]" : "text-[10px]")}>
        {item.label}
      </span>
    </div>
  );

  // Reduced motion: static position, no rotation.
  if (reduced) {
    const rad = (angle * Math.PI) / 180;
    return (
      <div
        className="absolute"
        style={{
          left: radius * Math.sin(rad),
          top: -radius * Math.cos(rad),
          transform: "translate(-50%, -50%)",
        }}
      >
        {content}
      </div>
    );
  }

  // Button mode: targets must stay still to be clickable. Each one springs out
  // from the center to its fixed slot on the ring (staggered) and stops there.
  if (onSelect) {
    const rad = (angle * Math.PI) / 180;
    return (
      <motion.div
        className="absolute"
        initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
        animate={{ x: radius * Math.sin(rad), y: -radius * Math.cos(rad), scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 30, mass: 0.8, delay: index * 0.035 }}
      >
        <div style={{ transform: "translate(-50%, -50%)" }}>{content}</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="absolute"
      style={{ width: 0, height: 0 }}
      initial={{ rotate: angle }}
      animate={{ rotate: angle + 360 }}
      transition={{ duration, ease: "linear", repeat: Infinity }}
    >
      <motion.div
        className="absolute"
        style={{ y: -radius }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          delay: index * 0.1,
          duration: 0.5,
          type: "spring",
          bounce: 0.45,
        }}
      >
        {/* counter-rotate so the badge stays upright */}
        <motion.div
          style={{ x: "-50%", y: "-50%" }}
          initial={{ rotate: -angle }}
          animate={{ rotate: -angle - 360 }}
          transition={{ duration, ease: "linear", repeat: Infinity }}
        >
          {content}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

type RingProps = { radius: number; cx?: number; cy?: number };

function OrbitRing({ radius, cx, cy }: RingProps) {
  return (
    <svg
      className="pointer-events-none absolute"
      aria-hidden="true"
      style={{
        width: radius * 2,
        height: radius * 2,
        left: cx !== undefined ? cx - radius : 0,
        top: cy !== undefined ? cy - radius : 0,
      }}
    >
      <circle
        className="stroke-foreground/8 stroke-1"
        cx={radius}
        cy={radius}
        r={radius - 0.5}
        fill="none"
      />
    </svg>
  );
}

/** Cursor-following / centered orbit (original behaviour, used when `open` is not set). */
function CursorOrbitingSkills({
  items,
  radius = 88,
  duration = 18,
  showPath = true,
  followCursor = true,
  children,
  className,
}: OrbitingSkillsProps) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const centerRef = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(wrapperRef, {
    once: true,
    margin: "0px 0px -60px 0px",
  });
  const isMobile = useIsMobile();
  const reduced = !!useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 200, damping: 18 });
  const y = useSpring(rawY, { stiffness: 200, damping: 18 });

  const [hovered, setHovered] = React.useState(false);

  const handleMouseMove = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      rawX.set(e.clientX - rect.left);
      rawY.set(e.clientY - rect.top);
    },
    [rawX, rawY],
  );

  // Default cursor position to center of wrapper on mount (prevents flash)
  React.useEffect(() => {
    if (!wrapperRef.current) return;
    const { width, height } = wrapperRef.current.getBoundingClientRect();
    rawX.set(width / 2);
    rawY.set(height / 2);
  }, [rawX, rawY]);

  const showDesktopOrbit =
    !isMobile && followCursor ? hovered : !isMobile && !followCursor;
  const mobileRadius = Math.round(radius * 0.78);

  return (
    <div
      ref={wrapperRef}
      data-orbit-root=""
      className={cn("relative", className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={handleMouseMove}
    >
      <div ref={centerRef}>{children}</div>

      {isMobile && children && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <MobileCenterOrbit
            items={items}
            radius={mobileRadius}
            duration={duration}
            showPath={showPath}
            isInView={isInView}
            centerRef={centerRef}
            reduced={reduced}
          />
        </div>
      )}

      {showDesktopOrbit && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-10 overflow-visible"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          aria-hidden="true"
        >
          <motion.div className="absolute" style={{ left: x, top: y }}>
            {showPath && <OrbitRing radius={radius} cx={0} cy={0} />}
            {items.map((item, i) => (
              <OrbitBadge
                key={item.label}
                item={item}
                index={i}
                angle={angleOf(i, items.length)}
                radius={radius}
                duration={duration}
                reduced={reduced}
              />
            ))}
          </motion.div>
        </motion.div>
      )}

      {!isMobile && !followCursor && (
        <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
          <DesktopCenteredOrbit
            items={items}
            radius={radius}
            duration={duration}
            showPath={showPath}
            centerRef={centerRef}
            reduced={reduced}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Controlled orbit: shown while `open`, centered on the children (the wrapper is
 * expected to be the size of the children). Button mode when `onSelect` is set.
 */
function ControlledOrbitingSkills({
  items,
  radius = 88,
  duration = 18,
  showPath = true,
  children,
  className,
  onSelect,
  activeIndex,
  open = false,
  offset,
  startAngle = 0,
  step,
}: OrbitingSkillsProps) {
  const reduced = !!useReducedMotion();
  const ox = offset?.x ?? 0;
  const oy = offset?.y ?? 0;

  return (
    <div data-orbit-root="" className={cn("relative", className)}>
      {children}
      {open && (
        <div
          role="group"
          aria-label="Secciones"
          className="pointer-events-none absolute inset-0 z-10 overflow-visible"
        >
          <motion.div
            className="absolute"
            style={{ left: `calc(50% + ${ox}px)`, top: `calc(50% + ${oy}px)` }}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
          >
            {showPath && <OrbitRing radius={radius} cx={0} cy={0} />}
            {items.map((item, i) => (
              <OrbitBadge
                key={item.label}
                item={item}
                index={i}
                angle={angleOf(i, items.length, startAngle, step)}
                radius={radius}
                duration={duration}
                reduced={reduced}
                onSelect={onSelect ? () => onSelect(i) : undefined}
                active={activeIndex === i}
              />
            ))}
          </motion.div>
        </div>
      )}
    </div>
  );
}

export function OrbitingSkills(props: OrbitingSkillsProps) {
  if (props.open !== undefined) return <ControlledOrbitingSkills {...props} />;
  return <CursorOrbitingSkills {...props} />;
}

type SubOrbitProps = {
  items: OrbitSkillItem[];
  radius: number;
  duration: number;
  showPath: boolean;
  centerRef: React.RefObject<HTMLDivElement | null>;
  reduced: boolean;
};

function DesktopCenteredOrbit({
  items,
  radius,
  duration,
  showPath,
  centerRef,
  reduced,
}: SubOrbitProps) {
  const [center, setCenter] = React.useState<{ x: number; y: number } | null>(
    null,
  );

  React.useLayoutEffect(() => {
    if (!centerRef.current) return;
    const el = centerRef.current;
    const parent = el.closest("[data-orbit-root]") ?? el.parentElement;
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    const cr = el.getBoundingClientRect();
    setCenter({
      x: cr.left - pr.left + cr.width / 2,
      y: cr.top - pr.top + cr.height / 2,
    });
  }, [centerRef]);

  if (!center) return null;

  return (
    <div className="absolute" style={{ left: center.x, top: center.y }}>
      {showPath && <OrbitRing radius={radius} cx={0} cy={0} />}
      {items.map((item, i) => (
        <OrbitBadge
          key={item.label}
          item={item}
          index={i}
          angle={angleOf(i, items.length)}
          radius={radius}
          duration={duration}
          reduced={reduced}
        />
      ))}
    </div>
  );
}

type MobileSubOrbitProps = SubOrbitProps & { isInView: boolean };

function MobileCenterOrbit({
  items,
  radius,
  duration,
  showPath,
  isInView,
  centerRef,
  reduced,
}: MobileSubOrbitProps) {
  const [center, setCenter] = React.useState<{ x: number; y: number } | null>(
    null,
  );

  React.useLayoutEffect(() => {
    if (!centerRef.current) return;
    const el = centerRef.current;
    const parent = el.closest("[data-orbit-root]") ?? el.parentElement;
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    const cr = el.getBoundingClientRect();
    setCenter({
      x: cr.left - pr.left + cr.width / 2,
      y: cr.top - pr.top + cr.height / 2,
    });
  }, [centerRef]);

  if (!center) return null;

  return (
    <div className="absolute" style={{ left: center.x, top: center.y }}>
      {showPath && (
        <motion.svg
          className="pointer-events-none absolute"
          style={{
            width: radius * 2,
            height: radius * 2,
            left: -radius,
            top: -radius,
          }}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={
            isInView ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }
          }
          transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
        >
          <circle
            className="stroke-foreground/5 stroke-1"
            cx={radius}
            cy={radius}
            r={radius - 0.5}
            fill="none"
          />
        </motion.svg>
      )}
      {isInView &&
        items.map((item, i) => (
          <OrbitBadge
            key={item.label}
            item={item}
            index={i}
            angle={angleOf(i, items.length)}
            radius={radius}
            duration={duration}
            size="sm"
            reduced={reduced}
          />
        ))}
    </div>
  );
}
