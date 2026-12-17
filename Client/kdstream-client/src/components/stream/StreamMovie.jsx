import { useParams, useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";

const StreamMovie = () => {
  const { yt_id } = useParams();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <button
        onClick={() => navigate(-1)}
        className="mb-5 flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </button>

      {yt_id ? (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-rose-500/10">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube.com/embed/${yt_id}?autoplay=1`}
            title="Anime Trailer Player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#121624] p-12 text-center text-slate-400">
          No trailer available for this title.
        </div>
      )}
    </div>
  );
};

export default StreamMovie;