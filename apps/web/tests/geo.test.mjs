import test from "node:test";
import assert from "node:assert/strict";
import {
  estimateDeliveryMinutes,
  findNearestPreset,
  haversineDistanceKm,
  isValidCoordinates,
} from "../src/lib/geo.ts";
import { locateRestaurants, locateRestaurantsForCity } from "../src/lib/catalog.ts";

test("validates coordinate ranges accurately", () => {
  assert.equal(isValidCoordinates(20.3533, 85.8266), true);
  assert.equal(isValidCoordinates(91, 85), false);
  assert.equal(isValidCoordinates(20, -181), false);
  assert.equal(isValidCoordinates(Number.NaN, 85), false);
});

test("computes realistic distances and ETAs between Bhubaneswar areas", () => {
  const patia = { lat: 20.3533, lng: 85.8266 };
  const saheedNagar = { lat: 20.2906, lng: 85.8436 };
  const km = haversineDistanceKm(patia, saheedNagar);
  assert.ok(km > 6 && km < 8.5, `Expected ~7.2 km, got ${km}`);
  assert.ok(estimateDeliveryMinutes(km, 18) > 35);
});

test("sorts restaurants nearest-first and flags deliverability by radius", () => {
  const khandagiri = { lat: 20.2569, lng: 85.7792 };
  const list = locateRestaurants(khandagiri, 8);
  assert.equal(list[0].name, "Kalinga Spice Co.");
  assert.equal(list[0].deliverable, true);
  const far = list.find((r) => r.name === "Mitti & Co.");
  assert.equal(far?.deliverable, false);
});

test("finds nearest preset fallback only when near Bhubaneswar", () => {
  const near = findNearestPreset({ lat: 20.299, lng: 85.825 });
  assert.equal(near.area, "Jaydev Vihar");
  assert.equal(near.source, "gps");

  const far = findNearestPreset({ lat: 28.6139, lng: 77.209 });
  assert.equal(far.city, "");
  assert.equal(far.label, "Current location");
  assert.equal(far.source, "gps");
});

test("localizes kitchens around cities outside Bhubaneswar using nearby areas", () => {
  const patna = { lat: 25.5943, lng: 85.1352 };
  const list = locateRestaurantsForCity(patna, 12, ["Danapur", "Rajendra Nagar"]);
  assert.equal(list.length, 6);
  assert.ok(list.every((r) => r.deliverable && r.distanceKm < 10));
  assert.ok(list.some((r) => r.area === "Danapur"));
  assert.ok(list.some((r) => r.area === "Rajendra Nagar"));
});
