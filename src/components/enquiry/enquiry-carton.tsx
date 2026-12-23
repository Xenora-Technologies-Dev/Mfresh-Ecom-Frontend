"use client";

import { type CSSProperties, type PointerEvent } from "react";
import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { PLACEHOLDER_IMAGE } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { CartItem } from "@/store/cart-store";

const WIDTH = 156;
const HEIGHT = 84;
const DEPTH = 112;
const REST = { x: -20, y: -28 };

const FACE = "absolute left-1/2 top-1/2 [backface-visibility:visible]";

function face(width: number, height: number, transform: string): CSSProperties {
  return {
    width,
    height,
    marginLeft: -width / 2,
    marginTop: -height / 2,
    transform,
  };
}

/** Where up to three product photos stand in the carton, front to back. */
const PHOTO_SPOTS = [
  [{ x: 0, z: 0, tilt: 0 }],
  [
    { x: -20, z: 18, tilt: -4 },
    { x: 20, z: -18, tilt: 4 },
  ],
  [
    { x: -20, z: 30, tilt: -4 },
    { x: 0, z: 0, tilt: 0 },
    { x: 20, z: -30, tilt: 4 },
  ],
];

/**
 * A 3D shipping carton holding the enquired products. It turns with the
 * pointer, and is packed and taped shut once WhatsApp has been opened.
 * Decorative only: everything it shows is also written in the panel.
 */
export function EnquiryCarton({
  items,
  packed = false,
  label,
  className,
}: {
  items: CartItem[];
  packed?: boolean;
  /** Printed on the front of the packed carton */
  label?: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const targetX = useMotionValue(REST.x);
  const targetY = useMotionValue(REST.y);
  const rotateX = useSpring(targetX, { stiffness: 120, damping: 16 });
  const rotateY = useSpring(targetY, { stiffness: 120, damping: 16 });

  const turn = (e: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const box = e.currentTarget.getBoundingClientRect();
    targetY.set(((e.clientX - box.left) / box.width - 0.5) * 100);
    targetX.set(-14 - ((e.clientY - box.top) / box.height) * 20);
  };
  const rest = () => {
    targetX.set(REST.x);
    targetY.set(REST.y);
  };

  const photos = items.slice(0, 3);
  const spots = PHOTO_SPOTS[photos.length - 1] ?? [];
  const move = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 140, damping: 18 };
  const flap = (open: number, delay: number) => ({
    initial: { rotateX: open },
    animate: { rotateX: packed ? 0 : open },
    transition: reduceMotion ? { duration: 0 } : { duration: 0.35, delay },
  });

  return (
    <div
      aria-hidden
      data-testid="enquiry-carton"
      className={cn(
        "relative h-52 touch-pan-y select-none overflow-hidden bg-secondary [perspective:900px]",
        className,
      )}
      onPointerMove={turn}
      onPointerLeave={rest}
      onPointerCancel={rest}
    >
      <motion.div
        className="absolute left-1/2 top-[60%] h-0 w-0 [transform-style:preserve-3d]"
        style={{ rotateX, rotateY }}
      >
        {/* Shadow on the floor */}
        <div
          className={cn(FACE, "rounded-full bg-black/45 blur-xl")}
          style={face(
            WIDTH + 50,
            DEPTH + 50,
            `translateY(${HEIGHT / 2 + 3}px) rotateX(90deg)`,
          )}
        />

        {/* Inside and back */}
        <div
          className={cn(FACE, "bg-[#8A6238]")}
          style={face(WIDTH, DEPTH, `translateY(${HEIGHT / 2}px) rotateX(90deg)`)}
        />
        <div
          className={cn(FACE, "bg-[#A97C4B]")}
          style={face(WIDTH, HEIGHT, `translateZ(${-DEPTH / 2}px)`)}
        />

        {photos.map((item, i) => (
          <motion.div
            key={item.productId}
            className={cn(FACE, "overflow-hidden rounded-md border-4 border-white bg-white")}
            style={{ width: 104, height: 104, marginLeft: -52, marginTop: -52 }}
            initial={{ x: spots[i].x, z: spots[i].z, rotateZ: 0, y: 0, scale: 0.6 }}
            animate={{
              x: packed ? 0 : spots[i].x,
              z: spots[i].z,
              rotateZ: packed ? 0 : spots[i].tilt,
              y: packed ? 0 : -52,
              // Small enough to fit under the lid once packed
              scale: packed ? 0.6 : 1,
            }}
            transition={reduceMotion ? move : { ...move, delay: packed ? 0 : 0.2 + i * 0.08 }}
          >
            <Image
              src={item.image || PLACEHOLDER_IMAGE}
              alt=""
              fill
              draggable={false}
              className="object-cover"
              sizes="104px"
            />
          </motion.div>
        ))}

        {/* Sides */}
        {[-1, 1].map((side) => (
          <div
            key={side}
            className={cn(FACE, "flex items-center justify-center bg-[#BD8E59]")}
            style={face(
              DEPTH,
              HEIGHT,
              `rotateY(${side * 90}deg) translateZ(${WIDTH / 2}px)`,
            )}
          >
            <span className="rounded bg-white px-2 py-1">
              <Image
                src="/images/mfresh-logo.png"
                alt=""
                width={60}
                height={30}
                className="h-7 w-auto object-contain"
              />
            </span>
          </div>
        ))}

        {/* Front */}
        <div
          className={cn(FACE, "flex items-center justify-center bg-[#D3A66F]")}
          style={face(WIDTH, HEIGHT, `translateZ(${DEPTH / 2}px)`)}
        >
          <span className="rounded border-2 border-[#5A3C1B] px-2 py-1 text-center text-sm font-bold leading-tight text-[#5A3C1B]">
            {packed && label ? label : "Your enquiry"}
          </span>
        </div>

        {/* Lid: two flaps that fold in when the carton is packed */}
        <motion.div
          {...flap(125, 0.25)}
          className="absolute left-0 top-0 [transform-style:preserve-3d]"
          style={{ y: -HEIGHT / 2, z: -DEPTH / 2 }}
        >
          <div
            className="absolute bg-[#C99A63]"
            style={{
              width: WIDTH,
              height: DEPTH / 2,
              left: -WIDTH / 2,
              top: 0,
              transformOrigin: "top",
              transform: "rotateX(90deg)",
            }}
          />
        </motion.div>
        <motion.div
          {...flap(-150, 0.35)}
          className="absolute left-0 top-0 [transform-style:preserve-3d]"
          style={{ y: -HEIGHT / 2, z: DEPTH / 2 }}
        >
          <div
            className="absolute bg-[#DDB27C]"
            style={{
              width: WIDTH,
              height: DEPTH / 2,
              left: -WIDTH / 2,
              top: -DEPTH / 2,
              transformOrigin: "bottom",
              transform: "rotateX(90deg)",
            }}
          />
        </motion.div>

        {/* Tape across the closed lid */}
        <motion.div
          className={cn(FACE, "bg-[#25D366]")}
          style={face(WIDTH, 18, `translateY(${-HEIGHT / 2 - 1}px) rotateX(90deg)`)}
          initial={{ opacity: 0 }}
          animate={{ opacity: packed ? 1 : 0 }}
          transition={{ duration: 0.2, delay: packed && !reduceMotion ? 0.7 : 0 }}
        />
      </motion.div>
    </div>
  );
}
