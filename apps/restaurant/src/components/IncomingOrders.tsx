import {DashboardPanel} from "./DashboardPanel";
export function IncomingOrders(){return <DashboardPanel title="Incoming orders" action="View queue"><ul className="list">{[["#FD-84201 · 2 items","₹438 · 3 min ago"],["#FD-84205 · 4 items","₹729 · 1 min ago"],["#FD-84208 · 1 item","₹214 · just now"]].map(([name,meta])=><li key={name}><b>{name}</b><span>{meta}</span></li>)}</ul></DashboardPanel>}
