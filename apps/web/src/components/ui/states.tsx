"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface EmptyStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface EmptyStateProps {
  icon: LucideIcon;
  eyebrow?: string;
  title: string;
  description: string;
  action?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  tone?: "orange" | "emerald" | "charcoal";
  compact?: boolean;
  className?: string;
}

/**
 * Polished 3D glassmorphic empty state with floating icon medallion,
 * soft ambient glow, clean typography, and primary/secondary actions.
 */
export function EmptyState({
  icon: Icon,
  eyebrow,
  title,
  description,
  action,
  secondaryAction,
  tone = "orange",
  compact = false,
  className,
}: EmptyStateProps) {
  const iconTone =
    tone === "emerald"
      ? "from-[#16A34A] to-veg shadow-[0_14px_28px_-8px_rgba(21,128,61,0.5)]"
      : tone === "charcoal"
        ? "from-[#292524] to-charcoal shadow-[0_14px_28px_-8px_rgba(28,25,23,0.45)]"
        : "from-orange-bright to-orange-primary shadow-[0_14px_28px_-8px_rgba(234,88,12,0.55)]";

  const haloTone =
    tone === "emerald"
      ? "bg-veg/14"
      : tone === "charcoal"
        ? "bg-charcoal/10"
        : "bg-orange-bright/16";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fh-glass fh-glow-tile relative overflow-hidden rounded-3xl text-center",
        compact ? "px-6 py-10" : "px-8 py-14 sm:px-12",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 top-8 h-32 w-32 -translate-x-1/2 rounded-full blur-2xl",
          haloTone,
        )}
      />

      <div className="relative z-10 mx-auto flex max-w-md flex-col items-center">
        <div
          className={cn(
            "mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br text-white ring-4 ring-white/60",
            iconTone,
          )}
        >
          <Icon className="h-7 w-7" />
        </div>

        {eyebrow && (
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-orange-primary">
            {eyebrow}
          </p>
        )}

        <h2 className={cn("font-display font-bold text-charcoal", compact ? "text-xl" : "text-2xl sm:text-3xl")}>
          {title}
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">{description}</p>

        {(action || secondaryAction) && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {action &&
              (action.href ? (
                <Button asChild size={compact ? "sm" : "default"} onClick={action.onClick}>
                  <Link href={action.href}>
                    {action.label}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <Button type="button" size={compact ? "sm" : "default"} onClick={action.onClick}>
                  {action.label}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ))}

            {secondaryAction &&
              (secondaryAction.href ? (
                <Button asChild variant="outline" size={compact ? "sm" : "default"}>
                  <Link href={secondaryAction.href}>{secondaryAction.label}</Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size={compact ? "sm" : "default"}
                  onClick={secondaryAction.onClick}
                >
                  {secondaryAction.label}
                </Button>
              ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

/**
 * Shimmer skeleton matching Dish Card proportions.
 */
export function DishCardSkeleton() {
  return (
    <div className="fh-glass overflow-hidden rounded-2xl p-3">
      <Skeleton className="aspect-[4/3] w-full rounded-xl" />
      <div className="mt-3.5 space-y-2.5 px-1">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-2/3 rounded-lg" />
          <Skeleton className="h-4 w-12 rounded-lg" />
        </div>
        <Skeleton className="h-3 w-4/5 rounded-lg" />
        <div className="flex items-center justify-between pt-1.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/**
 * Shimmer skeleton matching Restaurant Card proportions.
 */
export function RestaurantCardSkeleton() {
  return (
    <div className="fh-glass overflow-hidden rounded-2xl">
      <Skeleton className="h-48 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-1/2 rounded-lg" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="h-3.5 w-3/4 rounded-lg" />
        <div className="flex items-center gap-3 pt-1">
          <Skeleton className="h-4 w-16 rounded-full" />
          <Skeleton className="h-4 w-20 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/**
 * Shimmer skeleton for Orders / History lists.
 */
export function OrderListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="fh-glass flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-44 rounded-lg" />
              <Skeleton className="h-3 w-64 rounded-lg" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Shimmer skeleton for SaaS / Customer dashboards while authenticating or fetching data.
 */
export function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-28 rounded-full" />
          <Skeleton className="h-9 w-64 rounded-xl" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="fh-glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-11 w-11 rounded-2xl" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-7 w-24 rounded-lg" />
            <Skeleton className="mt-2 h-3.5 w-32 rounded-lg" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="fh-glass rounded-2xl p-6 lg:col-span-8">
          <Skeleton className="mb-4 h-5 w-40 rounded-lg" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
        <div className="fh-glass space-y-3 rounded-2xl p-6 lg:col-span-4">
          <Skeleton className="h-5 w-36 rounded-lg" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
