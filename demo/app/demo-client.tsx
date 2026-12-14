"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { readView } from "./demo-model";
import { LeavePlanner } from "./leave-planner";
import { ReleaseCase } from "./release-case";

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}
const readHash = () => window.location.hash;
const emptyHash = () => "";

export function DemoClient() {
  const hash = useSyncExternalStore(subscribe, readHash, emptyHash);
  const view = readView(hash);
  const mainRef = useRef<HTMLElement>(null);
  const home = !hash || hash === "#/";
  const route = home ? "home" : view.technical ? "technical" : "exercises";
  const previous = useRef(route);
  useEffect(() => {
    if (previous.current !== route) {
      // The export renders the planner first. Resolve anchors after hydration.
      const anchor = document.getElementById(hash.slice(1));
      if (anchor) {
        anchor.focus({ preventScroll: true });
        anchor.scrollIntoView();
      } else {
        mainRef.current?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }
      previous.current = route;
    }
  }, [route, hash]);
  if (home) return <LeavePlanner mainRef={mainRef} />;
  return <ReleaseCase mainRef={mainRef} view={view} />;
}
