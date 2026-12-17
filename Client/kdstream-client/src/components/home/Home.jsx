import { useState, useEffect } from "react";
import { Search, Sparkles } from "lucide-react";
import axiosClient from "../../api/axiosConfig";
import Movies from "../movies/Movies";
import Spinner from "../spinner/Spinner";

const Home = ({ updateMovieReview }) => {
  const [movies, setMovies] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchMovies = async () => {
      setLoading(true);
      setMessage("");
      try {
        const response = await axiosClient.get("/movies");
        setMovies(response.data || []);
        if (!response.data || response.data.length === 0) {
          setMessage("No anime titles available yet.");
        }
      } catch (err) {
        console.error("Error fetching catalog:", err);
        setMessage("Unable to connect to the server.");
      } finally {
        setLoading(false);
      }
    };
    fetchMovies();
  }, []);

  const filteredMovies = movies.filter((m) =>
    m.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div>
      {/* Anime Hero Banner */}
      <div className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-[#121629] via-[#0d101d] to-[#1a0f24]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Curated Anime &amp; Trailers
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Discover Your Next{" "}
              <span className="bg-gradient-to-r from-rose-400 to-violet-400 bg-clip-text text-transparent">
                Obsession
              </span>
            </h1>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              Stream official trailers, get personalized genre picks, and explore Gemini AI sentiment rankings.
            </p>

            {/* Search Input */}
            <div className="relative mt-6 max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search titles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 outline-none backdrop-blur-sm transition focus:border-rose-500/60 focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <Movies
          title="Trending Now"
          movies={filteredMovies}
          updateMovieReview={updateMovieReview}
          message={searchQuery ? `No results for "${searchQuery}"` : message}
        />
      )}
    </div>
  );
};

export default Home;