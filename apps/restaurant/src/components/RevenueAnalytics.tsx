import {DashboardPanel} from "./DashboardPanel";
export function RevenueAnalytics(){return <DashboardPanel title="Revenue analytics" action="Last 7 days"><div className="bars">{[42,65,55,79,62,95,84].map((h,i)=><i key={i} style={{height:`${h}%`}}/>)}</div></DashboardPanel>}
