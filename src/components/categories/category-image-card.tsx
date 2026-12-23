"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";

interface CategoryImageCardProps {
  category: Category;
  index?: number;
  className?: string;
  /** Entrance animation — disable inside carousels so slides don't re-init */
  animate?: boolean;
}

export function CategoryImageCard({
  category,
  index = 0,
  className,
  animate = true,
}: CategoryImageCardProps) {
  const card = (
    <Link href={`/categories/${category.slug}`} className="block">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-border/60 shadow-sm transition-all duration-300 group-hover:-translate-y-0.5 group-hover:shadow-md">
        <Image
          src={category.image}
          alt={category.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <p className="absolute inset-x-0 bottom-0 p-3 text-white">
          <span className="block text-sm font-bold leading-tight sm:text-base">
            {category.name}
          </span>
          <span className="mt-0.5 block text-xs sm:text-sm">
            {category.productCount} product{category.productCount === 1 ? "" : "s"}
          </span>
        </p>
      </div>
    </Link>
  );

  if (!animate) {
    return <div className={cn("group", className)}>{card}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className={cn("group", className)}
    >
      {card}
    </motion.div>
  );
}
