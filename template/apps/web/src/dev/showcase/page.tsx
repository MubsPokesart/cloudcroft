import { sleep } from "@croft/core/timers";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  ConfirmDialog,
  CopyButton,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  EmptyState,
  Field,
  Form,
  Input,
  Link,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  Skeleton,
  SubmitButton,
  Switch,
  Textarea,
  Tooltip,
  toast,
} from "@croft/ui";
import { useState, type ReactNode } from "react";
import { z } from "zod/mini";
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
        <Field name="plan" label={label("Plan")}>
          <Select options={PLAN_OPTIONS} defaultValue="pro" />
        </Field>
        <Field name="empty-plan" label="Empty select" error="Choose a plan.">
          <Select options={PLAN_OPTIONS} />
        </Field>
      </div>
    </Section>
  );
}

const memberSchema = z.object({
  email: z.email("Enter an email address."),
  about: z.string(),
  terms: z.literal(true, "Accept the terms to continue."),
  updates: z.boolean(),
});

const failAfterDelay = async (): Promise<void> => {
  await sleep(1500);
  throw new Error("Showcase failure");
};

function FormSection({ label }: { readonly label: Label }) {
  return (
    <Section title="Form">
      <Form schema={memberSchema} onSubmit={failAfterDelay} className="w-80">
        <Field name="email" label={label("Email")} hint={label("We never share it.")}>
          <Input />
        </Field>
        <Field name="about" label="About you">
          <Textarea />
        </Field>
        <Checkbox name="terms">{label("I accept the terms")}</Checkbox>
        <Switch name="updates">{label("Send me updates")}</Switch>
        <SubmitButton>Submit (waits, then fails)</SubmitButton>
      </Form>
      <div className="flex w-80 flex-col gap-4">
        <Field name="slug" label="Outside a form" error={label("That name is taken.")}>
          <Input defaultValue="croft" />
        </Field>
        <Checkbox defaultChecked>Checked</Checkbox>
        <Checkbox disabled>Disabled</Checkbox>
        <Checkbox disabled defaultChecked>
          Disabled and checked
        </Checkbox>
        <Switch defaultChecked>On</Switch>
        <Switch disabled>Disabled</Switch>
        <Switch disabled defaultChecked>
          Disabled and on
        </Switch>
      </div>
    </Section>
  );
}

function ActionsSection({ label }: { readonly label: Label }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <Section title="Actions">
      <Menu>
        <MenuTrigger>Open menu</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={() => toast({ title: "Renamed" })}>{label("Rename")}</MenuItem>
          <MenuItem disabled onClick={() => undefined}>
            Move (disabled)
          </MenuItem>
          <MenuItem tone="danger" onClick={() => setConfirming(true)}>
            Delete (waits, then fails)
          </MenuItem>
        </MenuContent>
      </Menu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={(open) => setConfirming(open)}
        title={label("Delete project?")}
        description={label("This cannot be undone.")}
        confirmLabel="Delete project"
        onConfirm={failAfterDelay}
      />
      <CopyButton value="https://example.com">{label("Copy link")}</CopyButton>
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
      <FormSection label={label} />
      <ActionsSection label={label} />
      <OverlaysSection label={label} />
      <ToastsSection label={label} />
      <ContentSection label={label} worstCase={worstCase} />
    </div>
  );
}
