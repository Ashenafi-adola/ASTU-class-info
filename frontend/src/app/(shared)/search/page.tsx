import SearchResults from "@/components/search/search-results";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Search({ searchParams }: Props) {
  const params = await searchParams;
  const read = (name: string) => (typeof params[name] === "string" ? params[name] : "");
  return <SearchResults filters={{ q: read("q"), course: read("course"), category: read("category") }} />;
}
