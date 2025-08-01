package main

import (
	"log"
	"net/http"
	"os"

	"github.com/gin-contrib/cors"
	"github.com/gin-contrib/static"
	"github.com/gin-gonic/gin"
)

func main() {
	// Set Gin mode based on environment.
	if os.Getenv("APP_ENV") == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Create Gin router.
	router := gin.Default()

	// Configure CORS.
	config := cors.DefaultConfig()
	config.AllowAllOrigins = true
	config.AllowMethods = []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Accept", "Authorization"}
	router.Use(cors.New(config))

	// Serve static files.
	router.Use(static.Serve("/static", static.LocalFile("./web/static", false)))

	// Route handlers.
	setupRoutes(router)

	// Get port from environment or use default.
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Starting AI Voice server on port %s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatal("Failed to start server:", err)
	}
}

// setupRoutes configures all application routes.
func setupRoutes(router *gin.Engine) {
	// Health check endpoint.
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "ok",
			"service": "ai-voice-transformer",
			"version": "1.0.0",
		})
	})

	// Serve HTML templates.
	router.LoadHTMLGlob("web/templates/*")

	// Main page.
	router.GET("/", func(c *gin.Context) {
		c.HTML(http.StatusOK, "index.html", gin.H{
			"title": "AI Voice - Professional Speech Technology",
		})
	})

	// Speech recognition page.
	router.GET("/recognition", func(c *gin.Context) {
		c.HTML(http.StatusOK, "recognition.html", gin.H{
			"title": "Speech Recognition - AI Voice",
		})
	})

	// Text to speech page.
	router.GET("/synthesis", func(c *gin.Context) {
		c.HTML(http.StatusOK, "synthesis.html", gin.H{
			"title": "Text to Speech - AI Voice",
		})
	})

	// API routes for future implementation.
	api := router.Group("/api/v1")
	{
		// Speech recognition endpoints.
		api.POST("/recognition/upload", handleAudioUpload)
		api.POST("/recognition/stream", handleAudioStream)

		// Text to speech endpoints.
		api.POST("/synthesis/generate", handleTextToSpeech)
		api.GET("/synthesis/voices", handleGetVoices)

		// File management endpoints.
		api.GET("/files/:id", handleFileDownload)
		api.DELETE("/files/:id", handleFileDelete)
	}
}

// API handlers (placeholders for future implementation).

func handleAudioUpload(c *gin.Context) {
	// TODO: Implement audio file upload and processing.
	c.JSON(http.StatusOK, gin.H{
		"message": "Audio upload endpoint - to be implemented",
		"status":  "success",
	})
}

func handleAudioStream(c *gin.Context) {
	// TODO: Implement real-time audio streaming and recognition.
	c.JSON(http.StatusOK, gin.H{
		"message": "Audio streaming endpoint - to be implemented",
		"status":  "success",
	})
}

func handleTextToSpeech(c *gin.Context) {
	// TODO: Implement text to speech generation.
	c.JSON(http.StatusOK, gin.H{
		"message": "Text to speech endpoint - to be implemented",
		"status":  "success",
	})
}

func handleGetVoices(c *gin.Context) {
	// TODO: Return available voices.
	c.JSON(http.StatusOK, gin.H{
		"message": "Get voices endpoint - to be implemented",
		"voices":  []string{},
	})
}

func handleFileDownload(c *gin.Context) {
	// TODO: Implement file download.
	c.JSON(http.StatusOK, gin.H{
		"message": "File download endpoint - to be implemented",
		"status":  "success",
	})
}

func handleFileDelete(c *gin.Context) {
	// TODO: Implement file deletion.
	c.JSON(http.StatusOK, gin.H{
		"message": "File delete endpoint - to be implemented",
		"status":  "success",
	})
}