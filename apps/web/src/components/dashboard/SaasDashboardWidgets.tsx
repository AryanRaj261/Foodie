"use client";

import Link from "next/link";
import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  Bell,
  Clock,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { TiltGlowCard } from "@/components/motion/Motion3D";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useApp } from "@/components/providers/AppProvider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn, formatDateTime, formatINR } from "@/lib/utils";
import type { FoodItem, ReviewItem } from "@/types";

export type SidebarNavItem<T extends string> = {
  id: T;
  label: string;
  icon: React.ElementType;
  badge?: number;
};

interface SaasDashboardLayoutProps<T extends string> {
  brandSubtitle: string;
  title: string;
  greeting: string;
  userName: string;
  userRoleLabel: string;
  navItems: SidebarNavItem<T>[];
  activeTab: T;
  onTabChange: (tab: T) => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  rightRail?: React.ReactNode;
  sidebarFooterCta?: { label: string; href: string; text: string };
  children: React.ReactNode;
}

export function SaasDashboardLayout<T extends string>({
  brandSubtitle,
  title,
  greeting,
  userName,
  userRoleLabel,
  navItems,
  activeTab,
  onTabChange,
  searchValue,
  onSearchChange,
  rightRail,
  sidebarFooterCta,
  children,
}: SaasDashboardLayoutProps<T>) {
  const initials = userName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-360 px-2.5 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="fh-glass rounded-3xl p-2.5 shadow-[0_28px_72px_-24px_rgba(28,25,23,0.18)] sm:rounded-4xl sm:p-5">
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
          {/* Left Navigation Rail */}
          <aside className="flex flex-col justify-between rounded-2xl border border-white/75 bg-white/70 p-3 backdrop-blur-md sm:p-3.5 lg:col-span-2">
            <div>
              <div className="mb-3 px-2 sm:mb-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-primary">
                  {brandSubtitle}
                </p>
                <p className="font-display text-lg font-bold text-charcoal">FoodieHub OS</p>
              </div>

              <nav aria-label="Dashboard sections" className="no-scrollbar flex snap-x gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                {navItems.map((item) => {
                  const active = item.id === activeTab;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onTabChange(item.id)}
                      className={cn(
                        "flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-all",
                        active
                          ? "border-l-4 border-orange-primary bg-[#FFF2E8] font-bold text-orange-primary shadow-xs"
                          : "text-charcoal-muted hover:bg-cream hover:text-charcoal",
                      )}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.badge === "number" && item.badge > 0 && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-primary px-1.5 text-[10px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {sidebarFooterCta && (
              <div className="mt-6 hidden rounded-2xl border border-orange-200/80 bg-linear-to-b from-[#FFF7EE] to-[#FFEBD6] p-4 text-center lg:block">
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-b from-orange-bright to-orange-primary text-white shadow-md">
                  <Sparkles className="h-5 w-5" />
                </div>
                <p className="text-[11px] leading-relaxed font-medium text-charcoal-muted">
                  {sidebarFooterCta.text}
                </p>
                <Button asChild size="sm" className="mt-3 w-full rounded-xl text-[11px]">
                  <Link href={sidebarFooterCta.href}>{sidebarFooterCta.label}</Link>
                </Button>
              </div>
            )}
          </aside>

          {/* Center + Right Content Area */}
          <div className={cn("space-y-5", rightRail ? "lg:col-span-10" : "lg:col-span-10")}>
            {/* Top SaaS Header Bar */}
            <div className="flex flex-col gap-3 rounded-2xl border border-white/75 bg-white/65 px-4 py-3.5 backdrop-blur-md sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5">
              <div>
                <h1 className="font-display text-xl font-bold text-charcoal sm:text-3xl">{title}</h1>
                <p className="text-xs font-medium text-[#78716C]">{greeting}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                {onSearchChange && (
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
                    <input
                      value={searchValue ?? ""}
                      onChange={(e) => onSearchChange(e.target.value)}
                      placeholder="Search orders, dishes..."
                      aria-label="Filter dashboard"
                      className="fh-input-3d h-9 w-full rounded-full pl-9 pr-3 text-xs text-charcoal"
                    />
                  </div>
                )}

                <ThemeToggle />

                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/80 text-charcoal-muted shadow-xs">
                  <Bell className="h-4 w-4 text-orange-primary" />
                </span>

                <div className="flex items-center gap-2.5 rounded-full border border-white/80 bg-white/80 py-1 pl-1.5 pr-3.5 shadow-xs">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-b from-orange-bright to-orange-primary text-xs font-bold text-white">
                    {initials}
                  </span>
                  <div className="text-left leading-tight">
                    <p className="text-xs font-bold text-charcoal">{userName}</p>
                    <p className="text-[10px] font-semibold text-[#78716C]">{userRoleLabel}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Inner Grid: Main Workspace + Optional Right Rail */}
            <div className={cn("grid gap-5", rightRail ? "xl:grid-cols-12" : "")}>
              <div className={cn("min-w-0 space-y-5", rightRail ? "xl:col-span-9" : "")}>
                {children}
              </div>
              {rightRail && <div className="space-y-5 xl:col-span-3">{rightRail}</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function KpiMetricTile({
  label,
  value,
  trend,
  icon: Icon,
}: {
  label: string;
  value: string;
  trend: string;
  icon: React.ElementType;
}) {
  return (
    <TiltGlowCard glowTone="orange" maxTilt={8} lift={-6} prism conicGlow>
      <div className="group fh-shine-sweep relative z-10 flex items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3.5">
          <span className="fh-beacon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-b from-[#FF8A2B] to-orange-primary text-white shadow-[0_10px_22px_-6px_rgba(234,88,12,0.8)] transition-transform duration-300 group-hover:scale-110">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-[#78716C]">{label}</p>
            <p className="mt-0.5 font-display text-2xl font-bold text-charcoal">{value}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-veg">
          <TrendingUp className="h-3 w-3" /> {trend}
        </span>
      </div>
    </TiltGlowCard>
  );
}

export function RevenueDualAreaChart({
  totalRevenue,
  series,
}: {
  totalRevenue: number;
  series: { date: string; revenue: number; orders: number }[];
}) {
  const { resolvedTheme } = useApp();
  const baselineStroke = resolvedTheme === "dark" ? "#D6CFC7" : "#1C1917";
  const chartData =
    series.length >= 2
      ? series.map((s) => ({
          label: s.date.slice(5),
          income: s.revenue,
          baseline: Math.round(s.revenue * 0.58),
        }))
      : [
          { label: "Mon", income: Math.round(totalRevenue * 0.14) || 1200, baseline: 650 },
          { label: "Tue", income: Math.round(totalRevenue * 0.18) || 1680, baseline: 820 },
          { label: "Wed", income: Math.round(totalRevenue * 0.16) || 1450, baseline: 790 },
          { label: "Thu", income: Math.round(totalRevenue * 0.24) || 2340, baseline: 1120 },
          { label: "Fri", income: Math.round(totalRevenue * 0.28) || 2680, baseline: 1240 },
          { label: "Sat", income: Math.round(totalRevenue * 0.34) || 3120, baseline: 1410 },
        ];

  return (
    <Card className="p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#78716C]">Total Revenue</p>
          <p className="font-display text-2xl font-bold text-charcoal">{formatINR(totalRevenue)}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-charcoal">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-bright" /> Revenue
          </span>
          <span className="inline-flex items-center gap-1.5 text-charcoal-muted">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: baselineStroke }} /> Cost Est.
          </span>
        </div>
      </div>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="fhRevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F97316" stopOpacity={0.34} />
                <stop offset="95%" stopColor="#F97316" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis dataKey="label" stroke="#A8A29E" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke="#A8A29E" fontSize={11} tickLine={false} axisLine={false} width={44} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#1C1917",
                border: "none",
                borderRadius: "12px",
                color: "#FAF6EE",
                fontSize: "12px",
              }}
            />
            <Area type="monotone" dataKey="income" stroke="#F97316" strokeWidth={2.5} fill="url(#fhRevGrad)" />
            <Area type="monotone" dataKey="baseline" stroke={baselineStroke} strokeWidth={1.75} fill="transparent" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

const DONUT_COLORS = ["#F97316", "#FDBA74", "#1C1917", "#F59E0B", "#15803D"];

export function TopCategoriesDonut({
  items,
}: {
  items: { name: string; value: number }[];
}) {
  const safeItems =
    items.length > 0
      ? items.slice(0, 4)
      : [
          { name: "Indian Classics", value: 38 },
          { name: "Sourdough Pizza", value: 27 },
          { name: "Burgers", value: 20 },
          { name: "Desserts", value: 15 },
        ];
  const total = safeItems.reduce((s, i) => s + i.value, 0) || 1;

  return (
    <Card className="flex h-full flex-col justify-between p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-charcoal">Top Categories</h3>
        <span className="rounded-lg bg-cream px-2 py-0.5 text-[10px] font-semibold text-[#78716C]">Live Mix</span>
      </div>
      <div className="my-1 h-40 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={safeItems}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={42}
              outerRadius={66}
              paddingAngle={3}
            >
              {safeItems.map((entry, idx) => (
                <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px]">
        {safeItems.map((entry, idx) => (
          <div key={entry.name} className="flex items-center gap-1.5 truncate">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
            />
            <span className="truncate text-charcoal-muted">{entry.name}</span>
            <span className="ml-auto font-bold text-charcoal">{Math.round((entry.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function OrdersOverviewBars({
  series,
}: {
  series: { date: string; orders: number }[];
}) {
  const data =
    series.length >= 3
      ? series.map((s) => ({ label: s.date.slice(5), orders: s.orders }))
      : [
          { label: "Mon", orders: 14 },
          { label: "Tue", orders: 19 },
          { label: "Wed", orders: 16 },
          { label: "Thu", orders: 28 },
          { label: "Fri", orders: 23 },
          { label: "Sat", orders: 21 },
          { label: "Sun", orders: 18 },
        ];
  const peak = Math.max(...data.map((d) => d.orders));

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-charcoal">Orders Overview</h3>
        <span className="rounded-lg bg-cream px-2.5 py-1 text-[11px] font-semibold text-[#78716C]">This Week</span>
      </div>
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barSize={28}>
            <XAxis dataKey="label" stroke="#A8A29E" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke="#A8A29E" fontSize={11} tickLine={false} axisLine={false} width={30} />
            <Tooltip
              cursor={{ fill: "rgba(249,115,22,0.08)" }}
              contentStyle={{
                backgroundColor: "#1C1917",
                border: "none",
                borderRadius: "10px",
                color: "#FAF6EE",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="orders" radius={[10, 10, 4, 4]}>
              {data.map((entry) => (
                <Cell key={entry.label} fill={entry.orders === peak ? "#F97316" : "#FFE8D4"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function OrderTypesBreakdown({
  rows,
}: {
  rows: { label: string; count: number; percent: number; icon: React.ElementType }[];
}) {
  return (
    <Card className="flex h-full flex-col justify-between p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-charcoal">Order Breakdown</h3>
        <span className="rounded-lg bg-cream px-2 py-0.5 text-[10px] font-semibold text-[#78716C]">Live</span>
      </div>
      <div className="space-y-4">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF2E8] text-orange-primary">
              <row.icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-charcoal">
                  {row.label} <span className="font-normal text-[#78716C]">{row.percent}%</span>
                </span>
                <span className="font-bold text-charcoal">{row.count}</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-cream-warm">
                <div
                  className="h-full rounded-full bg-linear-to-r from-charcoal to-orange-primary"
                  style={{ width: `${Math.max(6, Math.min(100, row.percent))}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function TrendingMenusRail({ foods }: { foods: FoodItem[] }) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-charcoal">Trending Menus</h3>
        <span className="text-[10px] font-semibold text-[#78716C]">Top Picks</span>
      </div>
      <div className="space-y-3.5">
        {foods.slice(0, 3).map((food) => (
          <TiltGlowCard key={food._id} glowTone="amber" maxTilt={7} lift={-4} prism>
            <Link
              href={`/food/${food._id}`}
              className="group fh-shine-sweep relative z-10 block overflow-hidden rounded-2xl p-2.5"
            >
              <div className="overflow-hidden rounded-xl bg-cream-warm">
                <img
                  src={food.images[0]}
                  alt={food.name}
                  loading="lazy"
                  className="h-28 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <h4 className="mt-2.5 line-clamp-1 text-xs font-bold text-charcoal group-hover:text-orange-primary">
                {food.name}
              </h4>
              <p className="text-[11px] text-[#78716C]">
                {typeof food.categoryId === "object" ? food.categoryId.name : "Signature Dish"}
              </p>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-charcoal-muted">
                  <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  {food.rating.toFixed(1)} · {food.reviewCount}
                </span>
                <span className="font-bold text-orange-primary">{formatINR(food.price)}</span>
              </div>
            </Link>
          </TiltGlowCard>
        ))}
      </div>
    </Card>
  );
}

export function RecentActivityRail({
  activities,
}: {
  activities: { id: string; actor: string; role: string; text: string; time: string }[];
}) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-charcoal">Recent Activity</h3>
        <Activity className="h-4 w-4 text-orange-primary" />
      </div>
      <div className="space-y-3">
        {activities.length === 0 ? (
          <p className="text-xs text-[#78716C]">Live activity events will appear here.</p>
        ) : (
          activities.slice(0, 5).map((item) => (
            <div key={item.id} className="flex items-start gap-2.5 text-xs">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFF2E8] text-orange-primary">
                <Clock className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="leading-snug text-charcoal">
                  <span className="font-bold">{item.actor}</span>{" "}
                  <span className="rounded bg-cream px-1 text-[10px] font-semibold text-[#78716C]">
                    {item.role}
                  </span>{" "}
                  <span className="text-charcoal-muted">{item.text}</span>
                </p>
                <p className="mt-0.5 text-[10px] text-[#A8A29E]">{formatDateTime(item.time)}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

export function CustomerReviewsStrip({ reviews }: { reviews: ReviewItem[] }) {
  if (reviews.length === 0) return null;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-charcoal">Customer Reviews</h3>
        <Link href="/restaurants" className="text-xs font-semibold text-orange-primary hover:underline">
          See More Reviews
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {reviews.slice(0, 2).map((rev) => (
          <Card key={rev._id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-charcoal">
                  {rev.restaurantId?.name || "FoodieHub Kitchen"}
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-charcoal-muted">
                  “{rev.comment}”
                </p>
                <div className="mt-2.5 flex items-center gap-2 text-[11px] text-[#78716C]">
                  <span className="font-semibold text-charcoal">{rev.userId?.name || "Guest"}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 font-bold text-[#F59E0B]">
                    ★ {rev.rating.toFixed(1)}
                  </span>
                </div>
              </div>
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#FFF2E8] to-[#FDBA74]/50 font-display text-lg font-bold text-orange-primary ring-2 ring-white shadow-sm">
                {(rev.userId?.name || "G").slice(0, 1).toUpperCase()}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
