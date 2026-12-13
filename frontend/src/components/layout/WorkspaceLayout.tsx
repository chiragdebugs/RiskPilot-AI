import React, { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

interface WorkspaceLayoutProps {
  children: React.ReactNode;
}

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({ children }) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen text-[#16181D] flex flex-col font-sans">
        <Header
          mobileNavOpen={mobileNavOpen}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />

        <div className="flex flex-1 min-w-0 max-w-[1600px] mx-auto w-full">
          <Sidebar
            mobileOpen={mobileNavOpen}
            onCloseMobile={() => setMobileNavOpen(false)}
          />

          <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 md:px-8 lg:px-10">
            {children}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
};
