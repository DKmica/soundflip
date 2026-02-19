
import { Project, User } from '../types';

const REMOTE_STORAGE_KEY = 'soundflip_remote_db';
const MOCK_DELAY = 1200;

export class CloudService {
  
  // Mock Login
  async login(email: string): Promise<User> {
    await new Promise(r => setTimeout(r, MOCK_DELAY));
    return {
      id: 'u_' + Math.random().toString(36).substr(2, 9),
      name: email.split('@')[0] || 'SoundFlipper',
      email: email,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
      tier: 'free'
    };
  }

  // Simulate uploading a project to the cloud
  async uploadProject(project: Project): Promise<void> {
    await new Promise(r => setTimeout(r, 800)); // Simulate network latency
    
    // Get "Remote" DB
    const remoteData = localStorage.getItem(REMOTE_STORAGE_KEY);
    let remoteProjects: Project[] = remoteData ? JSON.parse(remoteData) : [];
    
    // Upsert
    const index = remoteProjects.findIndex(p => p.id === project.id);
    const cloudVersion = { ...project, isSynced: true };
    
    if (index >= 0) {
      remoteProjects[index] = cloudVersion;
    } else {
      remoteProjects.unshift(cloudVersion);
    }
    
    localStorage.setItem(REMOTE_STORAGE_KEY, JSON.stringify(remoteProjects));
  }

  // Simulate full sync: Fetch remote, merge with local
  async sync(localProjects: Project[]): Promise<Project[]> {
    await new Promise(r => setTimeout(r, MOCK_DELAY));

    const remoteData = localStorage.getItem(REMOTE_STORAGE_KEY);
    const remoteProjects: Project[] = remoteData ? JSON.parse(remoteData) : [];

    const mergedMap = new Map<string, Project>();

    // Add all local projects first
    localProjects.forEach(p => mergedMap.set(p.id, p));

    // Merge remote projects
    remoteProjects.forEach(remote => {
      const local = mergedMap.get(remote.id);
      if (!local) {
        // Project exists on cloud but not locally -> Add it (Synced)
        mergedMap.set(remote.id, { ...remote, isSynced: true });
      } else {
        // Project exists on both -> Conflict resolution by timestamp
        if (remote.updatedAt > local.updatedAt) {
          mergedMap.set(remote.id, { ...remote, isSynced: true });
        } else {
          // Local is newer, keep local but mark as needing sync (handled by caller usually, but let's assume sync makes them equal)
          // For simplicity in this mock, if local is newer, we keep local. 
          // Real sync would upload the local one back to server.
        }
      }
    });

    // Convert map back to array and sort by date
    return Array.from(mergedMap.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  // Mock restoring a session
  getUserSession(): User | null {
    const json = localStorage.getItem('soundflip_user_session');
    return json ? JSON.parse(json) : null;
  }

  saveUserSession(user: User | null) {
    if (user) {
      localStorage.setItem('soundflip_user_session', JSON.stringify(user));
    } else {
      localStorage.removeItem('soundflip_user_session');
    }
  }
}

export const cloudService = new CloudService();
