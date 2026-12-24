const metrics = [["Gross volume", "₹4.82L", "↑ 16.2%"], ["Live orders", "128", "12 need attention"], ["Active kitchens", "84", "3 pending review"], ["Payment success", "99.3%", "Today"]];
export function OverviewMetrics() { return <div className="overview-metrics">{metrics.map(([label, value, detail])=><article key={label}><small>{label}</small><b>{value}</b><em>{detail}</em></article>)}</div>; }
