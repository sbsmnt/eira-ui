import { CodeBlock } from "@eira/ui/components/code-block";
import { type ComponentPart, componentParts } from "~/app/_components/component-parts";
import { RichText } from "~/app/_components/rich-text";
import { getImport } from "~/app/_lib/demo-source";

/** Everything a component exports: the import to copy, then each part with its props. */
export function PartsReference({ slug }: { slug: string }) {
  const groups = componentParts[slug] ?? [];
  const names = groups.flatMap((group) => group.parts.map((part) => part.name));
  return (
    <>
      <CodeBlock code={getImport(slug, names)} lang="tsx" title="Import only what you use" />
      <div className="mt-5 grid gap-10">
        {groups.map((group) => (
          <div key={group.title} className="grid gap-4">
            <div>
              <h3 className="font-semibold">{group.title}</h3>
              {group.description && (
                <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                  <RichText>{group.description}</RichText>
                </p>
              )}
            </div>
            {group.parts.map((part) => (
              <Part key={part.name} part={part} />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function Part({ part }: { part: ComponentPart }) {
  return (
    <div className="overflow-hidden rounded-lg border text-sm">
      <div className="bg-surface px-4 py-3">
        <h4 id={part.name} className="scroll-mt-32 font-mono font-semibold lg:scroll-mt-20">
          {part.name}
        </h4>
        <p className="mt-1 max-w-3xl text-muted-foreground">
          <RichText>{part.description}</RichText>
        </p>
      </div>
      {part.props && (
        <dl className="divide-y border-t">
          {part.props.map((prop) => (
            <div
              key={prop.name}
              className="grid gap-x-4 gap-y-1 px-4 py-2.5 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]"
            >
              <dt className="font-mono text-[0.8125rem] font-medium">
                {prop.name}
                {prop.required && (
                  <span className="ml-2 font-sans text-xs font-normal text-muted-foreground">
                    required
                  </span>
                )}
              </dt>
              <dd className="grid min-w-0 gap-1">
                <span>
                  <RichText>{prop.description}</RichText>
                </span>
                <span className="font-mono text-xs break-words text-muted-foreground">
                  {prop.type}
                  {prop.default && (
                    <>
                      <span className="font-sans"> · default </span>
                      {prop.default}
                    </>
                  )}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
