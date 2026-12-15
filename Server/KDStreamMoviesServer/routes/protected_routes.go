package routes

import (
	"github.com/gin-gonic/gin"
	controller "github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/controllers"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/middleware"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func SetupProtectedRoutes(router *gin.Engine,client *mongo.Client){
	router.Use(middleware.AuthMiddleWare())

	router.GET("/movie/:imdb_id" , controller.GetMovie(client))
	router.POST("/addmovie" , controller.AddMovie(client))
	router.GET("/recommended-movie" , controller.GetRecommendedMovies(client))
	router.PATCH("/update_review/:imdb_id", controller.AdminReviewUpdate(client))
}