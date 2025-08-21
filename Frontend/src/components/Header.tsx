import { Search, Settings, HelpCircle, Menu, Grid3x3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { useEffect, useState } from "react";

interface HeaderProps {
  onMenuClick: () => void;
}

interface UserData {
  name: string;
  email: string;
  avatar?: string;
}

export function Header({ onMenuClick }: HeaderProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserData>({ name: '', email: '' });

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    toast({
      title: "Signed out",
      description: "You have been successfully signed out",
    });
    navigate('/login');
  };

  return (
    <header className="h-16 bg-drive-header border-b border-drive-border flex items-center px-4 gap-4" role="banner">
      {/* Menu button and Logo */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          className="hover:bg-secondary rounded-full"
          aria-label="Toggle sidebar navigation"
          title="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </Button>
        
        <Link to="/" className="flex items-center gap-2" aria-label="Go to My Drive">
          <div className="w-8 h-8 bg-drive-blue rounded flex items-center justify-center" role="img" aria-label="Santhiya Drive logo">
            <Grid3x3 className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-xl font-normal text-foreground">Santhiya Drive</h1>
        </Link>
      </div>

      {/* Search bar */}
      <div className="flex-1 max-w-2xl mx-8" role="search">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search in Drive"
            className="pl-10 bg-secondary border-none h-12 rounded-full focus:bg-white focus:shadow-md transition-all"
            aria-label="Search files and folders in Drive"
            type="search"
          />
        </div>
      </div>

      {/* Right actions */}
      <nav className="flex items-center gap-2" aria-label="User actions">
        <Button 
          variant="ghost" 
          size="icon" 
          className="hover:bg-secondary rounded-full"
          aria-label="Help and support"
          title="Help"
        >
          <HelpCircle className="h-5 w-5" />
        </Button>
        
        <Button 
          variant="ghost" 
          size="icon" 
          className="hover:bg-secondary rounded-full"
          aria-label="Settings"
          title="Settings"
        >
          <Settings className="h-5 w-5" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              className="relative h-8 w-8 rounded-full"
              aria-label="User account menu"
              title="Account"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage 
                  src={user.avatar || "/placeholder.svg"} 
                  alt={user.name || 'User'} 
                  onError={(e) => {
                    // Fallback if image fails to load
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                  }}
                />
                <AvatarFallback>
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" role="menu">
            <div className="px-2 py-1.5 text-sm">
              <p className="font-medium">{user.name || 'User'}</p>
              <p className="text-xs text-muted-foreground">{user.email || ''}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild role="menuitem">
              <Link to="/profile">Profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild role="menuitem">
              <Link to="/settings">Settings</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem role="menuitem" onClick={handleSignOut}>
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
    </header>
  );
}
