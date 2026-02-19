
import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { AppRoute, Project, Slice, User } from './types';
import SplashScreen from './screens/SplashScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import HomeScreen from './screens/HomeScreen';
import RecordingScreen from './screens/RecordingScreen';
import SliceEditorScreen from './screens/SliceEditorScreen';
import PadPerformanceScreen from './screens/PadPerformanceScreen';
import LibraryScreen from './screens/LibraryScreen';
import PacksScreen from './screens/PacksScreen';
import ProfileScreen from './screens/ProfileScreen';
import { cloudService } from './services/CloudService';
import { storageService } from './services/StorageService';

const App: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Load User Session & Local Projects
  useEffect(() => {
    // Local Projects Metadata
    const saved = localStorage.getItem('soundflip_projects');
    if (saved) {
      try {
        setProjects(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load projects", e);
      }
    }

    // User Session
    const session = cloudService.getUserSession();
    if (session) {
      setUser(session);
      handleSync(session);
    }
  }, []);

  const handleSync = async (currentUser: User) => {
    if (!currentUser) return;
    setIsSyncing(true);
    try {
      const saved = localStorage.getItem('soundflip_projects');
      const currentLocal = saved ? JSON.parse(saved) : [];
      
      const merged = await cloudService.sync(currentLocal);
      setProjects(merged);
      localStorage.setItem('soundflip_projects', JSON.stringify(merged));
    } catch (e) {
      console.error("Sync failed", e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogin = async (email: string) => {
    setIsSyncing(true);
    try {
      const loggedInUser = await cloudService.login(email);
      setUser(loggedInUser);
      cloudService.saveUserSession(loggedInUser);
      await handleSync(loggedInUser);
    } catch (e) {
      alert("Login failed");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    cloudService.saveUserSession(null);
  };

  const saveProject = async (project: Project) => {
    // 1. Save heavy audio data to IndexedDB
    if (project.wavDataUrl) {
        await storageService.saveAudio(project.id, project.wavDataUrl);
    }

    // 2. Prepare lightweight metadata object for LocalStorage/State
    // We keep wavDataUrl in the state object for performance/playback, 
    // but strip it when saving to localStorage.
    
    // Optimistic Update (Local State)
    const optimisticProject = { ...project, isSynced: user ? false : false };
    
    // Check if we need to update existing or add new
    const exists = projects.find(p => p.id === project.id);
    let updatedList: Project[];
    
    if (exists) {
        updatedList = projects.map(p => p.id === project.id ? optimisticProject : p);
    } else {
        updatedList = [optimisticProject, ...projects];
    }
    
    setProjects(updatedList);

    // Persist Metadata to LS (strip audio)
    try {
        const metaList = updatedList.map(p => ({ ...p, wavDataUrl: '' }));
        localStorage.setItem('soundflip_projects', JSON.stringify(metaList));
    } catch (e) {
        console.error("Quota exceeded even with metadata only?", e);
    }

    // 3. Cloud Upload
    if (user) {
      try {
        await cloudService.uploadProject(project);
        
        // Mark as synced
        const syncedList = updatedList.map(p => 
          p.id === project.id ? { ...p, isSynced: true } : p
        );
        setProjects(syncedList);
        // Save synced state to LS
        const syncedMetaList = syncedList.map(p => ({ ...p, wavDataUrl: '' }));
        localStorage.setItem('soundflip_projects', JSON.stringify(syncedMetaList));
      } catch (e) {
        console.error("Cloud upload failed");
      }
    }
  };

  const openProject = async (project: Project) => {
    // If audio is missing in memory, try to load from IDB
    if (!project.wavDataUrl) {
        const audioData = await storageService.getAudio(project.id);
        if (audioData) {
            const fullProject = { ...project, wavDataUrl: audioData };
            // Update state cache
            setProjects(prev => prev.map(p => p.id === project.id ? fullProject : p));
            setCurrentProject(fullProject);
        } else {
            alert("Audio file not found for this project.");
            setCurrentProject(project); // Open anyway, maybe user can replace audio
        }
    } else {
        setCurrentProject(project);
    }
  };

  const deleteProject = async (id: string) => {
    const updated = projects.filter(p => p.id !== id);
    setProjects(updated);
    
    const metaList = updated.map(p => ({ ...p, wavDataUrl: '' }));
    localStorage.setItem('soundflip_projects', JSON.stringify(metaList));
    
    await storageService.deleteAudio(id);
  };

  return (
    <HashRouter>
      <div className="flex flex-col h-screen max-w-md mx-auto bg-black overflow-hidden relative shadow-2xl">
        <Routes>
          <Route path="/" element={<SplashScreen />} />
          <Route path="/onboarding" element={<OnboardingScreen />} />
          <Route path="/home" element={<HomeScreen projects={projects} onOpenProject={openProject} user={user} isSyncing={isSyncing} />} />
          <Route path="/recording" element={<RecordingScreen onProjectCreated={(p) => { setCurrentProject(p); saveProject(p); }} />} />
          <Route path="/slice-editor" element={
            currentProject ? 
            <SliceEditorScreen 
              project={currentProject} 
              onSave={(p) => { setCurrentProject(p); saveProject(p); }} 
            /> : <div>No project selected</div>
          } />
          <Route path="/pad-performance" element={
            currentProject ? 
            <PadPerformanceScreen 
              project={currentProject} 
              onSave={(p) => { setCurrentProject(p); saveProject(p); }} 
            /> : <div>No project selected</div>
          } />
          <Route path="/library" element={<LibraryScreen projects={projects} onOpenProject={openProject} onDeleteProject={deleteProject} />} />
          <Route path="/packs" element={<PacksScreen onProjectCreated={(p) => { setCurrentProject(p); saveProject(p); }} />} />
          <Route path="/profile" element={
            <ProfileScreen 
              user={user} 
              onLogin={handleLogin} 
              onLogout={handleLogout} 
              isSyncing={isSyncing}
            />
          } />
        </Routes>
        
        <BottomNav />
      </div>
    </HashRouter>
  );
};

const BottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const hiddenRoutes = ['/', '/onboarding', '/recording', '/slice-editor'];
  
  if (hiddenRoutes.includes(location.pathname)) return null;

  const tabs = [
    { icon: (active: boolean) => <svg className={`w-6 h-6 ${active ? 'text-blue-500' : 'text-zinc-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>, label: 'Home', route: '/home' },
    { icon: (active: boolean) => <svg className={`w-6 h-6 ${active ? 'text-blue-500' : 'text-zinc-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>, label: 'Create', route: '/recording' },
    { icon: (active: boolean) => <svg className={`w-6 h-6 ${active ? 'text-blue-500' : 'text-zinc-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>, label: 'Library', route: '/library' },
    { icon: (active: boolean) => <svg className={`w-6 h-6 ${active ? 'text-blue-500' : 'text-zinc-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>, label: 'Packs', route: '/packs' },
  ];

  return (
    <div className="h-16 bg-zinc-900 border-t border-zinc-800 flex items-center justify-around px-2 z-50">
      {tabs.map(tab => (
        <button 
          key={tab.route}
          onClick={() => navigate(tab.route)}
          className="flex flex-col items-center flex-1 py-1"
        >
          {tab.icon(location.pathname === tab.route)}
          <span className={`text-[10px] mt-1 ${location.pathname === tab.route ? 'text-blue-500 font-bold' : 'text-zinc-500'}`}>
            {tab.label}
          </span>
        </button>
      ))}
    </div>
  );
};

export default App;
