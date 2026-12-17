import Movie from "../movie/Movie";

const Movies = ({ movies, updateMovieReview, message, title }) => {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      {title && (
        <div className="mb-6 flex items-center gap-3">
          <span className="h-6 w-1.5 rounded-full bg-gradient-to-b from-rose-500 to-violet-500" />
          <h2 className="text-2xl font-bold tracking-tight text-white">{title}</h2>
        </div>
      )}

      {movies && movies.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {movies.map((movie) => (
            <Movie
              key={movie._id}
              movie={movie}
              updateMovieReview={updateMovieReview}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#121624] p-12 text-center">
          <p className="text-lg text-slate-400">{message || "No titles found."}</p>
        </div>
      )}
    </section>
  );
};

export default Movies;