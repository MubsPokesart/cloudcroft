import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  EmptyState,
  Input,
  Link,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  Skeleton,
  Textarea,
  Tooltip,
  toast,
} from "@croft/ui";
import { useState, type ReactNode } from "react";
import { useTheme } from "../../shared/theme.ts";

const LONG_TEXT =
  "Supercalifragilisticexpialidocious-internationalization-configuration-name that refuses to wrap politely across a narrow viewport";

const BUTTON_VARIANTS = ["primary", "secondary", "ghost", "danger"] as const;
const BUTTON_SIZES = ["sm", "md", "lg"] as const;

const PLAN_OPTIONS = [
  { label: "Hobby", value: "hobby" },
  { label: "Pro", value: "pro" },
  { label: "Enterprise (contact sales)", value: "enterprise", disabled: true },
] as const;

function Section({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section aria-labelledby={`showcase-${title}`} className="flex flex-col gap-4">
      <h2 id={`showcase-${title}`} className="text-lg font-semibold">
        {title}
      </h2>
      <div className="flex flex-wrap items-start gap-4">{children}</div>
    </section>
  );
}

type Label = (text: string) => string;

function ButtonsSection({ label }: { readonly label: Label }) {
  return (
    <Section title="Buttons">
      {BUTTON_VARIANTS.map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-2">
          {BUTTON_SIZES.map((size) => (
            <Button key={size} variant={variant} size={size}>
              {label(`${variant} ${size}`)}
            </Button>
          ))}
          <Button variant={variant} disabled>
            Disabled
          </Button>
        </div>
      ))}
    </Section>
  );
}

function FieldsSection({ label }: { readonly label: Label }) {
  return (
    <Section title="Fields">
      <div className="flex w-72 flex-col gap-3">
        <Input aria-label="Default input" placeholder={label("Placeholder")} />
        <Input aria-label="Filled input" defaultValue={label("Filled value")} />
        <Input aria-label="Invalid input" aria-invalid defaultValue="not-an-email" />
        <Input aria-label="Disabled input" disabled defaultValue="Disabled" />
      </div>
      <div className="flex w-72 flex-col gap-3">
        <Textarea aria-label="Notes" placeholder={label("Write a note…")} />
        <Select label={label("Plan")} options={PLAN_OPTIONS} defaultValue="pro" />
        <Select label="Empty select" options={PLAN_OPTIONS} />
      </div>
    </Section>
  );
}

function OverlaysSection({ label }: { readonly label: Label }) {
  return (
    <Section title="Overlays">
      <Dialog>
        <DialogTrigger>Open dialog</DialogTrigger>
        <DialogContent
          title={label("Delete project?")}
          description={label("This permanently removes the project and its history.")}
        >
          <div className="flex justify-end gap-2">
            <DialogClose>Cancel</DialogClose>
            <DialogClose variant="danger">Delete</DialogClose>
          </div>
        </DialogContent>
      </Dialog>
      <Popover>
        <PopoverTrigger>Open popover</PopoverTrigger>
        <PopoverContent title="Popover">{label("Anchored to its trigger.")}</PopoverContent>
      </Popover>
      <div className="flex gap-1">
        {["Bold", "Italic", "Underline"].map((name) => (
          <Tooltip key={name} content={label(name)}>
            <Button variant="ghost" size="sm">
              {name}
            </Button>
          </Tooltip>
        ))}
      </div>
    </Section>
  );
}

function ToastsSection({ label }: { readonly label: Label }) {
  return (
    <Section title="Toasts">
      <Button variant="secondary" onClick={() => toast({ title: label("Saved") })}>
        Default toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({ title: "Published", description: label("Live now."), type: "success" })
        }
      >
        Success toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({ title: "Upload failed", description: label("Retry."), type: "error" })
        }
      >
        Error toast
      </Button>
    </Section>
  );
}

function ContentSection({
  label,
  worstCase,
}: {
  readonly label: Label;
  readonly worstCase: boolean;
}) {
  return (
    <Section title="Content">
      <Card className="w-80">
        <CardHeader>
          <CardTitle>{label("Card title")}</CardTitle>
          <CardDescription>{label("Supporting description text.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="metric text-3xl font-semibold">{worstCase ? "1,234,567.89" : "42"}</p>
        </CardContent>
        <CardFooter>
          <Link href="/showcase">{label("Inline link")}</Link>
        </CardFooter>
      </Card>
      <Card className="w-80">
        <CardHeader>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-9 w-24" />
        </CardContent>
      </Card>
      <EmptyState
        className="w-80"
        title={label("No projects yet")}
        description={label("Create your first project to see it here.")}
        action={<Button size="sm">New project</Button>}
      />
    </Section>
  );
}

export function ShowcasePage() {
  const [theme, toggleTheme] = useTheme();
  const [worstCase, setWorstCase] = useState(false);
  const label: Label = (text) => (worstCase ? `${text} ${LONG_TEXT}` : text);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Showcase</h1>
          <p className="text-sm text-content-secondary">
            Every @croft/ui primitive in every state. Dev-only.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" aria-pressed={theme === "dark"} onClick={toggleTheme}>
            Dark mode: {theme === "dark" ? "on" : "off"}
          </Button>
          <Button
            variant="secondary"
            aria-pressed={worstCase}
            onClick={() => setWorstCase((current) => !current)}
          >
            Worst case: {worstCase ? "on" : "off"}
          </Button>
        </div>
      </header>
      <ButtonsSection label={label} />
      <FieldsSection label={label} />
      <OverlaysSection label={label} />
      <ToastsSection label={label} />
      <ContentSection label={label} worstCase={worstCase} />
    </div>
  );
}
