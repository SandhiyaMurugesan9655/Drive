import { useState } from "react";
import { Header } from "./Header";
import { DriveSidebar } from "./DriveSidebar";
import { Outlet } from "react-router-dom";

export function DriveLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="h-screen flex flex-col bg-background">
      <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      
      <div className="flex flex-1 overflow-hidden">
        <DriveSidebar isOpen={sidebarOpen} />
        
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}