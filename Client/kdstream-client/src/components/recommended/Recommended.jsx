
import { useState, useEffect } from "react";
import useAxiosPrivate from "../../hooks/useAxiosPrivate";
import Movies from "../movies/Movies";
import Spinner from "../spinner/Spinner";

const Recommended = ({ updateMovieReview }) => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const axiosPrivate = useAxiosPrivate();

  useEffect(() => {
    const fetchRecommended = async () => {
      setLoading(true);
      setMessage("");
      try {
        const response = await axiosPrivate.get("/recommended-movie");
        setMovies(response.data || []);
        if (!response.data || response.data.length === 0) {
          setMessage("No recommendations found for your favourite genres yet.");
        }
      } catch (err) {
        console.error("Error fetching recommendations:", err);
        setMessage("Unable to load recommendations.");
      } finally {
        setLoading(false);
      }
    };
    fetchRecommended();
  }, [axiosPrivate]);

  return loading ? (
    <Spinner />
  ) : (
    <Movies
      title="Recommended For You"
      movies={movies}
      updateMovieReview={updateMovieReview}
      message={message}
    />
  );
};

export default Recommended;