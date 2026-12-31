import { Choices } from "./ui";

/** Building web pages has two halves: how a page looks, and what it does. This leads from one to the other. */
export const WebChoices = ({ on, student }: { on: "design" | "javascript"; /** A teacher who looks at what students see stays there. */ student?: boolean }) => <Choices label="Web development" items={([["design", "HTML and CSS"], ["javascript", "JavaScript"]] as const).map(([k, label]) => ({ href: `/${k}${student ? "?as=student" : ""}`, on: on === k, label }))} />;
