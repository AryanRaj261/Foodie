import { PLATFORM_FEE } from "../../lib/pricing";
import { money } from "./types";

export function Bill({
  subtotal,
  discount,
  delivery,
  tip,
  total,
}: {
  subtotal: number;
  discount: number;
  delivery: number;
  tip: number;
  total: number;
}) {
  return (
    <div className="bill">
      <p>
        <span>Subtotal</span>
        <b>{money(subtotal)}</b>
      </p>
      {discount > 0 && (
        <p className="discount">
          <span>Foodie savings</span>
          <b>−{money(discount)}</b>
        </p>
      )}
      <p>
        <span>Delivery fee</span>
        <b>{delivery ? money(delivery) : "Free"}</b>
      </p>
      <p>
        <span>Platform fee</span>
        <b>{subtotal ? money(PLATFORM_FEE) : money(0)}</b>
      </p>
      {tip > 0 && (
        <p>
          <span>Partner tip</span>
          <b>{money(tip)}</b>
        </p>
      )}
      <hr />
      <p className="bill-total">
        <span>To pay</span>
        <b>{money(total)}</b>
      </p>
    </div>
  );
}
