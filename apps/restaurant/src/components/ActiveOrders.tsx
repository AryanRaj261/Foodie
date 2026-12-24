import {DashboardPanel} from "./DashboardPanel";
export function ActiveOrders(){return <DashboardPanel title="Active orders" action="16 live"><ul className="list">{[["#FD-84189","Preparing · 08:43"],["#FD-84192","Ready for pickup"],["#FD-84196","Driver assigned"]].map(([id,state])=><li key={id}><b>{id}</b><span className="badge">{state}</span></li>)}</ul></DashboardPanel>}
