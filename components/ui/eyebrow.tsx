import type { ReactNode } from "react";

type EyebrowProps = {
  children: ReactNode;
  tone?: "light" | "dark";
};

export function sentenceCaseLabel(value: string) {
  if (value !== value.toLocaleUpperCase()) return value;

  let sentence = value.toLocaleLowerCase();
  sentence = sentence.replace(/^(\p{L})/u, (letter) =>
    letter.toLocaleUpperCase(),
  );

  for (const [lowercase, properCase] of [
    ["jastrzębie-zdrój", "Jastrzębie-Zdrój"],
    ["polska", "Polska"],
    ["poland", "Poland"],
    ["śląsk", "Śląsk"],
    ["silesia", "Silesia"],
  ]) {
    sentence = sentence.split(lowercase).join(properCase);
  }

  return sentence;
}

export default function Eyebrow({ children, tone = "light" }: EyebrowProps) {
  const label =
    typeof children === "string" ? sentenceCaseLabel(children) : children;

  return (
    <p
      className={`mb-0 flex items-center gap-3 text-[12px] font-normal tracking-[0.22em] ${
        tone === "dark" ? "text-stone" : "text-stone-light"
      }`}
    >
      <span className="inline-block h-px w-6 bg-gold" />
      {label}
    </p>
  );
}
