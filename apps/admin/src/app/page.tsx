"use client";

import { useState } from "react";
import { AdminHeader } from "../components/AdminHeader";
import { AdminSidebar } from "../components/AdminSidebar";
import { OverviewMetrics } from "../components/OverviewMetrics";
import { RevenueChart } from "../components/RevenueChart";
import { OrderAnalytics } from "../components/OrderAnalytics";
import { CustomerGrowthChart } from "../components/CustomerGrowthChart";
import { RestaurantPerformance } from "../components/RestaurantPerformance";
import { LiveOrderMonitor } from "../components/LiveOrderMonitor";
import { UserManagementTable } from "../components/UserManagementTable";
import { RestaurantManagementTable } from "../components/RestaurantManagementTable";
import { DeliveryPartnerTable } from "../components/DeliveryPartnerTable";
import { PaymentTransactions } from "../components/PaymentTransactions";
import { RefundManagement } from "../components/RefundManagement";
import { CouponManagement } from "../components/CouponManagement";
import { SubscriptionManagement } from "../components/SubscriptionManagement";
import { FraudAlerts } from "../components/FraudAlerts";
import { SupportTickets } from "../components/SupportTickets";
import { SystemHealth } from "../components/SystemHealth";
import { AuditLogs } from "../components/AuditLogs";

export default function AdminPage() {
  const [active, setActive] = useState("Overview");
  return <main className="admin-shell"><AdminSidebar active={active} onSelect={setActive}/><section className="admin-content"><AdminHeader active={active}/><OverviewMetrics/><div className="admin-grid analytics"><RevenueChart/><OrderAnalytics/><CustomerGrowthChart/><RestaurantPerformance/></div><div className="admin-grid wide"><LiveOrderMonitor/><UserManagementTable/><RestaurantManagementTable/><DeliveryPartnerTable/></div><div className="admin-grid"><PaymentTransactions/><RefundManagement/><CouponManagement/><SubscriptionManagement/></div><div className="admin-grid"><FraudAlerts/><SupportTickets/><SystemHealth/><AuditLogs/></div></section></main>;
}
