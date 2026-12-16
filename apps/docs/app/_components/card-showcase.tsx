import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@eira/ui/components/card";
import { ArrowUpRight, Check } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const articles = [
  {
    title: "Motion tokens",
    text: "One set of durations and springs for CSS and Motion.",
    tag: "Guide",
  },
  { title: "Theming in OKLCH", text: "Why perceptual colour makes palettes easier.", tag: "Essay" },
  { title: "Reduced motion", text: "Keeping meaning when animation is off.", tag: "Accessibility" },
];

export function CardShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Header, action and footer"
        description="The action sits in the header's corner, like a badge or menu."
        className="block"
      >
        <Card className="max-w-sm">
          <CardHeader>
            <CardTitle>Pro</CardTitle>
            <CardDescription>For growing teams</CardDescription>
            <CardAction>
              <Badge variant="soft">Popular</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            <p className="text-3xl font-semibold tracking-tight">
              €24<span className="text-sm font-normal text-muted-foreground"> / month</span>
            </p>
            {["Unlimited projects", "Priority support", "Custom domains"].map((feature) => (
              <p key={feature} className="flex items-center gap-2">
                <Check className="size-4 text-primary" /> {feature}
              </p>
            ))}
          </CardContent>
          <CardFooter>
            <Button className="w-full">Upgrade</Button>
          </CardFooter>
        </Card>
      </Demo>
      <Demo
        title="Interactive"
        description="When the whole card is one link, it lifts on hover and squashes when pressed. Tab to one to see its focus ring."
        className="grid w-full gap-3"
      >
        {articles.map((article) => (
          <Card key={article.title} interactive asChild className="gap-1.5 py-4">
            <a href="#card">
              <CardHeader className="px-4">
                <CardTitle className="text-sm">{article.title}</CardTitle>
                <CardDescription>{article.text}</CardDescription>
                <CardAction>
                  <ArrowUpRight className="size-4 text-muted-foreground transition-[translate,color] duration-(--duration-base) ease-(--ease-spring) group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 group-hover/card:text-foreground" />
                </CardAction>
              </CardHeader>
              <CardContent className="px-4">
                <Badge variant="outline" size="sm">
                  {article.tag}
                </Badge>
              </CardContent>
            </a>
          </Card>
        ))}
      </Demo>
    </div>
  );
}
