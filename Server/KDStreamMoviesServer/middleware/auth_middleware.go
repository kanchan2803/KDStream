package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/utils"
)

func AuthMiddleWare() gin.HandlerFunc{
	return func(c *gin.Context){
		token, err := utils.GetAccessToken(c)

		if err != nil{
			c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
			c.Abort()
			return
		}

		if token == ""{
			c.JSON(http.StatusUnauthorized, gin.H{"error": "No token Provided"})
			c.Abort()
			return
		}
		claims, err := utils.ValidateToken(token)
		
		if err != nil{
			c.JSON(http.StatusUnauthorized, gin.H{"error":"Invalid token"})
			c.Abort()
			return
		}

		c.Set("userId", claims.UserID)
		c.Set("role", claims.Role)

		c.Next() //offset of c.abort , will continue to protected endpoint

	}
}