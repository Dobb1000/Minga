import { Avatar } from "./avatar";
import { IconUser } from "./icons";

/** Kleines Profilbild + Name – oder neutrales Icon bei anonymen Momenten */
export function AuthorAvatar({ name, avatar, size = 28 }: { name: string | null; avatar: string | null; size?: number }) {
  if (!name) {
    return (
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center rounded-full bg-[#E7EAEF] text-[#8A93A0]"
        style={{ width: size, height: size }}
      >
        <IconUser size={Math.round(size * 0.55)} />
      </span>
    );
  }
  return <Avatar name={name} path={avatar} size={size} border={0} />;
}
