import { Outlet } from "react-router";

const Layout = () => {
  return (
    <main className="min-h-screen pb-16">
      <Outlet />
    </main>
  );
};

export default Layout;