import React from "react";
import { NavLink } from "react-router-dom";
import { LogOut } from "lucide-react";

// Pamja e përbashkët e menysë; çdo rol jep ngjyrën, ikonën dhe listën e vet
function SidebarBase({ role, panel, icon, groups, onNavigate, onLogout }) {
  const link = "flex w-full items-center gap-3 rounded-md border-l-4 px-3 py-2 text-sm text-white";
  return (
    <div className={`role-${role} flex h-full flex-col text-white`}>
      <div className="px-4 pb-4 pt-5 text-center">
        {React.createElement(icon, { size: 36, "aria-hidden": true, className: "mx-auto" })}
        <p className="mt-1.5 text-lg font-semibold">Studentix</p>
        <p className="text-sm">{panel}</p>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.map(({ title, items }) => (
          <div key={title || "main"} className="mb-3">
            {title && <p className="px-4 pb-1 pt-2 text-xs font-medium">{title}</p>}
            {items.map(([name, path, Icon]) => (
              <NavLink key={path} to={path} onClick={onNavigate} className={({ isActive }) => `${link} ${isActive ? "border-white bg-white/15 font-semibold" : "border-transparent hover:bg-white/10"}`}>
                {React.createElement(Icon, { size: 17, "aria-hidden": true })}{name}
              </NavLink>
            ))}
          </div>
        ))}
        <button type="button" onClick={onLogout} className={`${link} border-transparent hover:bg-white/10`}><LogOut size={17} aria-hidden="true" />Dil</button>
      </nav>
    </div>
  );
}

export default SidebarBase;
