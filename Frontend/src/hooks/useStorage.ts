// useStorage.ts
import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';

interface StorageStats {
  storageUsed: number;
  storageMax: number;
  percentageUsed: number;
  objectCount: number;
}

export const useStorage = () => {
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchStorageStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      // Get user info to determine username for storage calculation
      const userResponse = await fetch('/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!userResponse.ok) {
        throw new Error(`Failed to fetch user profile: ${userResponse.status}`);
      }

      const user = await userResponse.json();
      
      // Calculate storage usage based on user's files
      const filesResponse = await fetch('/api/files?view=all', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!filesResponse.ok) {
        throw new Error(`Failed to fetch files: ${filesResponse.status}`);
      }

      const files = await filesResponse.json();
      
      // Calculate total storage used (convert size strings to bytes)
      const storageUsed = files.reduce((total: number, file: any) => {
        if (file.trashed) return total; // Don't count trashed files
        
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
    fetchStorageStats();

    // Set up interval to fetch every 30 seconds
    const interval = setInterval(fetchStorageStats, 30000);

    return () => clearInterval(interval);
  }, []);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatStorageText = (): string => {
    if (loading) return 'Loading storage...';
    if (error) return 'Error loading storage';
    if (!storageStats) return 'No storage data';
    
    const used = formatBytes(storageStats.storageUsed);
    const max = formatBytes(storageStats.storageMax);
    
    return `${used} of ${max} used (${storageStats.percentageUsed}%)`;
  };

  return {
    storageStats,
    loading,
    error,
    formatBytes,
    formatStorageText,
    refresh: fetchStorageStats,
  };
};
