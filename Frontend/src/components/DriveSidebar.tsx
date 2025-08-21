// DriveSidebar.tsx
import {
  HardDrive,
  Users,
  Clock,
  Star,
  Trash2,
  Cloud,
  Plus,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useStorage } from "@/hooks/useStorage";

interface DriveSidebarProps {
  isOpen: boolean;
}

interface SidebarItem {
  icon: React.ElementType;
  label: string;
  url: string;
  storage?: string;
}

const mainItems: SidebarItem[] = [
  { icon: HardDrive, label: "My Drive", url: "/" },
  { icon: Users, label: "Shared with me", url: "/shared" },
  { icon: Clock, label: "Recent", url: "/recent" },
  { icon: Star, label: "Starred", url: "/starred" },
  { icon: Trash2, label: "Trash", url: "/trash" },
];

export function DriveSidebar({ isOpen }: DriveSidebarProps) {
  const [expandedSections, setExpandedSections] = useState<string[]>(["main"]);
  const location = useLocation();
  const { storageStats, formatStorageText, loading } = useStorage();

  const toggleSection = (section: string) => {
    setExpandedSections(prev =>
      prev.includes(section)
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  if (!isOpen) return null;

  return (
    <aside 
      className="w-64 bg-drive-sidebar border-r border-drive-border flex flex-col" 
      role="navigation" 
      aria-label="Drive navigation sidebar"
    >
      {/* New button */}
      <div className="p-4">
        <Button 
          className="w-full justify-start bg-white hover:bg-secondary shadow-md border h-12 rounded-2xl"
          aria-label="Create new file or folder"
        >
          <Plus className="mr-3 h-5 w-5" aria-hidden="true" />
          New
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2" aria-label="File system navigation">
        {/* Main section */}
        <div className="mb-4">
          <button
            onClick={() => toggleSection("main")}
            className="flex items-center w-full p-2 text-sm text-muted-foreground hover:bg-secondary rounded-lg"
            aria-expanded={expandedSections.includes("main")}
            aria-controls="main-section"
            aria-label="Toggle main navigation section"
          >
            {expandedSections.includes("main") ? (
              <ChevronDown className="mr-2 h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Main
          </button>
          
          {expandedSections.includes("main") && (
            <div className="ml-2" id="main-section" role="group" aria-label="Main navigation items">
              {mainItems.map((item) => {
                const isActive = location.pathname === item.url || (item.url === "/" && location.pathname === "/");
                return (
                  <NavLink
                    key={item.label}
                    to={item.url}
                    className={cn(
                      "flex items-center w-full p-2 text-sm rounded-lg hover:bg-secondary transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                      isActive && "bg-accent text-accent-foreground font-medium"
                    )}
                    aria-current={isActive ? "page" : undefined}
                    aria-label={`Navigate to ${item.label}`}
                  >
                    <item.icon className="mr-3 h-5 w-5" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>

        {/* Storage section */}
        <div className="mt-auto" role="region" aria-label="Storage information">
          <div className="p-2">
            <div className="flex items-center text-sm text-muted-foreground mb-2">
              <Cloud className="mr-2 h-4 w-4" aria-hidden="true" />
              Storage
            </div>
            <div 
              className="bg-secondary rounded-full h-1 mb-1" 
              role="progressbar" 
              aria-valuenow={storageStats ? storageStats.percentageUsed : 0}
              aria-valuemin={0} 
              aria-valuemax={100}
              aria-label={`Storage usage: ${formatStorageText()}`}
            >
              <div 
                className="bg-drive-blue h-1 rounded-full transition-all duration-300" 
                style={{ width: storageStats ? `${Math.min(storageStats.percentageUsed, 100)}%` : '0%' }}
              ></div>
            </div>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {loading ? 'Loading...' : formatStorageText()}
            </p>
          </div>
        </div>
      </nav>
    </aside>
  );
}
