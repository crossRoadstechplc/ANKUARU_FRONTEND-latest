import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PropsWithChildren } from "react";

import { ContentDescription } from "@/features/marketplace/components/content-description";
import { collectContentLinks, contentLink } from "@/features/marketplace/lib/content-links";
import { PublishedContentDetailPage } from "@/features/marketplace/pages/published-content-detail-page";
import type { NewsItem } from "@/features/marketplace/data/news";

vi.mock("@/features/marketplace/components/shell/marketplace-shell", () => ({
  MarketplaceShell: ({ children }: PropsWithChildren) => <>{children}</>,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: PropsWithChildren<{ to: string; className?: string }>) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

const pdf =
  "https://awakilofiles.nyc3.digitaloceanspaces.com/Ankuaru_Contents/Tender/1796652811992-ZZ.pdf";

describe("Tender and event descriptions", () => {
  it("turns a bold Markdown attachment into one named download card", () => {
    const { container } = render(
      <ContentDescription text={`ZZ.pdf: **[${pdf}](${pdf})**\u00a0`} />,
    );
    const link = screen.getByRole("link", { name: /ZZ.pdf.*PDF document.*Download/ });
    expect(link).toHaveAttribute("href", pdf);
    expect(link).toHaveAttribute("download", "ZZ.pdf");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(container).not.toHaveTextContent("**");
    expect(container).not.toHaveTextContent("https://");
  });

  it("keeps signed file URLs intact and preserves surrounding instructions", () => {
    const url = `${pdf}?token=abc%2F123&expires=999`;
    render(<ContentDescription text={`Please read ${url} before submitting.`} />);
    expect(screen.getByRole("link", { name: /Download ZZ.pdf/ })).toHaveAttribute("href", url);
    expect(screen.getByText(/Please read/)).toHaveTextContent("before submitting.");
  });

  it("shows Apply now for websites and retains headings, emphasis, lists and contact links", () => {
    render(
      <ContentDescription
        text={
          "## Requirements\n1. **Business license**\n2. Tax certificate\n\n[Application portal](https://example.com/apply)\n\nEmail bids@example.com"
        }
      />,
    );
    expect(screen.getByRole("heading", { name: "Requirements" })).toBeVisible();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Business license").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: /Application portal.*Apply now/ })).toHaveAttribute(
      "href",
      "https://example.com/apply",
    );
    expect(screen.getByRole("link", { name: "bids@example.com" })).toHaveAttribute(
      "href",
      "mailto:bids@example.com",
    );
  });

  it("deduplicates attachments found in the URL, body and contact fields", () => {
    expect(
      collectContentLinks(pdf, `ZZ.pdf: **[${pdf}](${pdf})**`, `${pdf}\nhttps://example.com/apply`),
    ).toHaveLength(2);
  });

  it("does not create executable links or render pasted HTML", () => {
    expect(contentLink("javascript:alert(1)")).toBeNull();
    expect(contentLink("data:text/html,hello")).toBeNull();
    const { container } = render(
      <ContentDescription text={"<script>alert(1)</script>\n[Bad](javascript:alert(1))"} />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("finds body-only documents and contact application links in the detail page", () => {
    const item: NewsItem = {
      id: "tender-1",
      title: "Supply tender",
      summary: "Supply requirements",
      body: `ZZ.pdf: **[${pdf}](${pdf})**`,
      contact: `Apply at https://example.com/apply\n\n${pdf}`,
      source: "Tender issuer",
      category: "Market",
      publishedAt: "2026-12-01T09:00:00Z",
    };
    render(<PublishedContentDetailPage item={item} kind="tender" />);
    const sidebar = within(screen.getByRole("complementary"));
    expect(sidebar.getByRole("link", { name: /Apply now/ })).toHaveAttribute(
      "href",
      "https://example.com/apply",
    );
    expect(sidebar.getAllByRole("link", { name: /ZZ.pdf.*Download/ })).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "On this page" })).toBeVisible();
    expect(screen.getByText("Not specified")).toBeVisible();
  });

  it("keeps a closed tender's document available", () => {
    render(
      <PublishedContentDetailPage
        kind="tender"
        item={{
          id: "closed-tender",
          title: "Closed supply tender",
          summary: `Bid document: ${pdf}`,
          linkUrl: "https://example.com/apply",
          category: "Market",
          source: "Tender issuer",
          publishedAt: "2020-01-01T09:00:00Z",
          deadlineAt: "2020-02-01T09:00:00Z",
        }}
      />,
    );
    const sidebar = within(screen.getByRole("complementary"));
    expect(sidebar.getByRole("link", { name: /ZZ.pdf.*Download/ })).toHaveAttribute("href", pdf);
    expect(screen.getByRole("note")).toHaveTextContent("Applications are no longer accepted.");
  });

  it("shows event documents, registration links and navigation with event-specific labels", () => {
    render(
      <PublishedContentDetailPage
        kind="event"
        item={{
          id: "event-1",
          title: "Coffee trade fair",
          summary: "Meet local producers.",
          body: `## Programme\n- **Cupping**\n- Networking\n\nZZ.pdf: **[${pdf}](${pdf})**`,
          contact:
            "Book at https://example.com/register\n\n[Registration portal](https://example.com/register)",
          source: "Event organizer",
          category: "Market",
          publishedAt: "2026-12-01T09:00:00Z",
          startsAt: "2099-06-01T09:00:00Z",
          endsAt: "2099-06-01T17:00:00Z",
          location: "Addis Ababa",
        }}
      />,
    );
    const sidebar = within(screen.getByRole("complementary"));
    expect(sidebar.getByRole("link", { name: /Register now/ })).toHaveAttribute(
      "href",
      "https://example.com/register",
    );
    expect(sidebar.getAllByRole("link", { name: /ZZ.pdf.*Download/ })).toHaveLength(1);
    expect(screen.queryByText("Apply now")).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link")
        .filter((link) => link.getAttribute("href") === "https://example.com/register"),
    ).toHaveLength(1);
    const nav = within(screen.getByRole("navigation", { name: "On this page" }));
    expect(nav.getByRole("link", { name: "Registration" })).toHaveAttribute(
      "href",
      "#participation-details",
    );
    expect(nav.getByRole("link", { name: "Documents & links" })).toHaveAttribute(
      "href",
      "#event-links",
    );
    expect(nav.getByRole("link", { name: "Venue & map" })).toBeVisible();
    expect(screen.getByText("Date & time")).toBeVisible();
    expect(screen.getByText("Organizer")).toBeVisible();
    expect(screen.getByRole("button", { name: "Download calendar file (.ics)" })).toBeVisible();
  });

  it("keeps ended-event files available without prompting registration", () => {
    render(
      <PublishedContentDetailPage
        kind="event"
        item={{
          id: "ended-event",
          title: "Past trade fair",
          summary: `Programme: ${pdf}`,
          source: "Event organizer",
          category: "Market",
          publishedAt: "2020-01-01T09:00:00Z",
          startsAt: "2020-02-01T09:00:00Z",
          endsAt: "2020-02-01T17:00:00Z",
          linkUrl: "https://example.com/register",
        }}
      />,
    );
    expect(screen.getByRole("note")).toHaveTextContent("This event has ended.");
    const sidebar = within(screen.getByRole("complementary"));
    expect(sidebar.getByRole("link", { name: /ZZ.pdf.*Download/ })).toHaveAttribute("href", pdf);
    expect(sidebar.getByRole("link", { name: /View details/ })).toHaveAttribute(
      "href",
      "https://example.com/register",
    );
    expect(screen.queryByText("Register now")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Download calendar file (.ics)" }),
    ).not.toBeInTheDocument();
  });

  it("labels event dates that have not been provided", () => {
    render(
      <PublishedContentDetailPage
        kind="event"
        item={{
          id: "undated-event",
          title: "Upcoming fair",
          summary: "Details coming soon.",
          source: "Event organizer",
          category: "Market",
          publishedAt: "2026-12-01T09:00:00Z",
        }}
      />,
    );
    expect(screen.getByText("To be announced")).toBeVisible();
    expect(screen.queryByRole("link", { name: "Contact organizer" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Download calendar file (.ics)" }),
    ).not.toBeInTheDocument();
  });

  it.each(["tender", "event"] as const)(
    "shows repeated %s attachments only once and removes header pills",
    (kind) => {
      render(
        <PublishedContentDetailPage
          kind={kind}
          item={{
            id: "repeated-attachment",
            title: "Published announcement",
            summary: "Read the submission requirements.",
            body: `## Requirements\nPlease include your business license.\n\nZZ.pdf: **[${pdf}](${pdf})**`,
            contact: `ZZ.pdf: **[${pdf}](${pdf})**`,
            linkUrl: pdf,
            source: "Addis Zemen",
            category: "Market",
            featured: true,
            publishedAt: "2026-12-01T09:00:00Z",
          }}
        />,
      );
      expect(
        screen.getAllByRole("link").filter((link) => link.getAttribute("href") === pdf),
      ).toHaveLength(1);
      expect(screen.getAllByText("ZZ.pdf")).toHaveLength(1);
      expect(screen.getByText("Please include your business license.")).toBeVisible();
      const header = screen.getByRole("heading", { level: 1 }).closest("header")!;
      expect(
        within(header).queryByText(kind === "event" ? "Event" : "Tender"),
      ).not.toBeInTheDocument();
      expect(within(header).queryByText("Market")).not.toBeInTheDocument();
      expect(within(header).queryByText("Featured")).not.toBeInTheDocument();
    },
  );
});
