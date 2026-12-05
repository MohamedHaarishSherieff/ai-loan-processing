import { promises as fs } from "fs";
import path from "path";
import { LoanApplication, LoanStoreData, NotificationEmail } from "@/types/loan";
import { INITIAL_SEED_DATA } from "./seed-data";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "applications.json");

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureStoreFile(): Promise<LoanStoreData> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as LoanStoreData;
    if (Array.isArray(parsed?.applications) && Array.isArray(parsed?.notifications)) {
      return parsed;
    }
  } catch {
    // File missing or invalid -> write seed data
  }

  await fs.writeFile(DATA_FILE, JSON.stringify(INITIAL_SEED_DATA, null, 2), "utf-8");
  return INITIAL_SEED_DATA;
}

export async function readStore(): Promise<LoanStoreData> {
  return ensureStoreFile();
}

export async function writeStore(data: LoanStoreData): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  });
  await writeQueue;
}

export async function getApplicationById(id: string): Promise<LoanApplication | undefined> {
  const store = await readStore();
  return store.applications.find((a) => a.id === id);
}

export async function upsertApplication(app: LoanApplication): Promise<LoanApplication> {
  const store = await readStore();
  const idx = store.applications.findIndex((a) => a.id === app.id);
  if (idx >= 0) {
    store.applications[idx] = app;
  } else {
    store.applications.unshift(app);
  }

  if (app.notification) {
    const nIdx = store.notifications.findIndex((n) => n.id === app.notification!.id);
    if (nIdx >= 0) {
      store.notifications[nIdx] = app.notification;
    } else {
      store.notifications.unshift(app.notification);
    }
  }

  await writeStore(store);
  return app;
}

export async function resetStoreToSeed(): Promise<LoanStoreData> {
  await writeStore(INITIAL_SEED_DATA);
  return INITIAL_SEED_DATA;
}

export async function listNotifications(): Promise<NotificationEmail[]> {
  const store = await readStore();
  return store.notifications;
}
