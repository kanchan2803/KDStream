import { Link } from "react-router";
import { Play, MessageSquareHeart } from "lucide-react";

const getBadgeStyle = (rankingName = "") => {
  const lower = rankingName.toLowerCase();
  if (lower.includes("excellent")) return "bg-emerald-500/90 text-white";
  if (lower.includes("good")) return "bg-sky-500/90 text-white";
  if (lower.includes("okay")) return "bg-amber-500/90 text-slate-950";
  if (lower.includes("bad") || lower.includes("terrible")) return "bg-rose-600/90 text-white";
  return "bg-violet-600/90 text-white";
};

const Movie = ({ movie, updateMovieReview }) => {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121624] shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-rose-500/40 hover:shadow-rose-500/10">
      {/* Poster Container */}
      <Link to={`/stream/${movie.youtube_id}`} className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
        <img
          src={movie.poster_path}
          alt={movie.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#121624] via-transparent to-black/30 opacity-80" />

        {/* AI Sentiment Badge */}
        {movie.ranking?.ranking_name && (
          <span
            className={`absolute top-3 left-3 rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider shadow-md backdrop-blur-sm ${getBadgeStyle(
              movie.ranking.ranking_name
            )}`}
          >
            {movie.ranking.ranking_name}
          </span>
        )}

        {/* Hover Play Button */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500 text-white shadow-xl shadow-rose-500/40 transition-transform duration-300 group-hover:scale-110">
            <Play className="ml-1 h-6 w-6 fill-current" />
          </div>
        </div>
      </Link>

      {/* Card Footer */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-base font-bold text-white group-hover:text-rose-400 transition-colors">
          {movie.title}
        </h3>
        <p className="mt-0.5 text-xs font-medium text-slate-400">ID: {movie.imdb_id}</p>

        <div className="mt-4 flex items-center gap-2 pt-2 border-t border-white/5">
          <Link
            to={`/stream/${movie.youtube_id}`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-500/15 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500 hover:text-white"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Watch PV
          </Link>

          {updateMovieReview && (
            <button
              onClick={() => updateMovieReview(movie.imdb_id)}
              className="flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-500/50 hover:bg-violet-500/15 hover:text-violet-300"
            >
              <MessageSquareHeart className="h-3.5 w-3.5" />
              Review
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Movie;