import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router";
import { ArrowLeft, Sparkles } from "lucide-react";
import useAxiosPrivate from "../../hooks/useAxiosPrivate";
import useAuth from "../../hooks/useAuth";
import Movie from "../movie/Movie";
import Spinner from "../spinner/Spinner";

const Review = () => {
  const { imdb_id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();
  const axiosPrivate = useAxiosPrivate();
  const revText = useRef();

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    const fetchMovie = async () => {
      setLoading(true);
      try {
        const res = await axiosPrivate.get(`/movie/${imdb_id}`);
        setMovie(res.data);
      } catch {
        setFeedback({ type: "error", text: "Failed to load title details." });
      } finally {
        setLoading(false);
      }
    };
    fetchMovie();
  }, [imdb_id, axiosPrivate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: "", text: "" });

    try {
      const res = await axiosPrivate.patch(`/update_review/${imdb_id}`, {
        admin_review: revText.current.value,
      });

      setMovie((prev) => ({
        ...prev,
        admin_review: res.data.admin_review ?? revText.current.value,
        ranking: { ...prev.ranking, ranking_name: res.data.ranking },
      }));
      setFeedback({
        type: "success",
        text: `Updated! Gemini AI Ranking: ${res.data.ranking}`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.error || "Failed to update review.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner />;
  if (!movie) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-rose-400">
        Title not found.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <button
        onClick={() => navigate(-1)}
        className="mb-6 flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {feedback.text && (
        <div
          className={`mb-6 rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        <div>
          <Movie movie={movie} />
        </div>

        <div className="md:col-span-2">
          <div className="rounded-2xl border border-white/10 bg-[#121624] p-6 shadow-xl">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-400" />
              <h2 className="text-xl font-bold text-white">Critic Review &amp; AI Sentiment</h2>
            </div>

            {auth?.role === "ADMIN" ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <textarea
                  ref={revText}
                  rows={6}
                  defaultValue={movie.admin_review}
                  placeholder="Write an anime review to auto-rank with Gemini AI..."
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#090b12] p-4 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-gradient-to-r from-rose-500 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/20 transition hover:brightness-110 disabled:opacity-50"
                >
                  {submitting ? "Analyzing with Gemini..." : "Submit & Rank with AI"}
                </button>
              </form>
            ) : (
              <p className="leading-relaxed text-slate-300">
                {movie.admin_review || "No critic review available for this title yet."}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Review;