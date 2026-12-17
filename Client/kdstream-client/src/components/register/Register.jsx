import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import axiosClient from "../../api/axiosConfig";

const Register = () => {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [genres, setGenres] = useState([]);
  const [favouriteGenres, setFavouriteGenres] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const res = await axiosClient.get("/genres");
        setGenres(res.data || []);
      } catch (err) {
        console.error("Failed to fetch genres:", err);
      }
    };
    fetchGenres();
  }, []);

  const handleGenreToggle = (genre) => {
    setFavouriteGenres((prev) => {
      const exists = prev.some((g) => g.genre_id === genre.genre_id);
      return exists
        ? prev.filter((g) => g.genre_id !== genre.genre_id)
        : [...prev, { genre_id: genre.genre_id, genre_name: genre.genre_name }];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await axiosClient.post("/register", {
        first_name: firstName,
        last_name: lastName,
        email,
        password,
        role: "USER",
        favourite_genres: favouriteGenres,
      });
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#090b12] px-4 py-2.5 text-sm text-white outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

  return (
    <div className="flex min-h-[85vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#121624] p-8 shadow-2xl">
        <h2 className="text-center text-2xl font-bold text-white">Join KDStream</h2>
        <p className="mt-1 text-center text-sm text-slate-400">Pick your favourite genres for AI recommendations</p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">First Name</label>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} required className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Last Name</label>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} required className={inputClass} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={inputClass} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Confirm Password</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className={inputClass} />
            </div>
          </div>

          {genres.length > 0 && (
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Favourite Genres
              </label>
              <div className="flex flex-wrap gap-2">
                {genres.map((g) => {
                  const selected = favouriteGenres.some((fg) => fg.genre_id === g.genre_id);
                  return (
                    <button
                      type="button"
                      key={g.genre_id}
                      onClick={() => handleGenreToggle(g)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? "bg-rose-500 text-white shadow-md shadow-rose-500/30"
                          : "border border-white/10 bg-white/5 text-slate-300 hover:border-rose-500/40"
                      }`}
                    >
                      {g.genre_name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-violet-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/20 transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-rose-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;