import { RoutePage } from "../../../../components/route-page";
export default function PaymentFailurePage() { return <RoutePage eyebrow="Payment needs attention" title="Let’s try that again." description="The production flow will show a provider-specific recovery path without exposing payment details." primary={{ label: "Return to checkout", href: "/checkout" }}/>; }
