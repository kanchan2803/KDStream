import { Routes, Route, Navigate, useNavigate } from "react-router";
import axiosClient from "./api/axiosConfig";
import useAuth from "./hooks/useAuth";
import Header from "./components/header/Header";
import Layout from "./components/Layout";
import RequiredAuth from "./components/RequiredAuth";
import Home from "./components/home/Home";
import Login from "./components/login/Login";
import Register from "./components/register/Register";
import Recommended from "./components/recommended/Recommended";
import Review from "./components/review/Review";
import StreamMovie from "./components/stream/StreamMovie";

function App() {
  const { auth, setAuth } = useAuth();
  const navigate = useNavigate();

  const updateMovieReview = (imdbId) => {
    navigate(`/review/${imdbId}`);
  };

  const handleLogout = async () => {
    try {
      await axiosClient.post("/logout", { user_id: auth?.user_id });
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setAuth(null);
      navigate("/login");
    }
  };

  return (
    <>
      <Header handleLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Public Routes */}
          <Route index element={<Home updateMovieReview={updateMovieReview} />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />

          {/* Protected Routes */}
          <Route element={<RequiredAuth />}>
            <Route
              path="recommended"
              element={<Recommended updateMovieReview={updateMovieReview} />}
            />
            <Route path="review/:imdb_id" element={<Review />} />
            <Route path="stream/:yt_id" element={<StreamMovie />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;