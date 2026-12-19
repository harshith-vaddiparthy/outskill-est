import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { Field, FormDialog, OptionSelect } from "@/components/crm/bits";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  CLIENT_STATUSES,
  DEAL_STAGES,
  INVOICE_STATUSES,
  PROJECT_STATUSES,
  todayISO,
} from "@/lib/crm";
import { ok, useCrmMutation } from "@/lib/crm-mutations";
import { clientOptionsQuery, invoiceCountQuery, projectsQuery } from "@/lib/crm-queries";

function useClientOptions() {
  const { data } = useQuery(clientOptionsQuery);
  return (data ?? []).map((client) => ({ value: client.id, label: client.name }));
}

function ClientField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const options = useClientOptions();
  return (
    <Field label="Client" htmlFor="form-client">
      <OptionSelect
        id="form-client"
        value={value}
        onChange={onChange}
        options={options}
        placeholder={options.length ? "Choose a client" : "Add a client first"}
      />
    </Field>
  );
}

export function ClientForm({
  client,
  onClose,
}: {
  client: Tables<"clients"> | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(client?.name ?? "");
  const [website, setWebsite] = useState(client?.website ?? "");
  const [industry, setIndustry] = useState(client?.industry ?? "");
  const [notes, setNotes] = useState(client?.notes ?? "");
  const [status, setStatus] = useState(client?.status ?? "active");
  const save = useCrmMutation(
    async () => {
      const payload = {
        name: name.trim(),
        website: website.trim(),
        industry: industry.trim(),
        notes,
        status,
      };
      await ok(
        client
          ? supabase.from("clients").update(payload).eq("id", client.id)
          : supabase.from("clients").insert(payload),
      );
    },
    client ? "Client updated" : "Client added",
    onClose,
  );
  return (
    <FormDialog
      title={client ? "Edit client" : "New client"}
      description="The company you work with."
      submitLabel={client ? "Save changes" : "Add client"}
      pending={save.isPending}
      onSubmit={() => save.mutate()}
      onClose={onClose}
    >
      <Field label="Company name" htmlFor="client-name">
        <Input
          id="client-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Industry" htmlFor="client-industry">
          <Input
            id="client-industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            maxLength={80}
          />
        </Field>
        <Field label="Status" htmlFor="client-status">
          <OptionSelect
            id="client-status"
            value={status}
            onChange={setStatus}
            options={CLIENT_STATUSES}
            placeholder="Status"
          />
        </Field>
      </div>
      <Field label="Website" htmlFor="client-website">
        <Input
          id="client-website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          maxLength={200}
        />
      </Field>
      <Field label="Notes" htmlFor="client-notes">
        <Textarea
          id="client-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          maxLength={2000}
        />
      </Field>
    </FormDialog>
  );
}

export function ContactForm({
  clientId,
  contact,
  onClose,
}: {
  clientId: string;
  contact: Tables<"contacts"> | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(contact?.name ?? "");
  const [role, setRole] = useState(contact?.role ?? "");
  const [email, setEmail] = useState(contact?.email ?? "");
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const save = useCrmMutation(
    async () => {
      const payload = {
        name: name.trim(),
        role: role.trim(),
        email: email.trim(),
        phone: phone.trim(),
      };
      await ok(
        contact
          ? supabase.from("contacts").update(payload).eq("id", contact.id)
          : supabase.from("contacts").insert({ ...payload, client_id: clientId }),
      );
    },
    contact ? "Contact updated" : "Contact added",
    onClose,
  );
  return (
    <FormDialog
      title={contact ? "Edit contact" : "New contact"}
      description="A person at this client."
      submitLabel={contact ? "Save changes" : "Add contact"}
      pending={save.isPending}
      onSubmit={() => save.mutate()}
      onClose={onClose}
    >
      <Field label="Name" htmlFor="contact-name">
        <Input
          id="contact-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
        />
      </Field>
      <Field label="Role" htmlFor="contact-role">
        <Input
          id="contact-role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          maxLength={80}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" htmlFor="contact-email">
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={200}
          />
        </Field>
        <Field label="Phone" htmlFor="contact-phone">
          <Input
            id="contact-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={40}
          />
        </Field>
      </div>
    </FormDialog>
  );
}

function toAmount(text: string): number {
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function requireClient(clientId: string) {
  if (!clientId) throw new Error("Choose a client first.");
}

export function DealForm({
  deal,
  defaultClientId,
  onClose,
}: {
  deal: Tables<"deals"> | null;
  defaultClientId: string;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(deal?.title ?? "");
  const [clientId, setClientId] = useState(deal?.client_id ?? defaultClientId);
  const [value, setValue] = useState(deal ? String(deal.value) : "");
  const [stage, setStage] = useState(deal?.stage ?? "new");
  const [closeDate, setCloseDate] = useState(deal?.expected_close_date ?? "");
  const save = useCrmMutation(
    async () => {
      requireClient(clientId);
      const payload = {
        title: title.trim(),
        client_id: clientId,
        value: toAmount(value),
        stage,
        expected_close_date: closeDate || null,
      };
      await ok(
        deal
          ? supabase.from("deals").update(payload).eq("id", deal.id)
          : supabase.from("deals").insert(payload),
      );
    },
    deal ? "Deal updated" : "Deal added",
    onClose,
  );
  return (
    <FormDialog
      title={deal ? "Edit deal" : "New deal"}
      description="A possible piece of work you are chasing."
      submitLabel={deal ? "Save changes" : "Add deal"}
      pending={save.isPending}
      onSubmit={() => save.mutate()}
      onClose={onClose}
    >
      <Field label="Title" htmlFor="deal-title">
        <Input
          id="deal-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={120}
        />
      </Field>
      <ClientField value={clientId} onChange={setClientId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Expected value" htmlFor="deal-value">
          <Input
            id="deal-value"
            type="number"
            min="0"
            step="0.01"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </Field>
        <Field label="Stage" htmlFor="deal-stage">
          <OptionSelect
            id="deal-stage"
            value={stage}
            onChange={setStage}
            options={DEAL_STAGES}
            placeholder="Stage"
          />
        </Field>
      </div>
      <Field label="Expected close date" htmlFor="deal-close">
        <Input
          id="deal-close"
          type="date"
          value={closeDate}
          onChange={(e) => setCloseDate(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}

export function ProjectForm({
  project,
  defaultClientId,
  onClose,
}: {
  project: Tables<"projects"> | null;
  defaultClientId: string;
  onClose: () => void;
}) {
  const [name, setName] = useState(project?.name ?? "");
  const [clientId, setClientId] = useState(project?.client_id ?? defaultClientId);
  const [status, setStatus] = useState(project?.status ?? "planned");
  const [startDate, setStartDate] = useState(project?.start_date ?? "");
  const [deadline, setDeadline] = useState(project?.deadline ?? "");
  const [budget, setBudget] = useState(project ? String(project.budget) : "");
  const save = useCrmMutation(
    async () => {
      requireClient(clientId);
      const payload = {
        name: name.trim(),
        client_id: clientId,
        status,
        start_date: startDate || null,
        deadline: deadline || null,
        budget: toAmount(budget),
      };
      await ok(
        project
          ? supabase.from("projects").update(payload).eq("id", project.id)
          : supabase.from("projects").insert(payload),
      );
    },
    project ? "Project updated" : "Project added",
    onClose,
  );
  return (
    <FormDialog
      title={project ? "Edit project" : "New project"}
      description="A piece of design work for a client."
      submitLabel={project ? "Save changes" : "Add project"}
      pending={save.isPending}
      onSubmit={() => save.mutate()}
      onClose={onClose}
    >
      <Field label="Project name" htmlFor="project-name">
        <Input
          id="project-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
        />
      </Field>
      <ClientField value={clientId} onChange={setClientId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status" htmlFor="project-status">
          <OptionSelect
            id="project-status"
            value={status}
            onChange={setStatus}
            options={PROJECT_STATUSES}
            placeholder="Status"
          />
        </Field>
        <Field label="Budget" htmlFor="project-budget">
          <Input
            id="project-budget"
            type="number"
            min="0"
            step="0.01"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </Field>
        <Field label="Start date" htmlFor="project-start">
          <Input
            id="project-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </Field>
        <Field label="Deadline" htmlFor="project-deadline">
          <Input
            id="project-deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </Field>
      </div>
    </FormDialog>
  );
}

const NO_PROJECT = "none";

export function InvoiceForm({
  invoice,
  defaultClientId,
  onClose,
}: {
  invoice: Tables<"invoices"> | null;
  defaultClientId: string;
  onClose: () => void;
}) {
  const count = useQuery({ ...invoiceCountQuery, enabled: invoice === null });
  const suggested =
    count.data === undefined ? "" : `INV-${String(count.data + 1).padStart(3, "0")}`;
  const [typedNumber, setTypedNumber] = useState<string | null>(invoice?.number ?? null);
  const number = typedNumber ?? suggested;
  const [clientId, setClientId] = useState(invoice?.client_id ?? defaultClientId);
  const [projectId, setProjectId] = useState(invoice?.project_id ?? NO_PROJECT);
  const [amount, setAmount] = useState(invoice ? String(invoice.amount) : "");
  const [issueDate, setIssueDate] = useState(invoice?.issue_date ?? todayISO);
  const [dueDate, setDueDate] = useState(invoice?.due_date ?? "");
  const [status, setStatus] = useState(invoice?.status ?? "draft");
  const projects = useQuery({ ...projectsQuery({ clientId }), enabled: clientId !== "" });
  const projectOptions = [
    { value: NO_PROJECT, label: "No project" },
    ...(projects.data ?? []).map((project) => ({ value: project.id, label: project.name })),
  ];
  const save = useCrmMutation(
    async () => {
      requireClient(clientId);
      if (!number.trim()) throw new Error("Give the invoice a number.");
      const payload = {
        number: number.trim(),
        client_id: clientId,
        project_id: projectId === NO_PROJECT ? null : projectId,
        amount: toAmount(amount),
        issue_date: issueDate,
        due_date: dueDate,
        status,
        paid_at: status === "paid" ? (invoice?.paid_at ?? todayISO()) : null,
      };
      await ok(
        invoice
          ? supabase.from("invoices").update(payload).eq("id", invoice.id)
          : supabase.from("invoices").insert(payload),
      );
    },
    invoice ? "Invoice updated" : "Invoice added",
    onClose,
  );
  return (
    <FormDialog
      title={invoice ? "Edit invoice" : "New invoice"}
      description="A record of what you billed. Nothing is sent to the client."
      submitLabel={invoice ? "Save changes" : "Add invoice"}
      pending={save.isPending}
      onSubmit={() => save.mutate()}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Invoice number" htmlFor="invoice-number">
          <Input
            id="invoice-number"
            value={number}
            onChange={(e) => setTypedNumber(e.target.value)}
            required
            maxLength={40}
          />
        </Field>
        <Field label="Amount" htmlFor="invoice-amount">
          <Input
            id="invoice-amount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </Field>
      </div>
      <ClientField
        value={clientId}
        onChange={(value) => {
          setClientId(value);
          setProjectId(NO_PROJECT);
        }}
      />
      <Field label="Project (optional)" htmlFor="invoice-project">
        <OptionSelect
          id="invoice-project"
          value={projectId}
          onChange={setProjectId}
          options={projectOptions}
          placeholder="No project"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Issue date" htmlFor="invoice-issue">
          <Input
            id="invoice-issue"
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            required
          />
        </Field>
        <Field label="Due date" htmlFor="invoice-due">
          <Input
            id="invoice-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
        </Field>
      </div>
      <Field label="Status" htmlFor="invoice-status">
        <OptionSelect
          id="invoice-status"
          value={status}
          onChange={setStatus}
          options={INVOICE_STATUSES}
          placeholder="Status"
        />
      </Field>
    </FormDialog>
  );
}
