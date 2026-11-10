import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";

type HeroSearchProps = {
  onSearch: (query: string) => void;
};

export function HeroSearch({ onSearch }: HeroSearchProps) {
  const [value, setValue] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(value.trim());
  };

  return (
    <form
      onSubmit={submit}
      role="search"
      className="flex w-full flex-col gap-2 rounded-2xl bg-t-surface/95 p-2 shadow-xl ring-1 ring-t-border sm:flex-row sm:items-center"
      aria-label="Coffee marketplace search"
    >
      <label className="relative flex-1">
        <span className="sr-only">Search coffee origin, grade, processing, or supplier</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t-ink/40" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search origin, grade, processing, supplier…"
          className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3 text-sm font-semibold outline-none placeholder:text-t-ink/40 focus:ring-2 focus:ring-t-primary"
        />
      </label>
      <button
        type="submit"
        className="ank-btn rounded-xl bg-t-primary px-5 py-3 text-sm font-bold text-t-surface"
      >
        Search
      </button>
    </form>
  );
}
