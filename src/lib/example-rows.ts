import { addDays, format, parseISO, subMonths } from "date-fns";

/** [name, industry, website, status, notes] */
type ClientSeed = [string, string, string, "active" | "past", string];
/** [client, name, role, email, phone] */
type ContactSeed = [string, string, string, string, string];
/** [client, title, value, stage, days until expected close] */
type DealSeed = [string, string, number, string, number];
/** [client, name, status, start in days, deadline in days, budget] */
type ProjectSeed = [string, string, string, number, number, number];

const CLIENTS: ClientSeed[] = [
  ["Northwind Coffee Roasters", "Food & drink", "northwindcoffee.example", "active", "Rebrand ahead of their retail launch."],
  ["Lumen Architecture", "Architecture", "lumenarch.example", "active", "Prefers fortnightly check-ins."],
  ["Kite Health", "Healthcare", "kitehealth.example", "active", "Legal review adds a week to every sign-off."],
  ["Harbor & Vine Hotels", "Hospitality", "harborvine.example", "active", "Three properties, one brand system."],
  ["Atlas Cycles", "Retail", "atlascycles.example", "active", "Seasonal catalogue twice a year."],
  ["Meridian Bank", "Finance", "meridianbank.example", "active", "Largest account. Invoices go through procurement."],
  ["Juniper Skincare", "Beauty", "juniperskin.example", "active", "Founder signs off on all packaging."],
  ["Orbit Learning", "Education", "orbitlearning.example", "active", "Came through a referral from Lumen."],
  ["Saltwater Surf Co.", "Retail", "saltwatersurf.example", "active", ""],
  ["Pinecrest Brewing", "Food & drink", "pinecrestbrewing.example", "active", "New can release every quarter."],
  ["Tandem Robotics", "Technology", "tandemrobotics.example", "active", "Raising a funding round this year."],
  ["Common Thread Apparel", "Fashion", "commonthread.example", "active", "First project with us."],
  ["Osprey Ventures", "Finance", "ospreyventures.example", "active", ""],
  ["Fable Books", "Publishing", "fablebooks.example", "past", "Cover series finished last year."],
  ["Verde Market", "Grocery", "verdemarket.example", "past", "Signage rolled out to all four stores."],
  ["Bright Side Dental", "Healthcare", "brightsidedental.example", "past", ""],
];

const CONTACTS: ContactSeed[] = [
  ["Northwind Coffee Roasters", "Maya Lindqvist", "Marketing Director", "maya@northwindcoffee.example", "555 0114"],
  ["Northwind Coffee Roasters", "Jonas Field", "Retail Lead", "jonas@northwindcoffee.example", ""],
  ["Lumen Architecture", "Daniel Okafor", "Founding Partner", "daniel@lumenarch.example", "555 0142"],
  ["Lumen Architecture", "Priya Raman", "Studio Manager", "priya@lumenarch.example", ""],
  ["Kite Health", "Sofia Marchetti", "Head of Product", "sofia@kitehealth.example", "555 0177"],
  ["Kite Health", "Aaron Blake", "Compliance Lead", "aaron@kitehealth.example", "555 0178"],
  ["Harbor & Vine Hotels", "Tom Becker", "Brand Manager", "tom@harborvine.example", "555 0190"],
  ["Harbor & Vine Hotels", "Claire Dubois", "General Manager", "claire@harborvine.example", ""],
  ["Atlas Cycles", "Rosa Jimenez", "Head of E-commerce", "rosa@atlascycles.example", "555 0121"],
  ["Meridian Bank", "Hannah Whitfield", "VP Digital", "hannah@meridianbank.example", "555 0163"],
  ["Meridian Bank", "Victor Lang", "Procurement", "victor@meridianbank.example", "555 0164"],
  ["Meridian Bank", "Imani Carter", "Product Owner", "imani@meridianbank.example", ""],
  ["Juniper Skincare", "Leila Haddad", "Founder", "leila@juniperskin.example", "555 0135"],
  ["Orbit Learning", "Marcus Chen", "Chief Executive", "marcus@orbitlearning.example", "555 0109"],
  ["Orbit Learning", "Nina Petrova", "Design Lead", "nina@orbitlearning.example", ""],
  ["Saltwater Surf Co.", "Kai Morgan", "Owner", "kai@saltwatersurf.example", "555 0156"],
  ["Pinecrest Brewing", "Ben Hollis", "Head Brewer", "ben@pinecrestbrewing.example", "555 0182"],
  ["Pinecrest Brewing", "Greta Olsen", "Marketing Manager", "greta@pinecrestbrewing.example", ""],
  ["Tandem Robotics", "Ravi Shah", "Co-founder", "ravi@tandemrobotics.example", "555 0147"],
  ["Common Thread Apparel", "Amelia Stone", "Creative Director", "amelia@commonthread.example", "555 0128"],
  ["Osprey Ventures", "Henry Vance", "Partner", "henry@ospreyventures.example", "555 0199"],
  ["Fable Books", "Elena Novak", "Art Editor", "elena@fablebooks.example", ""],
  ["Verde Market", "Luis Ortega", "Operations Manager", "luis@verdemarket.example", "555 0131"],
  ["Bright Side Dental", "Dr. Karen Wu", "Practice Owner", "karen@brightsidedental.example", "555 0170"],
];

const DEALS: DealSeed[] = [
  ["Kite Health", "Patient app redesign", 28000, "proposal", 12],
  ["Atlas Cycles", "E-commerce redesign", 34000, "proposal", 18],
  ["Orbit Learning", "Course platform UI", 41000, "proposal", 28],
  ["Osprey Ventures", "Fund identity", 19000, "proposal", 7],
  ["Harbor & Vine Hotels", "Seasonal campaign", 9500, "contacted", 25],
  ["Meridian Bank", "Annual report design", 22000, "contacted", 21],
  ["Saltwater Surf Co.", "Summer lookbook", 7500, "contacted", 15],
  ["Common Thread Apparel", "Brand guidelines", 13500, "contacted", 10],
  ["Lumen Architecture", "Monograph book design", 14000, "new", 40],
  ["Northwind Coffee Roasters", "Cafe signage system", 6000, "new", 30],
  ["Juniper Skincare", "Product launch campaign", 16500, "new", 35],
  ["Tandem Robotics", "Product site", 26000, "new", 45],
  ["Northwind Coffee Roasters", "Packaging refresh", 18500, "won", -20],
  ["Pinecrest Brewing", "Can label series", 11000, "won", -12],
  ["Tandem Robotics", "Investor deck", 5500, "won", -30],
  ["Juniper Skincare", "Packaging system", 24000, "won", -55],
  ["Fable Books", "Website rebuild", 12000, "lost", -45],
  ["Verde Market", "Loyalty app concept", 15000, "lost", -70],
  ["Meridian Bank", "Branch wayfinding", 8500, "lost", -25],
  ["Bright Side Dental", "Clinic rebrand", 9000, "lost", -90],
];

const PROJECTS: ProjectSeed[] = [
  ["Northwind Coffee Roasters", "Packaging refresh", "in_progress", -18, 9, 18500],
  ["Harbor & Vine Hotels", "Website redesign", "in_progress", -35, 38, 31000],
  ["Atlas Cycles", "Spring catalogue", "in_progress", -25, 20, 12500],
  ["Meridian Bank", "Mobile banking UI", "in_progress", -95, 45, 46000],
  ["Pinecrest Brewing", "Can label series", "in_progress", -10, 32, 11000],
  ["Lumen Architecture", "Brand identity", "in_review", -130, 4, 22000],
  ["Juniper Skincare", "Packaging system", "in_review", -75, 6, 24000],
  ["Osprey Ventures", "Pitch materials", "in_review", -28, 2, 7000],
  ["Kite Health", "Design system audit", "planned", 14, 60, 8000],
  ["Common Thread Apparel", "Autumn lookbook", "planned", 7, 50, 9500],
  ["Harbor & Vine Hotels", "Menu and collateral", "planned", 21, 70, 8500],
  ["Tandem Robotics", "Investor deck", "done", -70, -22, 5500],
  ["Orbit Learning", "Brand refresh", "done", -190, -100, 17000],
  ["Saltwater Surf Co.", "Store graphics", "done", -150, -85, 6500],
  ["Fable Books", "Cover series", "done", -230, -150, 9000],
  ["Verde Market", "In-store signage", "done", -200, -130, 10500],
  ["Bright Side Dental", "Patient welcome kit", "done", -185, -150, 4500],
];

export type ExampleInvoice = {
  number: string;
  client: string;
  project: string | null;
  amount: number;
  issue_date: string;
  due_date: string;
  status: "draft" | "sent" | "paid";
  paid_at: string | null;
};

function paid(
  client: string,
  project: string | null,
  amount: number,
  issue_date: string,
  due_date: string,
  paid_at: string,
): Omit<ExampleInvoice, "number"> {
  return { client, project, amount, issue_date, due_date, status: "paid", paid_at };
}

/** The made-up studio records, with dates placed around the given day (YYYY-MM-DD). */
export function buildExampleRows(today: string) {
  const base = parseISO(today);
  const day = (offset: number) => format(addDays(base, offset), "yyyy-MM-dd");
  const month = (back: number, dayOfMonth: number) =>
    format(addDays(subMonths(base, back), dayOfMonth - base.getDate()), "yyyy-MM-dd");

  const open = (
    status: "draft" | "sent",
    client: string,
    project: string | null,
    amount: number,
    issueIn: number,
    dueIn: number,
  ) => ({
    client,
    project,
    amount,
    issue_date: day(issueIn),
    due_date: day(dueIn),
    status,
    paid_at: null,
  });

  const invoices: ExampleInvoice[] = [
    paid("Fable Books", "Cover series", 9000, month(5, 6), month(5, 20), month(5, 18)),
    paid("Verde Market", "In-store signage", 5250, month(5, 10), month(5, 24), month(5, 23)),
    paid("Bright Side Dental", "Patient welcome kit", 4500, month(5, 14), month(5, 28), month(5, 27)),
    paid("Orbit Learning", "Brand refresh", 8500, month(5, 20), month(4, 3), month(4, 2)),
    paid("Lumen Architecture", "Brand identity", 7000, month(4, 3), month(4, 17), month(4, 15)),
    paid("Verde Market", "In-store signage", 5250, month(4, 8), month(4, 22), month(4, 21)),
    paid("Saltwater Surf Co.", "Store graphics", 3250, month(4, 12), month(4, 26), month(4, 25)),
    paid("Orbit Learning", "Brand refresh", 8500, month(4, 22), month(3, 5), month(3, 4)),
    paid("Harbor & Vine Hotels", "Website redesign", 10000, month(3, 8), month(3, 22), month(3, 24)),
    paid("Saltwater Surf Co.", "Store graphics", 3250, month(3, 11), month(3, 25), month(3, 22)),
    paid("Meridian Bank", "Mobile banking UI", 11500, month(3, 14), month(3, 28), month(3, 27)),
    paid("Lumen Architecture", "Brand identity", 7500, month(2, 5), month(2, 19), month(2, 19)),
    paid("Juniper Skincare", "Packaging system", 8000, month(2, 9), month(2, 23), month(2, 20)),
    paid("Meridian Bank", "Mobile banking UI", 11500, month(2, 13), month(2, 27), month(2, 26)),
    paid("Tandem Robotics", "Investor deck", 2750, month(2, 21), month(1, 5), month(1, 3)),
    paid("Northwind Coffee Roasters", "Packaging refresh", 9250, month(1, 4), month(1, 18), month(1, 16)),
    paid("Juniper Skincare", "Packaging system", 8000, month(1, 7), month(1, 21), month(1, 20)),
    paid("Harbor & Vine Hotels", "Website redesign", 10500, month(1, 10), month(1, 24), month(1, 25)),
    paid("Atlas Cycles", "Spring catalogue", 6250, month(1, 13), month(1, 27), month(1, 26)),
    paid("Tandem Robotics", "Investor deck", 2750, day(-34), day(-20), day(-18)),
    open("sent", "Meridian Bank", "Mobile banking UI", 11500, -33, -19),
    open("sent", "Harbor & Vine Hotels", "Website redesign", 10500, -30, -9),
    paid("Osprey Ventures", "Pitch materials", 3500, day(-24), day(-10), day(-8)),
    open("sent", "Atlas Cycles", "Spring catalogue", 6250, -22, -8),
    paid("Kite Health", null, 4000, day(-15), day(-1), day(-5)),
    paid("Juniper Skincare", "Packaging system", 8000, day(-12), day(2), day(-2)),
    paid("Pinecrest Brewing", "Can label series", 5500, day(-9), day(5), day(-3)),
    open("sent", "Lumen Architecture", "Brand identity", 7500, -6, 8),
    open("sent", "Osprey Ventures", "Pitch materials", 3500, -4, 10),
    open("sent", "Common Thread Apparel", null, 2000, -2, 12),
    open("draft", "Pinecrest Brewing", "Can label series", 5500, -1, 13),
    open("draft", "Northwind Coffee Roasters", "Packaging refresh", 9250, 0, 14),
  ]
    .toSorted((a, b) => a.issue_date.localeCompare(b.issue_date))
    .map((invoice, index) => ({
      ...invoice,
      number: `INV-${String(index + 1).padStart(3, "0")}`,
    }));

  return {
    clients: CLIENTS.map(([name, industry, website, status, notes]) => ({
      name,
      industry,
      website,
      status,
      notes,
    })),
    contacts: CONTACTS.map(([client, name, role, email, phone]) => ({
      client,
      name,
      role,
      email,
      phone,
    })),
    deals: DEALS.map(([client, title, value, stage, closeIn]) => ({
      client,
      title,
      value,
      stage,
      expected_close_date: day(closeIn),
    })),
    projects: PROJECTS.map(([client, name, status, startIn, deadlineIn, budget]) => ({
      client,
      name,
      status,
      start_date: day(startIn),
      deadline: day(deadlineIn),
      budget,
    })),
    invoices,
  };
}
