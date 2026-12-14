import { NavLink, Outlet } from "react-router-dom";

const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/orders", label: "Orders" },
];

export default function AdminLayout() {
  return (
    <div className="flex flex-col md:flex-row gap-6">
      <aside className="md:w-44 shrink-0">
        <p className="text-xs uppercase tracking-wide text-gray-400 mb-2">Admin</p>
        <nav className="flex md:flex-col gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `px-3 py-2 rounded text-sm ${isActive ? "bg-indigo-600 text-white" : "hover:bg-gray-200"}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <section className="flex-1 min-w-0">
        <Outlet />
      </section>
    </div>
  );
}