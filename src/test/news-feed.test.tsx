import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState, type ReactNode } from "react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    search,
    hash,
    children,
    ...props
  }: {
    to: string;
    search?: Record<string, string>;
    hash?: string;
    children: ReactNode;
  }) => (
    <a
      href={`${to}${search ? `?${new URLSearchParams(search)}` : ""}${hash ? `#${hash}` : ""}`}
      {...props}
    >
      {children}
    </a>
  ),
}));

import { NewsFeed } from "@/features/marketplace/components/news-feed";
import { newsCategories, newsItems, type NewsCategory } from "@/features/marketplace/data/news";

afterEach(cleanup);

function Feed() {
  const [category, setCategory] = useState<NewsCategory | "All">("All");
  return <NewsFeed category={category} onCategoryChange={setCategory} />;
}

describe("News page content", () => {
  it("shows empty categories without fabricated stories", () => {
    render(<Feed />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(newsItems).toEqual([]);
    for (const category of newsCategories) {
      fireEvent.click(screen.getByRole("button", { name: category }));
      expect(screen.queryAllByRole("article")).toHaveLength(0);
      expect(screen.getByRole("button", { name: category })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    }
  });

  it("keeps category navigation usable without stories", () => {
    const onCategoryChange = vi.fn();
    render(<NewsFeed category="Market" onCategoryChange={onCategoryChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Origins" }));
    expect(onCategoryChange).toHaveBeenCalledWith("Origins");
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });
});
