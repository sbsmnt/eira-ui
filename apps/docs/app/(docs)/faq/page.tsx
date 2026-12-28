import Link from "next/link";
import { plainText, RichText } from "~/app/_components/rich-text";
import { questions } from "~/app/_lib/questions";
import { pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, eira, StructuredData } from "~/app/_lib/structured-data";

export const metadata = pageMetadata({
  title: "Common questions about Eira, the React design system",
  description:
    "What Eira is, how it differs from shadcn/ui, what it costs, what it needs, and how to change, update and use it with AI agents.",
  path: "/faq",
  image: "faq",
});

export default function QuestionsPage() {
  return (
    <article className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-10">
      <StructuredData
        things={[
          {
            "@type": "FAQPage",
            about: eira,
            mainEntity: questions.map(({ question, answer }) => ({
              "@type": "Question",
              name: question,
              acceptedAnswer: { "@type": "Answer", text: plainText(answer) },
            })),
          },
          breadcrumbs({ name: "Common questions", path: "/faq" }),
        ]}
      />
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">Common questions</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          What Eira is, what it needs and how it fits with what you already use.
        </p>
      </header>
      {questions.map(({ id, question, answer, more }) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id} className="scroll-mt-32 text-xl font-semibold tracking-tight lg:scroll-mt-20">
            {question}
          </h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            <RichText>{answer}</RichText>
          </p>
          {more && (
            <Link
              href={more.href}
              className="mt-2 inline-block text-sm underline underline-offset-2 hover:text-muted-foreground"
            >
              {more.label}
            </Link>
          )}
        </section>
      ))}
    </article>
  );
}
