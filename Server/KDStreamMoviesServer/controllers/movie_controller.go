package controllers

import (
	"context"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"errors"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/joho/godotenv"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/database"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/models"
	"github.com/kanchan2803/KDStream/Server/KDStreamMoviesServer/utils"
	"github.com/tmc/langchaingo/llms"
	"github.com/tmc/langchaingo/llms/googleai"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)


var validate = validator.New()

func GetMovies(client *mongo.Client) gin.HandlerFunc {
	return func(c *gin.Context){
		//the query will always timeout and clear out any hanging resources
		ctx , cancel := context.WithTimeout(context.Background(),30*time.Second )
		defer cancel()

		var movieCollection *mongo.Collection = database.OpenCollection("movies",client)

		var movies []models.Movie

		cursor,err := movieCollection.Find(ctx , bson.M{})

		if err != nil {
			c.JSON(http.StatusInternalServerError , gin.H{"error" :"failed to fetch movies",})
			return
		}

		defer cursor.Close(ctx)

		if err = cursor.All(ctx, &movies); err != nil{
			c.JSON(http.StatusInternalServerError , gin.H{"error" : "Failed to decode movies"})
			return
		}

		c.JSON(http.StatusOK, movies)
	}
}

//gin.Handler Func is the wayto hook into gingonic web framework
func GetMovie(client *mongo.Client) gin.HandlerFunc{
	//returning anonymous function , one with no name
	return func(c *gin.Context){
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()

		movieID := c.Param("imdb_id")

		if movieID == ""{
			c.JSON(http.StatusBadRequest , gin.H{"error" : "movie id is required"})
			return
		}

		var movie models.Movie

		var movieCollection *mongo.Collection = database.OpenCollection("movies",client)

		err := movieCollection.FindOne(ctx,bson.D{{Key:"imdb_id",Value : movieID}}).Decode(&movie)

		if err != nil{
			c.JSON(http.StatusNotFound , gin.H{"error" : "Movie not Found"})
			return
		}
		c.JSON(http.StatusOK, movie)
	}
}

func AddMovie(client *mongo.Client) gin.HandlerFunc{
	return func(c *gin.Context){
		ctx , cancel := context.WithTimeout(context.Background() , 100*time.Second)
		defer cancel()
		
		var movie models.Movie
		if err := c.ShouldBindJSON(&movie); err!=nil{
			c.JSON(http.StatusBadRequest , gin.H{"error" : "invalid input"})
			return
		}

		if err := validate.Struct(movie); err != nil{
			c.JSON(http.StatusBadRequest , gin.H{"error" : "vaildation failed" , "details" : err.Error()})
			return
		}
		var movieCollection *mongo.Collection = database.OpenCollection("movies",client)

		result,err := movieCollection.InsertOne(ctx , movie)

		if err != nil {
			c.JSON(http.StatusInternalServerError , gin.H{"error" : "Failed to add movie"})
			return
		}

		c.JSON(http.StatusCreated ,result)
	}
}

func AdminReviewUpdate(client *mongo.Client) gin.HandlerFunc{
	return func(c *gin.Context){

		role,err:= utils.GetRoleFromContext(c)
		if err!= nil{
			c.JSON(http.StatusBadRequest,gin.H{"error":"role not found in context"})
			return
		}
		if role != "ADMIN"{
			c.JSON(http.StatusUnauthorized,gin.H{"error":"user must have ADMIN role"})
			return
		}

		movieId := c.Param("imdb_id")

		if movieId == ""{
			c.JSON(http.StatusBadRequest, gin.H{"error":"movieId required"})
			return
		}


		var req struct{
			AdminReview string `json:"admin_review"`
		}

		var resp struct{
			RankingName string `json:"ranking"`
			AdminReview string `json:"admin_review"`
		}

		if err := c.ShouldBind(&req); err!=nil{
			c.JSON(http.StatusBadRequest, gin.H{"error":"invalid request body"})
			return
		}

		sentiment, rankVal, err:= GetReviewRanking(req.AdminReview,client,c)
		if err!= nil{
			c.JSON(http.StatusInternalServerError,gin.H{"error":"error getting review ranking"})
			return
		}

		filter := bson.D{{Key:"imdb_id",Value:movieId}}

		update := bson.M{
			"$set": bson.M{
				"admin_review": req.AdminReview,
				"ranking": bson.M{
					"ranking_value": rankVal,
					"ranking_name": sentiment,
				},
			},
		}
		var ctx,cancel = context.WithTimeout(c,30*time.Second)
		defer cancel()

		var movieCollection *mongo.Collection = database.OpenCollection("movies",client)

		result,err:= movieCollection.UpdateOne(ctx,filter,update)
		if err!= nil{
			c.JSON(http.StatusInternalServerError,gin.H{"error":"error updating movie review"})
			return
		}

		if result.MatchedCount == 0{
			c.JSON(http.StatusNotFound,gin.H{"error":"Movie not found"})
			return
		}

		resp.AdminReview = req.AdminReview
		resp.RankingName = sentiment

		c.JSON(http.StatusOK, resp)
	}
}

func GetReviewRanking(admin_review string, client *mongo.Client, c *gin.Context) (string,int,error){
	rankings, err := GetRankings(client,c)
	if err != nil{
		return "",0,err
	}
	var names []string
	for _, ranking := range rankings {
		if ranking.RankingValue != 999 {
			names = append(names, ranking.RankingName)
		}
	}
	sentimentDelimited := strings.Join(names, ",")
	// err = godotenv.Load(".env") //only fro local ruuning , wont require when deployed
	// if err != nil{
	// 	log.Println("Warning .env filenot found")
	// }

	apiKey := os.Getenv("GEMINI_API_KEY")

	if apiKey == ""{
		return "", 0, errors.New("could not read GEMINI_API_KEY")
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	llm, err := googleai.New(
		ctx,
		googleai.WithAPIKey(apiKey),
		googleai.WithDefaultModel("gemini-2.5-flash"),
	)
	if err != nil {
		return "", 0, err
	}
	basePromptTemplate := os.Getenv("BASE_PROMPT_TEMPLATE")

	basePrompt := strings.Replace(basePromptTemplate, "{rankings}", sentimentDelimited,1)

	response, err := llms.GenerateFromSinglePrompt(ctx, llm, basePrompt+admin_review)
	if err != nil {
		return "", 0, err
	}

	// Trim whitespace/newlines so exact string matching against MongoDB rankings works
	response = strings.TrimSpace(response)

	rankVal := 0

	for _, ranking := range rankings{
		if strings.EqualFold(ranking.RankingName, response) {
			response = ranking.RankingName
			rankVal = ranking.RankingValue
			break
		}
	}

	return response,rankVal,nil
}

func GetRankings(client *mongo.Client,c *gin.Context) ([]models.Ranking,error){
	var rankings []models.Ranking 

	var ctx, cancel = context.WithTimeout(c.Request.Context(),30*time.Second)
	defer cancel()

	var rankingCollection *mongo.Collection = database.OpenCollection("rankings",client)

	cursor,err := rankingCollection.Find(ctx, bson.D{})

	if err!=nil{
		return nil,err
	}

	defer cursor.Close(ctx)

	if err := cursor.All(ctx, &rankings); err!=nil{
		return nil,err
	}

	return rankings,nil
}

func GetRecommendedMovies(client *mongo.Client) gin.HandlerFunc{
	return func(c *gin.Context){
		userId, err := utils.GetUserIdFromContext(c)

		if err != nil{
			c.JSON(http.StatusBadRequest, gin.H{"error":"user id not found in context"})
			return
		}

		favourite_genres, err :=GetUsersFavGenres(userId,client,c)

		if err!=nil{
			c.JSON(http.StatusInternalServerError,gin.H{"error":err.Error()})
			return 
		}
		err = godotenv.Load(".env")
		if err!= nil{
			log.Println("WARNING: .env filenot found")
		}
		if len(favourite_genres) == 0 {
			c.JSON(http.StatusOK, []models.Movie{})
			return
		}

		var recommendedMovieLimitVal int64 = 5

		if envLimit := os.Getenv("RECOMMENDED_MOVIE_LIMIT_VAL"); envLimit != "" {
			if parsed, err := strconv.ParseInt(envLimit, 10, 64); err == nil && parsed > 0 {
				recommendedMovieLimitVal = parsed
			}
		}

		findOptions := options.Find()

		findOptions.SetSort(bson.D{{Key: "ranking.ranking_value",Value:1}})

		findOptions.SetLimit(recommendedMovieLimitVal )

		filter:= bson.D{
			{Key:"genre.genre_name",Value:bson.D{
				{Key:"$in",Value: favourite_genres},
			}},
		}

		var ctx, cancel = context.WithTimeout(c,30*time.Second)
		defer cancel()

		var movieCollection *mongo.Collection = database.OpenCollection("movies",client)

		cursor,err:=movieCollection.Find(ctx,filter,findOptions)
		if err!=nil{
			c.JSON(http.StatusInternalServerError,gin.H{"error":"error fetching recommended movies"})
			return
		}

		defer cursor.Close(ctx)

		var recommendedMovies []models.Movie

		if err := cursor.All(ctx, &recommendedMovies); err!=nil{
			c.JSON(http.StatusInternalServerError,gin.H{"error":err.Error()})
			return
		}
		c.JSON(http.StatusOK,recommendedMovies)
	}
}

func GetUsersFavGenres(userId string,client *mongo.Client, c *gin.Context)([]string, error){
	var ctx, cancel = context.WithTimeout(context.Background(),100*10*time.Second)
	defer cancel()

	filter := bson.D{{Key:"user_id",Value:userId}}

	projection := bson.M{
		"favourite_genres.genre_name": 1,
		"_id":						   0,
	}

	opts := options.FindOne().SetProjection(projection)
	var result bson.M

	var userCollection *mongo.Collection = database.OpenCollection("users", client)
	err := userCollection.FindOne(ctx,filter,opts).Decode(&result)

	if err!= nil{
		if err==mongo.ErrNoDocuments{
			return []string{},nil
		}
	}
	rawGenres, exists := result["favourite_genres"]
	if !exists || rawGenres == nil {
		return []string{}, nil
	}
	favGenresArray, ok := rawGenres.(bson.A)
	if !ok{
		return []string{},errors.New("unable to retrieve fav genres for user")
	}

	var genreNames []string 

	for _,item := range favGenresArray{
		if genreMap,ok := item.(bson.D); ok{
			for _,elem := range genreMap{
				if elem.Key == "genre_name"{
					if name,ok := elem.Value.(string); ok{
						genreNames = append(genreNames, name)
					}
				}
			}
		}

	}
	return genreNames,nil
}

func GetGenres(client *mongo.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		var ctx, cancel = context.WithTimeout(c, 30*time.Second)
		defer cancel()

		var genreCollection *mongo.Collection = database.OpenCollection("genres", client)

		cursor, err := genreCollection.Find(ctx, bson.D{})
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Error fetching movie genres"})
			return
		}
		defer cursor.Close(ctx)

		var genres []models.Genre
		if err := cursor.All(ctx, &genres); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, genres)

	}
}