
import { openDB, DBSchema } from 'idb';

interface SoundFlipDB extends DBSchema {
  audio: {
    key: string;
    value: { id: string; data: string };
  };
}

const DB_NAME = 'soundflip-db';
const STORE_NAME = 'audio';

export const storageService = {
  async initDB() {
    return openDB<SoundFlipDB>(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      },
    });
  },

  async saveAudio(id: string, base64Data: string) {
    try {
      const db = await this.initDB();
      await db.put(STORE_NAME, { id, data: base64Data });
    } catch (e) {
      console.error("Failed to save audio to IDB", e);
    }
  },

  async getAudio(id: string): Promise<string | undefined> {
    try {
      const db = await this.initDB();
      const result = await db.get(STORE_NAME, id);
      return result?.data;
    } catch (e) {
      console.error("Failed to get audio from IDB", e);
      return undefined;
    }
  },

  async deleteAudio(id: string) {
    try {
      const db = await this.initDB();
      await db.delete(STORE_NAME, id);
    } catch (e) {
      console.error("Failed to delete audio from IDB", e);
    }
  }
};
