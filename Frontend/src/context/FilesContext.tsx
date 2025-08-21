import { createContext, useContext, useReducer, ReactNode, useCallback } from 'react';
import { toast } from '@/components/ui/use-toast';

export type FileType = 'folder' | 'document' | 'image' | 'video' | 'spreadsheet' | 'presentation' | 'archive';

export interface FileItem {
  id: string;
  name: string;
  type: FileType;
  size?: string;
  modified: string;
  starred: boolean;
  trashed: boolean;
  path: string;
  shared: boolean;
  shareToken?: string;
  shareExpiry?: Date;
}

interface FilesState {
  files: FileItem[];
  loading: boolean;
  error: string | null;
  cache: Record<string, FileItem[]>; // Cache for different views
  lastFetched: Record<string, number>; // Timestamp of last fetch for each view
}

type FilesAction =
  | { type: 'SET_FILES'; payload: { files: FileItem[]; view: string } }
  | { type: 'SET_LOADING' }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'ADD_FILE'; payload: FileItem }
  | { type: 'UPDATE_FILE'; payload: { id: string; updates: Partial<FileItem> } }
  | { type: 'DELETE_FILE'; payload: string }
  | { type: 'CLEAR_CACHE' };

interface FilesContextType extends FilesState {
  uploadFile: (file: File) => Promise<void>;
  deleteFile: (id: string) => Promise<void>;
  moveToTrash: (id: string) => Promise<void>;
  restoreFromTrash: (id: string) => Promise<void>;
  toggleStar: (id: string) => Promise<void>;
  shareFile: (id: string) => Promise<string | null>;
  unshareFile: (id: string) => Promise<void>;
  fetchFiles: (view: string, force?: boolean) => Promise<void>;
  clearCache: () => void;
}

const FilesContext = createContext<FilesContextType | undefined>(undefined);

// Cache validity time (5 minutes)
const CACHE_VALIDITY_MS = 5 * 60 * 1000;

function filesReducer(state: FilesState, action: FilesAction): FilesState {
  switch (action.type) {
    case 'SET_FILES':
      return { 
        ...state, 
        files: action.payload.files,
        loading: false,
        error: null,
        cache: {
          ...state.cache,
          [action.payload.view]: action.payload.files
        },
        lastFetched: {
          ...state.lastFetched,
          [action.payload.view]: Date.now()
        }
      };
    case 'SET_LOADING':
      return { ...state, loading: true, error: null };
    case 'SET_ERROR':
      return { ...state, loading: false, error: action.payload };
    case 'ADD_FILE':
      return { 
        ...state, 
        files: [...state.files, action.payload],
        cache: {}, // Clear cache when files change
        lastFetched: {} // Reset timestamps
      };
    case 'UPDATE_FILE':
      return {
        ...state,
        files: state.files.map(file =>
          file.id === action.payload.id ? { ...file, ...action.payload.updates } : file
        ),
        cache: {}, // Clear cache when files change
        lastFetched: {} // Reset timestamps
      };
    case 'DELETE_FILE':
      return { 
        ...state, 
        files: state.files.filter(file => file.id !== action.payload),
        cache: {}, // Clear cache when files change
        lastFetched: {} // Reset timestamps
      };
    case 'CLEAR_CACHE':
      return { ...state, cache: {}, lastFetched: {} };
    default:
      return state;
  }
}

interface FilesProviderProps {
  children: ReactNode;
}

export function FilesProvider({ children }: FilesProviderProps) {
  const [state, dispatch] = useReducer(filesReducer, { 
    files: [], 
    loading: false,
    error: null,
    cache: {},
    lastFetched: {}
  });

  const fetchFiles = useCallback(async (view: string, force: boolean = false) => {
    // Return cached data if available and still valid (unless force refresh)
    const cachedData = state.cache[view];
    const lastFetched = state.lastFetched[view];
    const isCacheValid = cachedData && lastFetched && (Date.now() - lastFetched < CACHE_VALIDITY_MS);
    
    if (!force && isCacheValid) {
      dispatch({ type: 'SET_FILES', payload: { files: cachedData, view } });
      return;
    }
    
    try {
      dispatch({ type: 'SET_LOADING' });
      
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/files?view=${view}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const files = await response.json();
        dispatch({ type: 'SET_FILES', payload: { files, view } });
      } else {
        // If network error but we have cached data, use it
        if (cachedData) {
          dispatch({ type: 'SET_FILES', payload: { files: cachedData, view } });
          toast({
            title: "Using cached data",
            description: "Could not fetch latest files, showing cached version",
            variant: "default",
          });
        } else {
          const errorMsg = `Failed to fetch files: ${response.status}`;
          dispatch({ type: 'SET_ERROR', payload: errorMsg });
          console.error(errorMsg);
          toast({
            title: "Failed to load files",
            description: "Please check your connection and try again",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      // If network error but we have cached data, use it
      if (cachedData) {
        dispatch({ type: 'SET_FILES', payload: { files: cachedData, view } });
        toast({
          title: "Using cached data",
          description: "Network error occurred, showing cached version",
          variant: "default",
        });
      } else {
        const errorMsg = `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`;
        dispatch({ type: 'SET_ERROR', payload: errorMsg });
        console.error('Error fetching files:', error);
        toast({
          title: "Network error",
          description: "Could not connect to server. Please check your connection.",
          variant: "destructive",
        });
      }
    }
  }, [state.cache, state.lastFetched]);

  const clearCache = useCallback(() => {
    dispatch({ type: 'CLEAR_CACHE' });
  }, []);

  const uploadFile = async (file: File) => {
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/files/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        const newFile = await response.json();
        dispatch({ type: 'ADD_FILE', payload: newFile });
        toast({
          title: "File uploaded",
          description: `${file.name} uploaded successfully`,
        });
      } else {
        const error = await response.json();
        toast({
          title: "Upload failed",
          description: error.error || "Failed to upload file",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: "Upload failed",
        description: "Network error occurred",
        variant: "destructive",
      });
    }
  };

  const moveToTrash = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/files/${id}/trash`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        dispatch({ type: 'UPDATE_FILE', payload: { id, updates: { trashed: true } } });
        toast({
          title: "File moved to trash",
          description: "File has been moved to trash",
        });
      } else {
        const error = await response.json();
        toast({
          title: "Move to trash failed",
          description: error.error || "Failed to move file to trash",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error moving file to trash:', error);
      toast({
        title: "Move to trash failed",
        description: "Network error occurred",
        variant: "destructive",
      });
    }
  };

  const restoreFromTrash = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/files/${id}/restore`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        dispatch({ type: 'UPDATE_FILE', payload: { id, updates: { trashed: false } } });
        toast({
          title: "File restored",
          description: "File has been restored from trash",
        });
      } else {
        const error = await response.json();
        toast({
          title: "Restore failed",
          description: error.error || "Failed to restore file",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error restoring file:', error);
      toast({
        title: "Restore failed",
        description: "Network error occurred",
        variant: "destructive",
      });
    }
  };

  const deleteFile = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/files/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        dispatch({ type: 'DELETE_FILE', payload: id });
        toast({
          title: "File deleted",
          description: "File has been permanently deleted",
        });
      } else {
        const error = await response.json();
        toast({
          title: "Delete failed",
          description: error.error || "Failed to delete file",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error deleting file:', error);
      toast({
        title: "Delete failed",
        description: "Network error occurred",
        variant: "destructive",
      });
    }
  };

  const toggleStar = async (id: string) => {
    try {
      const file = state.files.find(f => f.id === id);
      if (!file) return;

      const token = localStorage.getItem('token');
      const response = await fetch(`/api/files/${id}/star`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ starred: !file.starred }),
      });

      if (response.ok) {
        dispatch({ type: 'UPDATE_FILE', payload: { id, updates: { starred: !file.starred } } });
        toast({
          title: file.starred ? "Removed from starred" : "Added to starred",
          description: file.starred ? "File removed from starred" : "File added to starred",
        });
      } else {
        const error = await response.json();
        toast({
          title: "Star operation failed",
          description: error.error || "Failed to update star status",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error toggling star:', error);
      toast({
        title: "Star operation failed",
        description: "Network error occurred",
        variant: "destructive",
      });
    }
  };

  const shareFile = async (id: string): Promise<string | null> => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/files/${id}/share`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        dispatch({ type: 'UPDATE_FILE', payload: { id, updates: { shared: true, shareToken: data.shareToken } } });
        toast({
          title: "Share link created",
          description: "File sharing is now enabled",
        });
        return data.shareLink;
      } else {
        const error = await response.json();
        toast({
          title: "Share failed",
          description: error.error || "Failed to create share link",
          variant: "destructive",
        });
        return null;
      }
    } catch (error) {
      console.error('Error sharing file:', error);
      toast({
        title: "Share failed",
        description: "Network error occurred",
        variant: "destructive",
      });
      return null;
    }
  };

  const unshareFile = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/files/${id}/unshare`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        dispatch({ type: 'UPDATE_FILE', payload: { id, updates: { shared: false, shareToken: undefined } } });
        toast({
          title: "Sharing disabled",
          description: "File sharing has been disabled",
        });
      } else {
        const error = await response.json();
        toast({
          title: "Unshare failed",
          description: error.error || "Failed to disable sharing",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error unsharing file:', error);
      toast({
        title: "Unshare failed",
        description: "Network error occurred",
        variant: "destructive",
      });
    }
  };

  return (
    <FilesContext.Provider
      value={{
        files: state.files,
        loading: state.loading,
        error: state.error,
        cache: state.cache,
        lastFetched: state.lastFetched,
        uploadFile,
        deleteFile,
        moveToTrash,
        restoreFromTrash,
        toggleStar,
        shareFile,
        unshareFile,
        fetchFiles,
        clearCache,
      }}
    >
      {children}
    </FilesContext.Provider>
  );
}

export function useFiles() {
  const context = useContext(FilesContext);
  if (context === undefined) {
    throw new Error('useFiles must be used within a FilesProvider');
  }
  return context;
}
