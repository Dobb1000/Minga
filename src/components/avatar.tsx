import { avatarUrl, initials } from "@/lib/utils";
import { IconUser } from "./icons";

/**
 * Runder Avatar wie im Design: weißer Rand + Ring.
 * Eingeloggt gelb mit Bild/Initialen, ausgeloggt weiß mit Personen-Icon.
 */
export function Avatar({
  name,
  path,
  size = 44,
  loggedIn = true,
  border = 2,
}: {
  name?: string | null;
  path?: string | null;
  size?: number;
  loggedIn?: boolean;
  border?: number;
}) {
  const url = loggedIn ? avatarUrl(path) : null;
  return (
    <span
      className="font-display flex shrink-0 items-center justify-center overflow-hidden rounded-full font-extrabold text-[#15161A]"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.35),
        background: loggedIn ? "#FFC81E" : "var(--minga-card)",
        border: `${border}px solid var(--minga-card)`,
        boxShadow: border ? `0 0 0 2px ${loggedIn ? "#FFC81E" : "var(--minga-line)"}` : undefined,
      }}
    >
      {!loggedIn ? (
        <IconUser size={Math.round(size * 0.5)} />
      ) : url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
