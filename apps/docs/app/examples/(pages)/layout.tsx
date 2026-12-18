import { ExampleFrame } from "../_components/example-frame";

export default function ExampleLayout({ children }: { children: React.ReactNode }) {
  return <ExampleFrame>{children}</ExampleFrame>;
}
