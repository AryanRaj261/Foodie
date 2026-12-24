"use client";
import {useState} from "react";
import {RestaurantSidebar} from "../components/RestaurantSidebar";
import {SalesOverview} from "../components/SalesOverview";
import {RevenueAnalytics} from "../components/RevenueAnalytics";
import {IncomingOrders} from "../components/IncomingOrders";
import {ActiveOrders} from "../components/ActiveOrders";
import {KitchenDisplay} from "../components/KitchenDisplay";
import {MenuManagement} from "../components/MenuManagement";
import {FoodItemForm} from "../components/FoodItemForm";
import {InventoryManagement} from "../components/InventoryManagement";
import {RestaurantAvailability} from "../components/RestaurantAvailability";
import {OfferManagement} from "../components/OfferManagement";
import {CustomerReviews} from "../components/CustomerReviews";
import {BestSellingItems} from "../components/BestSellingItems";
import {SettlementHistory} from "../components/SettlementHistory";
import {RestaurantSettings} from "../components/RestaurantSettings";
export default function RestaurantPage(){const [active,setActive]=useState("Overview");return <main className="portal"><RestaurantSidebar active={active} onSelect={setActive}/><section className="content"><header className="header"><div><p className="eyebrow">SUNRISE KITCHEN · RESTAURANT CONSOLE</p><h1>Service, beautifully in motion.</h1></div><span className="live">Accepting orders</span></header><SalesOverview/><div className="grid analytics"><RevenueAnalytics/><IncomingOrders/><ActiveOrders/><RestaurantAvailability/></div><div className="grid wide"><KitchenDisplay/><MenuManagement/><FoodItemForm/></div><div className="grid"><InventoryManagement/><OfferManagement/><CustomerReviews/><BestSellingItems/></div><div className="grid"><SettlementHistory/><RestaurantSettings/></div></section></main>}
