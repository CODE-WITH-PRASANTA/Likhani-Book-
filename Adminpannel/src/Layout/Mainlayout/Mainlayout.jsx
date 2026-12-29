import React, { useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../Sidebar/Sidebar';
import Topbar from '../Topbar/Topbar';
import './Mainlayout.css'; // keep last: it overrides Sidebar.css and Topbar.css

const MOBILE_QUERY = '(max-width: 768px)';

const Mainlayout = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const layoutRef = useRef(null);

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => !prev);
  };

  // Topbar menu button: opens the drawer on mobile, collapses on desktop
  const handleMenuClick = () => {
    if (window.matchMedia(MOBILE_QUERY).matches) {
      layoutRef.current?.querySelector('.premium-mobile-toggle')?.click();
      return;
    }
    toggleSidebar();
  };

  return (
    <div className="layout-container" ref={layoutRef}>
      <Sidebar
        isCollapsedProp={isSidebarCollapsed}
        toggleSidebarProp={toggleSidebar}
      />

      <div className={`layout-main ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Topbar
          onToggleSidebar={handleMenuClick}
          isSidebarCollapsed={isSidebarCollapsed}
        />

        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Mainlayout;