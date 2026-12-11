package routes

import (
	"github.com/gin-gonic/gin"
	controller "github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/controllers"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/middleware"
)

func SetupProtectedRoutes(router *gin.Engine){
	router.Use(middleware.AuthMiddleWare())

	router.GET("/movie/:imdb_id" , controller.GetMovie())
	router.POST("/addmovie" , controller.AddMovie())
}