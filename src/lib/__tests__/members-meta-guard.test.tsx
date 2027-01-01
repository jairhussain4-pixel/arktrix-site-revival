// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://timetoprosperity.com/members"}
import { readFileSync } from "node:fs";
import { cleanup, render } from "@testing-library/react";
import { createElement, type ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Offer4MembersTracking } from "@/components/members-4/Offer4MembersTracking";
import { ProspererMembersTracking } from "@/components/members-prosperer/Offer4MembersTracking";
import { Route as EsMembers } from "@/routes/es.members";

const GLOBALS = ["fbq", "__metaTrack", "__metaAllow", "__metaAutomation", "__metaWhenVisible", "__esMembersPixelInit"];
const pages: [string, ComponentType][] = [
  ["/es/members", EsMembers.options.component as ComponentType],
  ["/offer-4/members", Offer4MembersTracking],
  ["/prosperer/members", ProspererMembersTracking],
];

let visibility: DocumentVisibilityState = "visible";
const fbq = vi.fn();
const pageViews = () => fbq.mock.calls.filter((c) => c[0] === "track" && c[1] === "PageView").length;

beforeEach(() => {
  visibility = "visible";
  fbq.mockClear();
  for (const key of GLOBALS) Reflect.deleteProperty(window, key);
  // The server relay is not under test here.
  Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: () => true });
  Object.assign(window, { fbq });
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  document.head.innerHTML = "<script></script>";
  // jsdom does not execute injected scripts; run ours as a browser would.
  const append = document.head.appendChild.bind(document.head);
  vi.spyOn(document.head, "appendChild").mockImplementation(<T extends Node>(node: T): T => {
    const added = append(node) as T;
    if (node instanceof HTMLScriptElement && /__metaAutomation|productionHost/.test(node.text)) new Function(node.text)();
    return added;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "webdriver");
});

describe.each(pages)("Meta measurement on %s", (_path, Page) => {
  it("counts a real visible visitor once", () => {
    render(createElement(Page));
    expect(pageViews()).toBe(1);
  });

  it("ignores automated browsers", () => {
    Object.defineProperty(navigator, "webdriver", { configurable: true, value: true });
    render(createElement(Page));
    expect(fbq).not.toHaveBeenCalled();
  });

  it("waits until a background tab is actually seen", () => {
    visibility = "hidden";
    render(createElement(Page));
    expect(pageViews()).toBe(0);
    visibility = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    expect(pageViews()).toBe(1);
  });
});

it("reports the French VIP checkout in euros, the currency it charges", () => {
  expect(readFileSync("src/site/prosperer-vip-blessing.html", "utf8")).toContain("{ value: amt, currency: 'EUR' }");
});
