import { RoutePage } from "../../../../components/route-page";
export default function PaymentSuccessPage() { return <RoutePage eyebrow="Payment confirmation" title="Your order is confirmed." description="Production payment confirmation must be based on verified provider webhooks, not this local demo route." primary={{ label: "View orders", href: "/orders" }}/>; }
