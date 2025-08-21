import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useToast } from '@/components/ui/use-toast';

interface StorageStats {
  storageUsed: number;
  storageMax: number;
  percentageUsed: number;
  objectCount: number;
}

interface StorageContextType {
  storageStats: StorageStats | null;
  loading: boolean;
  error: string | null;
  refreshStorage: () => Promise<void>;
  formatBytes: (bytes: number) => string;
}

const StorageContext = createContext<StorageContextType | undefined>(undefined);

export const useStorageContext = () => {
  const context = useContext(StorageContext);
  if (context === undefined) {
    throw new Error('useStorageContext must be used within a StorageProvider');
  }
  return context;
};

interface StorageProviderProps {
  children: ReactNode;
}

export const StorageProvider: React.FC<StorageProviderProps> = ({ children }) => {
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const refreshStorage = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      // Fetch user's files to calculate storage
      const response = await fetch('/api/files?view=all', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch files: ${response.status}`);
      }

      const files = await response.json();
      
      // Calculate total storage used
      const storageUsed = files.reduce((total: number, file: any) => {
        if (file.trashed) return total;
        
        const sizeStr = file.size || '0 Bytes';
        const [value, unit] = sizeStr.split(' ');
        const numericValue = parseFloat(value);
        
        switch (unit) {
          case 'GB': return total + numericValue * 1024 * 1024 * 1024;
          case 'MB': return total + numericValue * 1024 * 1024;
          case 'KB': return total + numericValue * 1024;
          default: return total + numericValue;
        }
      }, 0);

      // Default storage limit: 15GB
      const storageMax = 15 * 1024 * 1024 * 1024;
      const percentageUsed = Math.round((storageUsed / storageMax) * 100);

      setStorageStats({
        storageUsed,
        storageMax,
        percentageUsed,
        objectCount: files.filter((f: any) => !f.trashed).length
      });
    } catch (error) {
      console.error('Error fetching storage stats:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch storage information';
      setError(errorMessage);
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshStorage();

    // Set up interval to refresh every 30 seconds
    const interval = setInterval(refreshStorage, 30000);

    return () => clearInterval(interval);
  }, []);

  const value = {
    storageStats,
    loading,
    error,
    refreshStorage,
    formatBytes,
  };

  return (
    <StorageContext.Provider value={value}>
      {children}
    </StorageContext.Provider>
  );
};
