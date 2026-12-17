import { NavLink, useNavigate } from "react-router";
import { Tv, Sparkles, LogOut, LogIn, UserPlus } from "lucide-react";
import useAuth from "../../hooks/useAuth";

const Header = ({ handleLogout }) => {
  const { auth } = useAuth();
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 text-sm font-medium transition-colors ${
      isActive ? "text-rose-400" : "text-slate-300 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#090b12]/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-8">
          <NavLink to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-violet-600 shadow-lg shadow-rose-500/20">
              <Tv className="h-4 w-4 text-white" />
            </span>
            <span>
              KD<span className="text-rose-500">Stream</span>
            </span>
          </NavLink>

          <nav className="hidden items-center gap-6 sm:flex">
            <NavLink to="/" className={navLinkClass}>
              Browse
            </NavLink>
            <NavLink to="/recommended" className={navLinkClass}>
              <Sparkles className="h-4 w-4 text-amber-400" />
              For You
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {auth ? (
            <>
              <span className="hidden text-sm text-slate-300 sm:inline">
                Hi, <span className="font-semibold text-white">{auth.first_name}</span>
                {auth.role === "ADMIN" && (
                  <span className="ml-2 rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-300 ring-1 ring-violet-500/40">
                    Admin
                  </span>
                )}
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm font-medium text-slate-200 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => navigate("/login")}
                className="flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                <LogIn className="h-4 w-4" />
                Login
              </button>
              <button
                onClick={() => navigate("/register")}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-500 to-violet-600 px-4 py-1.5 text-sm font-semibold text-white shadow-md shadow-rose-500/20 transition hover:brightness-110"
              >
                <UserPlus className="h-4 w-4" />
                Sign Up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;