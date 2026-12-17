import { useEffect } from "react";
import axiosClient from "../api/axiosConfig";
import useAuth from "./useAuth";

const useAxiosPrivate = () => {
  const { setAuth } = useAuth();

  useEffect(() => {
    const responseIntercept = axiosClient.interceptors.response.use(
      (response) => response,
      async (error) => {
        const prevRequest = error?.config;
        if (
          error?.response?.status === 401 &&
          !prevRequest?._retry &&
          !prevRequest?.url?.includes("/refresh")
        ) {
          prevRequest._retry = true;
          try {
            await axiosClient.post("/refresh");
            return axiosClient(prevRequest);
          } catch (refreshError) {
            setAuth(null);
            return Promise.reject(refreshError);
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axiosClient.interceptors.response.eject(responseIntercept);
    };
  }, [setAuth]);

  return axiosClient;
};

export default useAxiosPrivate;