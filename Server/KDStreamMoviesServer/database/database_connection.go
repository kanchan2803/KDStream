package database

import (
	"log"
	"os"

	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

func Connect() *mongo.Client{  //DBInstance
	mongoURI := os.Getenv("MONGODB_URI")

	if mongoURI == ""{
		log.Fatal("MONGODB_URI not set")
	}

	// fmt.Println("MONGODB_URI:",MongoDb)

	clientOptions := options.Client().ApplyURI(mongoURI)

	client,err := mongo.Connect(clientOptions)

	if err != nil{
		log.Fatalf("Failed to connect to MongoDB: %v", err)
	}
	return client
}

func OpenCollection(collectionName string, client *mongo.Client) *mongo.Collection {
	databaseName := os.Getenv("DATABASE_NAME")
	if databaseName == "" {
		log.Fatal("DATABASE_NAME environment variable is not set")
	}

	return client.Database(databaseName).Collection(collectionName)
}

