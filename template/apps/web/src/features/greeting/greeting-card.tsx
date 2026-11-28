import { useDebouncedValue } from "@croft/core/timers";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
  toast,
} from "@croft/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useApiQuery } from "../../api/query.ts";
import { greetingApi, type GreetingApi } from "./api.ts";

const DEFAULT_NAME = "world";
const DEBOUNCE_MS = 250;

export interface GreetingCardProps {
  readonly api?: GreetingApi;
}

export function GreetingCard({ api = greetingApi }: GreetingCardProps) {
  const [name, setName] = useState(DEFAULT_NAME);
  const debouncedName = useDebouncedValue(name.trim(), DEBOUNCE_MS);
  const lookupName = debouncedName === "" ? DEFAULT_NAME : debouncedName;
  const queryClient = useQueryClient();

  const greeting = useApiQuery({
    queryKey: ["greeting", lookupName],
    queryFn: (signal) => api.get(lookupName, signal),
  });

  const save = useMutation({
    mutationFn: (value: string) => api.create(value),
    onSuccess: (saved) => {
      queryClient.setQueryData(["greeting", saved.name], saved);
      toast({ title: "Greeting saved", description: saved.message, type: "success" });
    },
    onError: () => {
      toast({ title: "Could not save greeting", description: "Try again.", type: "error" });
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    save.mutate(name.trim());
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Say hello</CardTitle>
        <CardDescription>
          Type a name. The API answers through the typed RPC bridge.
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="flex flex-col gap-4">
          <Input
            aria-label="Name"
            name="name"
            value={name}
            maxLength={64}
            onValueChange={(value) => setName(value)}
          />
          <output aria-live="polite" className="min-h-7 text-lg font-semibold text-balance">
            {greeting.isPending ? <Skeleton className="h-7 w-48" /> : null}
            {greeting.isError ? (
              <span className="text-content-danger">The API is unreachable.</span>
            ) : null}
            {greeting.data?.message}
          </output>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={name.trim() === "" || save.isPending}>
            Save greeting
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
