import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { Field, OptionSelect, Page, PageHeader } from "@/components/crm/bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { CURRENCIES, todayISO } from "@/lib/crm";
import { ok, useCrmMutation } from "@/lib/crm-mutations";
import { profileQuery } from "@/lib/crm-queries";
import { addExampleData, clearExampleData } from "@/lib/example-data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("Settings", "Your studio name, currency and example data."),
  component: SettingsPage,
});

const CURRENCY_OPTIONS = CURRENCIES.map((code) => ({ value: code, label: code }));

function SettingsPage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const [studioName, setStudioName] = useState(profile.studioName);
  const [currency, setCurrency] = useState(profile.currency);
  const save = useCrmMutation(async () => {
    await ok(
      supabase.from("profiles").upsert({
        id: profile.userId,
        studio_name: studioName.trim() || "My Studio",
        currency,
        updated_at: new Date().toISOString(),
      }),
    );
  }, "Settings saved");
  const addExamples = useCrmMutation(() => addExampleData(todayISO()), "Example data added");
  const clearExamples = useCrmMutation(clearExampleData, "Example data cleared");

  return (
    <Page>
      <PageHeader title="Settings" description="Your studio details." />
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Studio</CardTitle>
          <CardDescription>Shown in the sidebar and used for every amount.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate();
            }}
          >
            <Field label="Studio name" htmlFor="settings-studio">
              <Input
                id="settings-studio"
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                required
                maxLength={80}
              />
            </Field>
            <Field label="Currency" htmlFor="settings-currency">
              <OptionSelect
                id="settings-currency"
                value={currency}
                onChange={setCurrency}
                options={CURRENCY_OPTIONS}
                placeholder="Currency"
              />
            </Field>
            <div>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save settings"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Example data</CardTitle>
          <CardDescription>
            Fill your workspace with made-up clients, deals, projects and invoices for a demo.
            Clearing removes only the examples, never your own records.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={addExamples.isPending}
            onClick={() => addExamples.mutate()}
          >
            {addExamples.isPending ? "Adding…" : "Fill with example data"}
          </Button>
          <Button
            variant="outline"
            disabled={clearExamples.isPending}
            onClick={() => clearExamples.mutate()}
          >
            {clearExamples.isPending ? "Clearing…" : "Clear example data"}
          </Button>
        </CardContent>
      </Card>
    </Page>
  );
}
