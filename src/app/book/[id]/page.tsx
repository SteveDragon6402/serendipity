import { BookDeepView } from "@/components/book/BookDeepView";

export default async function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BookDeepView id={id} />;
}
