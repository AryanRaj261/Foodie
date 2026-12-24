"use client";
import {useState} from "react";
import {DeliverySidebar} from "../components/DeliverySidebar";
import {AvailabilityToggle} from "../components/AvailabilityToggle";
import {IncomingDeliveryRequest} from "../components/IncomingDeliveryRequest";
import {ActiveDelivery} from "../components/ActiveDelivery";
import {PickupDetails} from "../components/PickupDetails";
import {DeliveryNavigation} from "../components/DeliveryNavigation";
import {CustomerDetails} from "../components/CustomerDetails";
import {DeliveryVerification} from "../components/DeliveryVerification";
import {EarningsOverview} from "../components/EarningsOverview";
import {DeliveryHistory} from "../components/DeliveryHistory";
import {PerformanceChart} from "../components/PerformanceChart";
import {IncentiveTracker} from "../components/IncentiveTracker";
import {DeliverySupport} from "../components/DeliverySupport";
export default function DeliveryPage(){const[active,setActive]=useState("Home");return <main className="rider-shell"><DeliverySidebar active={active} onSelect={setActive}/><section className="rider-content"><header className="rider-header"><div><p className="eyebrow">GOOD EVENING, ARJUN · RIDER CONSOLE</p><h1>Every delivery, in command.</h1></div><span className="online">Online · sharing location</span></header><EarningsOverview/><div className="rider-grid"><AvailabilityToggle/><IncomingDeliveryRequest/><ActiveDelivery/><PickupDetails/></div><div className="rider-grid wide"><DeliveryNavigation/><CustomerDetails/><DeliveryVerification/></div><div className="rider-grid"><DeliveryHistory/><PerformanceChart/><IncentiveTracker/><DeliverySupport/></div></section></main>}
