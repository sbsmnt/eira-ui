import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@eira/ui/components/avatar";
import { Demo } from "~/app/_components/demo";

const team = [
  "Ada Lovelace",
  "Grace Hopper",
  "Alan Turing",
  "Katherine Johnson",
  "Margaret Hamilton",
  "Tim Berners-Lee",
  "Hedy Lamarr",
];

export function AvatarShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo title="Sizes" description="Pictures fade in once loaded. From xs to xl.">
        {(["xs", "sm", "md", "lg", "xl"] as const).map((size, index) => (
          <Avatar key={size} size={size}>
            <AvatarImage src={`/avatars/abstract-${(index % 4) + 1}.svg`} alt="" />
            <AvatarFallback name="Eira" />
          </Avatar>
        ))}
      </Demo>
      <Demo
        title="Initials"
        description="Without a picture, the fallback shows initials on a colour picked from the name, so each person keeps their colour everywhere."
      >
        {team.map((name) => (
          <Avatar key={name}>
            <AvatarFallback name={name} />
          </Avatar>
        ))}
      </Demo>
      <Demo title="Presence" description="Online pulses gently; the others stay still.">
        {(["online", "away", "busy", "offline"] as const).map((status, index) => (
          <Avatar key={status} size="lg" status={status}>
            <AvatarImage src={`/avatars/abstract-${index + 1}.svg`} alt="" />
          </Avatar>
        ))}
      </Demo>
      <Demo
        title="Group"
        description="Avatars overlap and spread apart with a spring on hover. Past max, the rest become a +N avatar."
      >
        <AvatarGroup max={5}>
          {team.map((name, index) => (
            <Avatar key={name}>
              {index % 2 === 0 && (
                <AvatarImage src={`/avatars/abstract-${(index % 4) + 1}.svg`} alt="" />
              )}
              <AvatarFallback name={name} />
            </Avatar>
          ))}
        </AvatarGroup>
        <AvatarGroup size="sm">
          {team.slice(0, 3).map((name) => (
            <Avatar key={name}>
              <AvatarFallback name={name} />
            </Avatar>
          ))}
        </AvatarGroup>
      </Demo>
    </div>
  );
}
