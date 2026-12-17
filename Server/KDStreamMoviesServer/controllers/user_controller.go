package controllers

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/database"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/models"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/utils"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"golang.org/x/crypto/bcrypt"
)

func isProduction() bool {
	return os.Getenv("ENV") == "production" || os.Getenv("GIN_MODE") == "release"
}
func setAuthCookie(w http.ResponseWriter, name, value string, maxAge int) {
	prod := isProduction()
	sameSite := http.SameSiteLaxMode
	if prod {
		sameSite = http.SameSiteNoneMode
	}

	http.SetCookie(w, &http.Cookie{
		Name:     name,
		Value:    value,
		Path:     "/",
		MaxAge:   maxAge,
		Secure:   prod,
		HttpOnly: true,
		SameSite: sameSite,
	})
}

func HashPassword(password string)(string, error){
	hashedPassword , err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err!=nil{
		return "",err
	}

	return string(hashedPassword) , nil
}

func RegisterUser(client *mongo.Client) gin.HandlerFunc{
	return func(c *gin.Context){
		var user models.User

		if err := c.ShouldBindJSON(&user); err!=nil{
			c.JSON(http.StatusBadRequest, gin.H{"error" : "Invalid input data"})
			return
		}

		validate := validator.New()

		if err:= validate.Struct(user); err != nil{
			c.JSON(http.StatusBadRequest, gin.H{"error" : "validation failed", "details":err.Error()})
			return
		}

		hashedPW,err := HashPassword(user.Password)
		if err !=nil {
			c.JSON(http.StatusInternalServerError , gin.H{"error" : "unable to hash password"})
			return
		}

		var ctx,cancel = context.WithTimeout(c, 100*time.Second)
		defer cancel()

		var userCollection *mongo.Collection = database.OpenCollection("users",client)

		count,err := userCollection.CountDocuments(ctx,bson.D{{Key: "email", Value:user.Email}})

		if err !=nil {
			c.JSON(http.StatusInternalServerError ,gin.H{"error" : "failed to check existing user"})
			return
		}

		if count >0 {
			c.JSON(http.StatusConflict, gin.H{"error" : "user already exist"})
			return 
		}

		user.UserID = bson.NewObjectID().Hex()
		user.CreatedAt = time.Now()
		user.UpdatedAt = time.Now()
		user.Password = hashedPW

		result,err := userCollection.InsertOne(ctx,user)

		if err != nil{
			c.JSON(http.StatusInternalServerError, gin.H{"error" : "Failed to create user"})
			return
		}
		c.JSON(http.StatusCreated, result)
	}
}

func LoginUser(client *mongo.Client) gin.HandlerFunc{
	return func(c *gin.Context){
		var userLogin models.UserLogin

		if err := c.ShouldBindJSON(&userLogin); err!=nil{
			c.JSON(http.StatusBadRequest, gin.H{"error":"invalid input data"})
			return
		}

		var ctx,cancel = context.WithTimeout(c, 100*time.Second)
		defer cancel()

		var foundUser models.User

		var userCollection *mongo.Collection = database.OpenCollection("users",client)

		err := userCollection.FindOne(ctx, bson.D{{Key:"email", Value:userLogin.Email}}).Decode(&foundUser)
		if err!= nil{
			c.JSON(http.StatusUnauthorized, gin.H{"error":"invalid email or password"})
			return
		}

		err = bcrypt.CompareHashAndPassword([]byte(foundUser.Password),[]byte(userLogin.Password))
		if err != nil{
			c.JSON(http.StatusUnauthorized, gin.H{"error":"Invalid email or password"})
			return
		}

		token, refreshToken, err := utils.GenerateAllTokens(
			foundUser.Email, 
			foundUser.FirstName, 
			foundUser.LastName, 
			foundUser.Role, 
			foundUser.UserID,
		)
		
		if err!=nil{
			c.JSON(http.StatusInternalServerError,gin.H{"error":"Failed to generste tokens"})
			return
		}

		err = utils.UpdateAllTokens(foundUser.UserID, token, refreshToken, client)
		if err != nil{
			c.JSON(http.StatusInternalServerError, gin.H{"error" : "failed to upate tokens"})
			return
		}
		setAuthCookie(c.Writer, "access_token", token, 86400)
		setAuthCookie(c.Writer, "refresh_token", refreshToken, 604800)

		c.JSON(http.StatusOK, models.UserResponse{
			UserID:          foundUser.UserID,
			FirstName:       foundUser.FirstName,
			LastName:        foundUser.LastName,
			Email:           foundUser.Email,
			Role:            foundUser.Role,
			FavouriteGenres: foundUser.FavouriteGenres,
		})
	}	
}

func LogoutHandler(client *mongo.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Clear the access_token cookie
		var userLogout struct {
			UserId string `json:"user_id"`
		}

		err := c.ShouldBindJSON(&userLogout)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload"})
			return
		}

		// fmt.Println("User ID from Logout request:", userLogout.UserId)

		if userLogout.UserId != "" {
			err = utils.UpdateAllTokens(userLogout.UserId, "", "", client) // Clear tokens in the database
			// Optionally, you can also remove the user session from the database if needed
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Error logging out"})
				return
			}
		}

		setAuthCookie(c.Writer, "access_token", "", -1)
		setAuthCookie(c.Writer, "refresh_token", "", -1)

		c.JSON(http.StatusOK, gin.H{"message": "Logged out successfully"})
	}
}

func RefreshTokenHandler(client *mongo.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		var ctx, cancel = context.WithTimeout(c, 30*time.Second)
		defer cancel()

		refreshToken, err := c.Cookie("refresh_token")
		if err != nil {
			fmt.Println("error", err.Error())
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Unable to retrieve refresh token from cookie"})
			return
		}

		claim, err := utils.ValidateRefreshToken(refreshToken)
		if err != nil || claim == nil {
			fmt.Println("error", err.Error())
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired refresh token"})
			return
		}

		var userCollection *mongo.Collection = database.OpenCollection("users", client)

		var user models.User
		err = userCollection.FindOne(ctx, bson.D{{Key: "user_id", Value: claim.UserID}}).Decode(&user)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
			return
		}

		newToken, newRefreshToken, err := utils.GenerateAllTokens(
			user.Email, 
			user.FirstName, 
			user.LastName, 
			user.Role, 
			user.UserID,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate tokens"})
			return
		}

		err = utils.UpdateAllTokens(user.UserID, newToken, newRefreshToken, client)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Error updating tokens"})
			return
		}

		setAuthCookie(c.Writer, "access_token", newToken, 86400)
		setAuthCookie(c.Writer, "refresh_token", newRefreshToken, 604800)
		
		c.JSON(http.StatusOK, gin.H{"message": "Tokens refreshed"})
	}
}
