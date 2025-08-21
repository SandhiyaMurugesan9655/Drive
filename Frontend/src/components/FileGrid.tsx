import {
  Folder,
  FileText,
  Image,
  Video,
  FileSpreadsheet,
  Presentation,
  MoreVertical,
  Star,
  Download,
  Trash2,
  Share,
  Grid3x3,
  List,
  Upload,
  RefreshCw,
  Link,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useMemo, useState, useRef, useCallback, useEffect } from "react";
import { useFiles, type FileItem, type FileType } from "@/context/FilesContext";
import { toast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const getFileIcon = (type: string) => {
  switch (type) {
    case "folder":
      return <Folder className="h-8 w-8 text-blue-500" />;
    case "document":
      return <FileText className="h-8 w-8 text-blue-600" />;
    case "image":
      return <Image className="h-8 w-8 text-green-500" />;
    case "video":
      return <Video className="h-8 w-8 text-red-500" />;
    case "spreadsheet":
      return <FileSpreadsheet className="h-8 w-8 text-green-600" />;
    case "presentation":
      return <Presentation className="h-8 w-8 text-orange-500" />;
    default:
      return <FileText className="h-8 w-8 text-gray-500" />;
  }
};

interface FileGridProps { view: "my-drive" | "shared" | "recent" | "starred" | "trash" }

export function FileGrid({ view }: FileGridProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isDragOver, setIsDragOver] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [currentShareLink, setCurrentShareLink] = useState("");
  const [currentFileId, setCurrentFileId] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { files, moveToTrash, restoreFromTrash, deleteFile, toggleStar, uploadFile, fetchFiles, shareFile, unshareFile } = useFiles();

  useEffect(() => {
    fetchFiles(view);
  }, [view, fetchFiles]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchFiles(view);
    setIsRefreshing(false);
  };

  const filtered = useMemo(() => {
    switch (view) {
      case "starred":
        return files.filter((f) => f.starred && !f.trashed);
      case "trash":
        return files.filter((f) => f.trashed);
      case "recent":
        return files.filter((f) => !f.trashed);
      case "shared":
        return files.filter((f) => f.shared && !f.trashed);
      default:
        return files.filter((f) => !f.trashed);
    }
  }, [files, view]);

  const title = useMemo(() => {
    switch (view) {
      case "starred":
        return "Starred";
      case "trash":
        return "Trash";
      case "recent":
        return "Recent";
      case "shared":
        return "Shared with me";
      default:
        return "My Drive";
    }
  }, [view]);

  const count = filtered.length;

  const handleFileUpload = useCallback((uploadedFiles: FileList) => {
    Array.from(uploadedFiles).forEach((file) => {
      uploadFile(file);
    });
  }, [uploadFile]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files);
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (view === "my-drive") {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (view === "my-drive") {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (view === "my-drive") {
      setIsDragOver(false);
      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        handleFileUpload(files);
      }
    }
  };

  const handleDownload = async (file: FileItem) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/files/${file.id}/download`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Create a temporary link to trigger download
        const link = document.createElement('a');
        link.href = data.url;
        link.download = data.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        const error = await response.json();
        toast({
          title: "Download failed",
          description: error.error || "Failed to download file",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error downloading file:', error);
      toast({
        title: "Download failed",
        description: "Network error occurred",
        variant: "destructive",
      });
    }
  };

  const handleShare = async (fileId: string) => {
    const shareLink = await shareFile(fileId);
    if (shareLink) {
      setCurrentShareLink(shareLink);
      setCurrentFileId(fileId);
      setShareDialogOpen(true);
    }
  };

  const handleUnshare = async (fileId: string) => {
    await unshareFile(fileId);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied to clipboard",
        description: "Share link copied to clipboard",
      });
    } catch (err) {
      console.error('Failed to copy: ', err);
      toast({
        title: "Copy failed",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  return (
    <main 
      className={cn("p-6", isDragOver && view === "my-drive" && "bg-accent/20")} 
      role="main" 
      aria-label="File browser main content"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Header */}
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-normal text-foreground">{title}</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Refresh files"
          >
            <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
          </Button>
        </div>
        <p className="text-sm text-muted-foreground mt-1" aria-live="polite">{count} items</p>
        
        <div className="flex items-center gap-2">
          {view === "my-drive" && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileInputChange}
                className="hidden"
                aria-label="Upload files"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="default"
                size="sm"
                className="flex items-center gap-2"
                aria-label="Upload files"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Upload
              </Button>
            </>
          )}
          <div className="flex rounded-lg border border-border" role="group" aria-label="View mode selector">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className="rounded-r-none"
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              title="Switch to grid view"
            >
              <Grid3x3 className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Grid view</span>
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
              className="rounded-l-none"
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              title="Switch to list view"
            >
              <List className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">List view</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Share Dialog */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share File</DialogTitle>
            <DialogDescription>
              Anyone with this link can view and download the file.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2">
            <div className="grid flex-1 gap-2">
              <Label htmlFor="link" className="sr-only">
                Link
              </Label>
              <Input
                id="link"
                defaultValue={currentShareLink}
                readOnly
                className="h-9"
              />
            </div>
            <Button type="submit" size="sm" className="px-3" onClick={() => copyToClipboard(currentShareLink)}>
              <span className="sr-only">Copy</span>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => handleUnshare(currentFileId)}>
              Disable Sharing
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Drag and Drop Overlay */}
      {isDragOver && view === "my-drive" && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 pointer-events-none">
          <div className="border-2 border-dashed border-primary bg-card p-8 rounded-lg text-center">
            <Upload className="h-12 w-12 mx-auto mb-4 text-primary" />
            <h3 className="text-lg font-medium mb-2">Drop files to upload</h3>
            <p className="text-muted-foreground">Release to upload files to My Drive</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          {view === "trash" ? (
            <>
              <Trash2 className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Trash is empty</h3>
              <p className="text-muted-foreground">Items you delete will appear here</p>
            </>
          ) : view === "starred" ? (
            <>
              <Star className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No starred files</h3>
              <p className="text-muted-foreground">Star files to see them here</p>
            </>
          ) : view === "my-drive" ? (
            <>
              <Upload className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No files yet</h3>
              <p className="text-muted-foreground">Upload your first files to get started</p>
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="default"
                className="flex items-center gap-2 mt-4"
              >
                <Upload className="h-4 w-4" />
                Upload Files
              </Button>
            </>
          ) : view === "shared" ? (
            <>
              <Link className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No shared files</h3>
              <p className="text-muted-foreground">Files shared with you will appear here</p>
            </>
          ) : (
            <>
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No files</h3>
              <p className="text-muted-foreground">There are no files to display</p>
            </>
          )}
        </div>
      )}

      {/* File Grid */}
      {filtered.length > 0 && (
        viewMode === "grid" ? (
          <div 
            className="grid grid-cols-4 gap-4" 
            role="grid" 
            aria-label="Files and folders in grid view"
          >
          {filtered.map((file) => (
            <Card
              key={file.id}
              className="p-4 hover:bg-secondary cursor-pointer transition-colors border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 group"
              role="gridcell"
              tabIndex={0}
              aria-label={`${file.type === 'folder' ? 'Folder' : 'File'}: ${file.name}${file.starred ? ', starred' : ''}${file.shared ? ', shared' : ''}, modified ${file.modified}${file.size ? `, size ${file.size}` : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  // Handle file/folder opening
                }
              }}
            >
              <div className="flex items-start justify-between mb-3">
                <div aria-hidden="true">
                  {getFileIcon(file.type)}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 hover:bg-secondary focus:opacity-100"
                      aria-label={`More actions for ${file.name}`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" role="menu">
                    {view !== "trash" ? (
                      <>
                        {!file.shared ? (
                          <DropdownMenuItem role="menuitem" onClick={() => handleShare(file.id)}>
                            <Share className="mr-2 h-4 w-4" aria-hidden="true" />
                            Share
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem role="menuitem" onClick={() => handleShare(file.id)}>
                            <Link className="mr-2 h-4 w-4" aria-hidden="true" />
                            Get Share Link
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem role="menuitem" onClick={() => handleDownload(file)}>
                          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                          Download
                        </DropdownMenuItem>
                        <DropdownMenuItem role="menuitem" onClick={() => toggleStar(file.id)}>
                          <Star className="mr-2 h-4 w-4" aria-hidden="true" />
                          {file.starred ? 'Remove from starred' : 'Add to starred'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" role="menuitem" onClick={() => moveToTrash(file.id)}>
                          <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                          Move to trash
                        </DropdownMenuItem>
                      </>
                    ) : (
                      <>
                        <DropdownMenuItem role="menuitem" onClick={() => restoreFromTrash(file.id)}>
                          Restore
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" role="menuitem" onClick={() => deleteFile(file.id)}>
                          Delete forever
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              
              <div className="space-y-1">
                <h3 className={cn(
                  "text-sm font-medium truncate",
                  file.starred && "flex items-center gap-1"
                )}>
                  {file.name}
                  {file.starred && (
                    <Star 
                      className="h-3 w-3 text-yellow-500 fill-current" 
                      aria-label="Starred item"
                    />
                  )}
                  {file.shared && (
                    <Link 
                      className="h-3 w-3 text-blue-500" 
                      aria-label="Shared item"
                    />
                  )}
                </h3>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{file.modified}</span>
                  {file.size && <span>{file.size}</span>}
                </div>
              </div>
            </Card>
            ))}
          </div>
        ) : (
          <div role="table" aria-label="Files and folders in list view">
            <div className="sr-only">
              <h2>File list with columns: Name, Modified date, and Size</h2>
            </div>
            <div className="space-y-1" role="rowgroup">
            {filtered.map((file) => (
              <div
                key={file.id}
                className="flex items-center p-3 hover:bg-secondary rounded-lg cursor-pointer transition-colors group focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                role="row"
                tabIndex={0}
                aria-label={`${file.type === 'folder' ? 'Folder' : 'File'}: ${file.name}${file.starred ? ', starred' : ''}${file.shared ? ', shared' : ''}, modified ${file.modified}${file.size ? `, size ${file.size}` : ''}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    // Handle file/folder opening
                  }
                }}
              >
                <div className="mr-3" role="gridcell" aria-label={`${file.type} icon`}>
                  {getFileIcon(file.type)}
                </div>
                
                <div className="flex-1 min-w-0" role="gridcell">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{file.name}</span>
                    {file.starred && (
                      <Star 
                        className="h-3 w-3 text-yellow-500 fill-current" 
                        aria-label="Starred item"
                      />
                    )}
                    {file.shared && (
                      <Link 
                        className="h-3 w-3 text-blue-500" 
                        aria-label="Shared item"
                      />
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span role="gridcell" aria-label={`Modified ${file.modified}`}>{file.modified}</span>
                  {file.size && (
                    <span 
                      className="w-16 text-right" 
                      role="gridcell" 
                      aria-label={`File size ${file.size}`}
                    >
                      {file.size}
                    </span>
                  )}
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 focus:opacity-100"
                        aria-label={`More actions for ${file.name}`}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" role="menu">
                      {view !== "trash" ? (
                        <>
                          {!file.shared ? (
                            <DropdownMenuItem role="menuitem" onClick={() => handleShare(file.id)}>
                              <Share className="mr-2 h-4 w-4" aria-hidden="true" />
                              Share
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem role="menuitem" onClick={() => handleShare(file.id)}>
                              <Link className="mr-2 h-4 w-4" aria-hidden="true" />
                              Get Share Link
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem role="menuitem" onClick={() => handleDownload(file)}>
                            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                            Download
                          </DropdownMenuItem>
                          <DropdownMenuItem role="menuitem" onClick={() => toggleStar(file.id)}>
                            <Star className="mr-2 h-4 w-4" aria-hidden="true" />
                            {file.starred ? 'Remove from starred' : 'Add to starred'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" role="menuitem" onClick={() => moveToTrash(file.id)}>
                            <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                            Move to trash
                          </DropdownMenuItem>
                        </>
                      ) : (
                        <>
                          <DropdownMenuItem role="menuitem" onClick={() => restoreFromTrash(file.id)}>
                            Restore
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" role="menuitem" onClick={() => deleteFile(file.id)}>
                            Delete forever
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </div>
         </div>
        )
      )}
    </main>
  );
}

// Add the missing Label and Input imports
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
