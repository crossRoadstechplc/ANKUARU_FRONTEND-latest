import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ShowcaseHero } from "@/features/marketplace/components/simple-home/showcase-hero";
import type { NewsItem } from "@/features/marketplace/data/news";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    ...props
  }: ComponentProps<"a"> & { to: string; params: { newsId: string } }) => (
    <a href={to.replace("$newsId", params.newsId)} {...props} />
  ),
}));

const news: NewsItem[] = ["Coffee market update", "Sesame market update"].map((title, index) => ({
  id: String(index),
  title,
  summary: title,
  category: "Market",
  source: "Ankuaru",
  publishedAt: `2026-11-${13 - index}T00:00:00Z`,
}));

// jsdom does not implement pointer events or pointer capture.
class TestPointerEvent extends MouseEvent {
  pointerId = 1;
  isPrimary = true;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("PointerEvent", TestPointerEvent);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function mount(items = news) {
  render(<ShowcaseHero news={items} />);
  const hero = screen.getByRole("region", { name: "Highlights" });
  Object.defineProperty(hero, "setPointerCapture", { value: vi.fn() });
  return hero;
}

function swipe(hero: HTMLElement, dx: number, dy = 0) {
  fireEvent.pointerDown(hero, { clientX: 200, clientY: 200, button: 0 });
  fireEvent.pointerMove(hero, { clientX: 200 + dx, clientY: 200 + dy });
  fireEvent.pointerUp(hero, { clientX: 200 + dx, clientY: 200 + dy });
}

describe("Hero gesture navigation", () => {
  it("moves in both directions and wraps without visible slide controls", () => {
    const hero = mount();
    swipe(hero, -100);
    expect(screen.getByRole("heading", { name: news[1]!.title })).toBeVisible();
    swipe(hero, 100);
    expect(screen.getByRole("heading", { name: news[0]!.title })).toBeVisible();
    swipe(hero, 100);
    expect(screen.getByRole("heading", { name: news[1]!.title })).toBeVisible();
    expect(hero.querySelector("button")).toBeNull();
  });

  it("ignores vertical scrolling and small movements", () => {
    const hero = mount();
    swipe(hero, -50, 150);
    swipe(hero, -20);
    expect(screen.getByRole("heading", { name: news[0]!.title })).toBeVisible();
    expect(hero.setPointerCapture).not.toHaveBeenCalled();
  });

  it("suppresses the click after a drag but allows normal link clicks", () => {
    const hero = mount();
    swipe(hero, -100);
    const link = screen.getByRole("link", { name: "Read the story" });
    const draggedClick = createEvent.click(link);
    fireEvent(link, draggedClick);
    expect(draggedClick.defaultPrevented).toBe(true);

    fireEvent.pointerDown(link, { clientX: 200, clientY: 200, button: 0 });
    fireEvent.pointerUp(link, { clientX: 200, clientY: 200 });
    const click = createEvent.click(link);
    fireEvent(link, click);
    expect(click.defaultPrevented).toBe(false);
  });

  it("pauses autoplay during a gesture and resumes after cancellation", () => {
    const hero = mount();
    fireEvent.pointerDown(hero, { clientX: 200, clientY: 200, button: 0 });
    act(() => vi.advanceTimersByTime(16000));
    expect(screen.getByRole("heading", { name: news[0]!.title })).toBeVisible();
    fireEvent.pointerCancel(hero);
    act(() => vi.advanceTimersByTime(15000));
    expect(screen.getByRole("heading", { name: news[1]!.title })).toBeVisible();
  });

  it("supports keyboard navigation when the hero is focused", () => {
    const hero = mount();
    fireEvent.keyDown(hero, { key: "ArrowRight" });
    expect(screen.getByRole("heading", { name: news[1]!.title })).toBeVisible();
    fireEvent.keyDown(hero, { key: "ArrowLeft" });
    expect(screen.getByRole("heading", { name: news[0]!.title })).toBeVisible();
  });

  it("leaves a single story stationary", () => {
    const hero = mount(news.slice(0, 1));
    swipe(hero, -100);
    expect(screen.getByRole("heading", { name: news[0]!.title })).toBeVisible();
    expect(hero).not.toHaveAttribute("tabindex");
    expect(hero.setPointerCapture).not.toHaveBeenCalled();
  });
});
