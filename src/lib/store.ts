import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { LoanApplication, LoanStoreData, NotificationEmail } from "@/types/loan";
import { INITIAL_SEED_DATA } from "./seed-data";

const WORKSPACE_DATA_DIR = path.join(process.cwd(), "data");
const WORKSPACE_DATA_FILE = path.join(WORKSPACE_DATA_DIR, "applications.json");
const TMP_DATA_DIR = path.join(os.tmpdir(), "finflow-ai-data");
const TMP_DATA_FILE = path.join(TMP_DATA_DIR, "applications.json");

let activeDataFile = WORKSPACE_DATA_FILE;
let writeQueue: Promise<unknown> = Promise.resolve();

async function tryWriteFile(filePath: string, content: string): Promise<boolean> {
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content, "utf-8");
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      return false;
    }
    throw err;
  }
}

async function ensureStoreFile(): Promise<LoanStoreData> {
  for (const candidate of [activeDataFile, WORKSPACE_DATA_FILE, TMP_DATA_FILE]) {
    try {
      const raw = await fs.readFile(candidate, "utf-8");
      const parsed = JSON.parse(raw) as LoanStoreData;
      if (Array.isArray(parsed?.applications) && Array.isArray(parsed?.notifications)) {
        activeDataFile = candidate;
        return parsed;
      }
    } catch {
      // Try next candidate
    }
  }

  const serialized = JSON.stringify(INITIAL_SEED_DATA, null, 2);
  if (await tryWriteFile(WORKSPACE_DATA_FILE, serialized)) {
    activeDataFile = WORKSPACE_DATA_FILE;
  } else {
    await tryWriteFile(TMP_DATA_FILE, serialized);
    activeDataFile = TMP_DATA_FILE;
  }
  return INITIAL_SEED_DATA;
}

export async function readStore(): Promise<LoanStoreData> {
  return ensureStoreFile();
}

export async function writeStore(data: LoanStoreData): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    const serialized = JSON.stringify(data, null, 2);
    if (!(await tryWriteFile(activeDataFile, serialized))) {
      await fs.mkdir(TMP_DATA_DIR, { recursive: true });
      await fs.writeFile(TMP_DATA_FILE, serialized, "utf-8");
      activeDataFile = TMP_DATA_FILE;
    }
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
